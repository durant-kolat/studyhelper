// Fapshi — paiement Mobile Money (MTN MoMo + Orange Money) au Cameroun. SERVEUR UNIQUEMENT.   Documentation : https://docs.fapshi.com
//
//   Authentification   en-têtes « apiuser » et « apikey » sur chaque requête
//   Environnements     clé « FAK_TEST_… » → bac à sable https://sandbox.fapshi.com ; clé « FAK_… » → production https://live.fapshi.com
//   Paiement direct    POST /direct-pay   { amount, phone, medium, name?, email?, userId?, externalId?, message? }  → { transId, dateInitiated }
//                      La demande de paiement arrive sur le téléphone du client, qui la confirme avec son code chez l'opérateur
//                      (Study Helper ne le voit ni ne le demande JAMAIS). Un paiement créé n'est PAS un paiement confirmé.
//   Statut             GET  /payment-status/{transId} → { status: CREATED | PENDING | SUCCESSFUL | FAILED | EXPIRED, amount, externalId, userId, … }
//   Notification       Fapshi appelle l'URL de webhook réglée dans son tableau de bord : elle ne sert que de DÉCLENCHEUR ;
//                      la preuve de paiement est TOUJOURS la lecture de /payment-status par notre serveur (voir settle.ts).
//
// Variables (serveur uniquement) : FAPSHI_API_USER, FAPSHI_API_KEY.
// Montant minimum Fapshi : 100 FCFA. Devise : FCFA (XAF) uniquement.

import { randomUUID } from "crypto";
import { PAYMENT_METHODS } from "../../payment-methods";
import type { InitResult, PaymentForCheck, PaymentProvider, ProviderCheck, ProviderPaymentContext } from "./types";

const REQUEST_TIMEOUT_MS = 20_000;
const MIN_AMOUNT = 100;

type Env = Record<string, string | undefined>;
const val = (env: Env, name: string) => env[name]?.trim() ?? "";

export function fapshiConfig(env: Env = process.env) {
  const key = val(env, "FAPSHI_API_KEY");
  const sandbox = key.startsWith("FAK_TEST_");
  return {
    user: val(env, "FAPSHI_API_USER"),
    key,
    sandbox,
    base: sandbox ? "https://sandbox.fapshi.com" : "https://live.fapshi.com",
  };
}

export function isFapshiConfigured(env: Env = process.env): boolean {
  const c = fapshiConfig(env);
  return Boolean(c.user && c.key);
}

async function fapshiFetch(path: string, init: { method: "GET" | "POST"; body?: unknown }) {
  const c = fapshiConfig();
  return fetch(`${c.base}${path}`, {
    method: init.method,
    headers: { apiuser: c.user, apikey: c.key, Accept: "application/json", ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

/** Corps du paiement direct (pur : testable sans réseau). La référence externe est NOTRE référence ; le numéro est national (9 chiffres). */
export function buildDirectPay(ctx: ProviderPaymentContext) {
  return {
    amount: ctx.amount,
    phone: ctx.phone,
    medium: PAYMENT_METHODS[ctx.method].medium,
    userId: ctx.userId,
    externalId: ctx.ref,
    message: ctx.description.replace(/\s+/g, " ").trim().slice(0, 100) || "Study Helper",
    ...(ctx.customerName.trim() ? { name: ctx.customerName.trim().slice(0, 80) } : {}),
    ...(ctx.customerEmail ? { email: ctx.customerEmail } : {}),
  };
}

const TRANS_ID = /^[A-Za-z0-9_-]{4,64}$/;

async function initiate(ctx: ProviderPaymentContext): Promise<InitResult> {
  if (!isFapshiConfigured()) return { ok: false, error: fapshiProvider.unavailableMessage, code: "payment_unavailable" };
  if (!Number.isInteger(ctx.amount) || ctx.amount < MIN_AMOUNT) return { ok: false, error: "Montant invalide.", code: "invalid_amount" };
  if (!ctx.phone) return { ok: false, error: "Le numéro de téléphone est obligatoire pour le Mobile Money." };

  let res: Response;
  try {
    res = await fapshiFetch("/direct-pay", { method: "POST", body: buildDirectPay(ctx) });
  } catch (err) {
    console.error("[fapshi] direct-pay injoignable :", err instanceof Error ? err.message : err);
    return { ok: false, error: "Impossible de joindre Fapshi, réessaie dans un instant." };
  }
  const json = (await res.json().catch(() => ({}))) as { transId?: unknown; message?: unknown };
  if (!res.ok) {
    console.error(`[fapshi] direct-pay refusé HTTP ${res.status} :`, String(json.message ?? "").replace(/\d{9,}/g, "•••").slice(0, 300));
    if (res.status === 401 || res.status === 403) return { ok: false, error: fapshiProvider.unavailableMessage, code: "payment_unavailable" };
    if (res.status === 400) return { ok: false, error: "Le paiement a été refusé : vérifie ton numéro Mobile Money et réessaie." };
    return { ok: false, error: "Le Mobile Money est momentanément indisponible, réessaie dans un instant." };
  }
  // Demande CRÉÉE chez Fapshi (pas payée). La preuve viendra de la lecture du statut avec ce transId.
  if (typeof json.transId !== "string" || !TRANS_ID.test(json.transId)) {
    console.error("[fapshi] réponse direct-pay sans transId valide.");
    return { ok: false, error: "Le Mobile Money est momentanément indisponible, réessaie dans un instant." };
  }
  return { ok: true, flow: "push", meta: { fapshi_trans_id: json.transId, country: "CM" } };
}

type FapshiStatusBody = { status?: unknown; amount?: unknown; externalId?: unknown; userId?: unknown; transId?: unknown; financialTransId?: unknown; medium?: unknown };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null);

/** Interprète le statut Fapshi (pur). SUCCESSFUL seul = payé ; CREATED / PENDING / statut inconnu = en attente. */
export function parseFapshiStatus(json: FapshiStatusBody): ProviderCheck {
  const status = typeof json.status === "string" ? json.status.trim().toUpperCase() : "";
  const amount = json.amount !== undefined && json.amount !== null && json.amount !== "" ? Number(json.amount) : null;
  let outcome: ProviderCheck["outcome"] = "pending";
  if (status === "SUCCESSFUL") outcome = "success";
  else if (status === "FAILED") outcome = "failed";
  else if (status === "EXPIRED") outcome = "expired";
  return {
    outcome,
    amount: amount !== null && Number.isFinite(amount) ? amount : null,
    currency: "XAF", // Fapshi encaisse uniquement en FCFA
    providerTxnId: str(json.financialTransId) ?? str(json.transId),
    reason: status && status !== "CREATED" && status !== "PENDING" && status !== "SUCCESSFUL" ? status : null,
    echoRef: str(json.externalId),
    userRef: str(json.userId),
  };
}

async function check(payment: PaymentForCheck): Promise<ProviderCheck> {
  const transId = payment.meta && typeof payment.meta.fapshi_trans_id === "string" ? payment.meta.fapshi_trans_id : "";
  if (!TRANS_ID.test(transId)) {
    return { outcome: "pending", amount: null, currency: null, providerTxnId: null, reason: "no_provider_reference", echoRef: null, userRef: null };
  }
  const res = await fapshiFetch(`/payment-status/${encodeURIComponent(transId)}`, { method: "GET" });
  if (res.status === 404) return { outcome: "pending", amount: null, currency: null, providerTxnId: null, reason: "not_found", echoRef: null, userRef: null };
  if (!res.ok) throw new Error(`fapshi status HTTP ${res.status}`); // injoignable / erreur : réessai ultérieur, jamais « payé »
  return parseFapshiStatus((await res.json()) as FapshiStatusBody);
}

export const fapshiProvider: PaymentProvider = {
  id: "fapshi",
  // Fapshi ne propose pas de prélèvement récurrent implémenté ici : renouvellement MANUEL avec rappel (jamais simulé).
  capabilities: { autoRenew: false },
  currency: () => "XAF",
  pendingTtlMinutes: 10,
  isConfigured: () => isFapshiConfigured(),
  unavailableMessage: "Le paiement Mobile Money n'est pas encore disponible. Réessaie plus tard.",
  newReference: () => randomUUID(),
  initiate,
  check,
};
