import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedUser } from "@/lib/auth-server";
import {
  PAYMENT_METHODS,
  isPaymentMethodId,
  maskPhone,
  validateMobileMoneyPhone,
} from "@/lib/payment-methods";
import { getPremiumState, isTerm, premiumPrice } from "@/lib/premium";
import { appUrl, appUrlIsPublicHttps, planDurationDays } from "@/lib/billing/config";
import { providerForMethod } from "@/lib/billing/providers";
import type { PaymentProvider } from "@/lib/billing/providers/types";
import { toPaymentView, PAYMENT_COLUMNS, type PaymentRow } from "@/lib/payments-server";
import type { StartPaymentResult } from "@/lib/billing/types";

export const runtime = "nodejs";
// L'appel au prestataire (demande de paiement envoyée au téléphone) peut prendre plusieurs secondes : on laisse 60 s à la fonction
// (sans cela, une limite de 10 s sur Vercel coupe la requête et renvoie une page d'erreur au lieu d'un message).
export const maxDuration = 60;

// Anti-abus : au-delà, on demande d'attendre (chaque initiation crée une ligne et appelle un prestataire).
const MAX_ATTEMPTS_PER_10_MIN = 8;

const fail = (error: string, status: number, code?: string, extra?: Record<string, unknown>) =>
  NextResponse.json({ error, ...(code ? { code } : {}), ...extra }, { status });

/** URL de notification / retour / annulation. Retour et annulation ramènent sur la page de suivi, qui fait vérifier le vrai statut par le serveur. */
function urlsFor(provider: PaymentProvider, ref: string) {
  const base = appUrl();
  const status = `${base}/payments/return?ref=${encodeURIComponent(ref)}`;
  return {
    notify: `${base}/api/payments/${provider.id}/webhook`,
    return: status,
    cancel: status,
  };
}

/**
 * Crée une transaction « pending » côté serveur, puis lance le paiement chez le prestataire.
 *
 * Corps : { type: "premium" | "tutoring", method: "mtn" | "orange",
 *           plan? (premium : mensuel | trimestriel | annuel), offerId? (tutoring),
 *           phone? (OBLIGATOIRE pour MTN et Orange Money : la demande de paiement est envoyée à ce numéro) }
 *
 * Le montant et la durée viennent TOUJOURS du serveur (jamais du navigateur). Rien n'est
 * considéré comme payé ici : Premium n'est activé qu'après vérification du paiement auprès
 * du prestataire (webhooks, /api/payments/verify, tâche planifiée).
 */
export async function POST(req: NextRequest) {
  // Toute exception imprévue devient une réponse JSON lisible (et une ligne dans les journaux Vercel), jamais une page d'erreur muette.
  try {
    return await handlePost(req);
  } catch (err) {
    console.error("[payments/initiate] exception non gérée :", err instanceof Error ? `${err.name}: ${err.message}` : err);
    return fail("Erreur du serveur au lancement du paiement. Réessaie dans un instant.", 500, "server_error");
  }
}

async function handlePost(req: NextRequest): Promise<NextResponse> {
  const user = await getAuthenticatedUser(req);
  if (!user) return fail("Non authentifié.", 401);
  const userId = user.id;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Requête invalide.", 400);
  }

  const type = typeof body.type === "string" ? body.type : "premium";

  // --- Paiement individuel de groupe : SUPPRIMÉ (l'accès aux groupes est inclus dans Premium) ---
  if (type === "group_access") {
    return fail(
      "Le paiement individuel des groupes n'existe plus : l'accès aux groupes est inclus dans l'abonnement Premium.",
      410,
      "group_payment_removed"
    );
  }
  if (type !== "premium" && type !== "tutoring") return fail("Type de paiement inconnu.", 400);

  // --- Moyen de paiement (+ numéro Mobile Money) : validé AVANT toute écriture ou appel externe ---
  if (!isPaymentMethodId(body.method)) {
    return fail("Choisis un moyen de paiement : MTN Mobile Money ou Orange Money.", 400, "method_required");
  }
  const method = PAYMENT_METHODS[body.method];
  const provider = providerForMethod(method.id);

  let phoneNational: string | null = null;
  if (method.requiresPhone) {
    const phone = validateMobileMoneyPhone(typeof body.phone === "string" ? body.phone : "");
    if (!phone.ok) return fail(phone.error, 400, "phone_invalid");
    phoneNational = phone.national;
  }

  if (!provider.isConfigured() || !appUrlIsPublicHttps()) {
    if (!appUrlIsPublicHttps()) console.error("[payments/initiate] NEXT_PUBLIC_APP_URL doit être une URL https publique en production.");
    return fail(provider.unavailableMessage, 503, "payment_unavailable");
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("account_type, full_name, subscription_status, subscription_expires_at, premium_expires_at")
    .eq("id", userId)
    .single();
  if (!profile) return fail("Profil introuvable.", 404);

  // Un paiement en attente dont la validité est dépassée devient « expired » (il ne bloque plus).
  await supabaseAdmin.rpc("expire_stale_payments", { p_user_id: userId });

  // Garde-fou contre les rafales de tentatives.
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count: recent } = await supabaseAdmin
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if ((recent ?? 0) >= MAX_ATTEMPTS_PER_10_MIN) {
    return fail("Trop de tentatives de paiement. Patiente quelques minutes avant de réessayer.", 429, "too_many_attempts");
  }

  // --- Ce qu'on vend (montant et durée : TOUJOURS décidés par le serveur) ---
  let amount: number;
  let description: string;
  let plan: string | null = null;
  let durationDays: number | null = null;
  let meta: Record<string, unknown> = {};
  let bookingId: string | null = null;

  if (type === "premium") {
    if (profile.account_type === "entreprise") {
      return fail("L'offre Entreprise se négocie sur devis, pas d'auto-souscription.", 400);
    }
    const requestedPlan = body.plan ?? body.term; // `term` : ancien nom du champ
    if (!isTerm(requestedPlan)) return fail("Choisis une durée d'abonnement valide.", 400, "plan_invalid");
    const price = premiumPrice(profile.account_type, requestedPlan);
    if (!price) return fail("Cette durée n'est pas proposée pour ton profil.", 400, "plan_invalid");

    const state = getPremiumState({
      status: profile.subscription_status,
      expiresAt: profile.premium_expires_at ?? profile.subscription_expires_at,
    });
    if (state.isUnlimited) return fail("Ton Premium est illimité : aucun paiement n'est nécessaire.", 400, "premium_unlimited");

    // Un seul paiement Premium « en attente » à la fois : jamais de double paiement involontaire.
    const { data: pendingRow } = await supabaseAdmin
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("user_id", userId)
      .eq("type", "premium")
      .eq("status", "pending")
      .maybeSingle();
    if (pendingRow) {
      return fail(
        "Un paiement Premium est déjà en cours de vérification. Termine-le ou annule-le avant d'en lancer un autre.",
        409,
        "payment_pending",
        { ref: (pendingRow as PaymentRow).provider_ref, payment: toPaymentView(pendingRow as PaymentRow) }
      );
    }

    amount = price;
    plan = requestedPlan;
    durationDays = planDurationDays(requestedPlan);
    description = `Study Helper Premium - ${durationDays} jours`;
    meta = { term: requestedPlan, renewal: state.isActive };
  } else {
    const offerId = typeof body.offerId === "string" ? body.offerId : "";
    if (!offerId) return fail("offerId manquant.", 400);

    const { data: offer } = await supabaseAdmin
      .from("tutoring_offers")
      .select("id, title, price, active, teacher_id")
      .eq("id", offerId)
      .single();
    if (!offer || !offer.active) return fail("Offre introuvable ou inactive.", 404);
    if (offer.teacher_id === userId) return fail("Tu ne peux pas réserver ta propre offre.", 400);

    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("tutoring_bookings")
      .insert({ offer_id: offerId, student_id: userId, status: "pending_payment" })
      .select("id")
      .single();
    if (bookingError || !booking) {
      console.error("[payments/initiate] réservation :", bookingError?.message);
      return fail("Échec de la réservation.", 500);
    }
    bookingId = booking.id;
    amount = offer.price;
    description = `Cours de repetition - ${offer.title}`;
    meta = { booking_id: booking.id };
  }

  const cleanupBooking = async () => {
    if (bookingId) await supabaseAdmin.from("tutoring_bookings").update({ status: "cancelled" }).eq("id", bookingId);
  };

  // --- Transaction unique créée côté serveur AVANT le paiement ---
  const ref = provider.newReference();
  const currency = provider.currency();
  const expiresAt = new Date(Date.now() + provider.pendingTtlMinutes * 60_000).toISOString();

  const { error: insertError } = await supabaseAdmin.from("payments").insert({
    user_id: userId,
    provider: provider.id,
    provider_ref: ref,
    method: method.id,
    type,
    plan,
    amount,
    currency,
    duration_days: durationDays,
    status: "pending",
    expires_at: expiresAt,
    // Jamais le numéro complet : seulement un masque pour s'y retrouver.
    meta: { ...meta, method: method.id, ...(phoneNational ? { phone_masked: maskPhone(phoneNational) } : {}) },
  });
  if (insertError) {
    await cleanupBooking();
    if (insertError.code === "23505" && type === "premium") {
      // Course perdue contre une autre requête simultanée : l'index unique a protégé du double paiement.
      return fail("Un paiement Premium est déjà en cours de vérification.", 409, "payment_pending");
    }
    console.error(`[payments/initiate] insertion (${type}) :`, insertError.message);
    return fail("Impossible de créer le paiement pour le moment. Réessaie dans un instant.", 500);
  }

  // --- Appel du prestataire ---
  const result = await provider.initiate({
    ref,
    amount,
    currency,
    description,
    userId,
    customerName: profile.full_name ?? "",
    customerEmail: user.email,
    phone: phoneNational,
    method: method.id,
    urls: urlsFor(provider, ref),
  });

  if (!result.ok) {
    await supabaseAdmin
      .from("payments")
      .update({ status: "failed", failure_reason: "provider_error", updated_at: new Date().toISOString() })
      .eq("provider_ref", ref);
    await cleanupBooking();
    return fail(result.error, result.code === "payment_unavailable" ? 503 : 502, result.code);
  }

  // Références du prestataire (ex. identifiant de transaction Fapshi, indispensable pour interroger le statut) :
  // gardées côté serveur, jamais renvoyées au navigateur.
  if (result.meta) {
    const { error: metaError } = await supabaseAdmin
      .from("payments")
      .update({ meta: { ...meta, method: method.id, ...(phoneNational ? { phone_masked: maskPhone(phoneNational) } : {}), ...result.meta } })
      .eq("provider_ref", ref);
    if (metaError) console.error("[payments/initiate] enregistrement de la référence prestataire :", metaError.message);
  }

  const response: StartPaymentResult = {
    ref,
    flow: result.flow,
    paymentUrl: result.flow === "redirect" ? result.url : null,
    provider: provider.id,
    method: method.id,
    amount,
    durationDays,
    expiresAt,
  };
  return NextResponse.json(response);
}
