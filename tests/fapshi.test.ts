// Tests du paiement Fapshi (MTN MoMo / Orange Money). Sans réseau, sans transaction réelle. Lancer : npm run test:fapshi
import assert from "node:assert/strict";
import { CHECKOUT_METHODS, PAYMENT_METHODS, isPaymentMethodId, methodLabel, validateMobileMoneyPhone } from "../lib/payment-methods";
import { buildDirectPay, fapshiConfig, fapshiProvider, isFapshiConfigured, parseFapshiStatus } from "../lib/billing/providers/fapshi";

const ctx = { ref: "11111111-2222-4333-8444-555555555555", amount: 1000, currency: "XAF", description: "Study Helper Premium - 30 jours", userId: "user-1", customerName: "Alex Dupont", customerEmail: "alex@example.com", phone: "677123456", method: "mtn" as const, urls: { notify: "https://x.test/n", return: "https://x.test/r", cancel: "https://x.test/c" } };

// 1) Moyens : MTN et Orange, tous deux via Fapshi ; anciens moyens refusés mais lisibles dans l'historique
assert.deepEqual(CHECKOUT_METHODS, ["mtn", "orange"]);
assert.ok(CHECKOUT_METHODS.every((m) => PAYMENT_METHODS[m].provider === "fapshi" && PAYMENT_METHODS[m].requiresPhone && PAYMENT_METHODS[m].flow === "push"));
for (const bad of ["mastercard", "visa", "card", "paypal", "campay", "", null, 7]) assert.equal(isPaymentMethodId(bad as unknown), false, String(bad));
assert.equal(methodLabel("mastercard"), "Mastercard");
assert.equal(methodLabel("paypal"), "PayPal");
assert.equal(methodLabel(null, "campay"), "Mobile Money");
assert.equal(methodLabel("orange"), "Orange Money");

// 2) Numéro : camerounais, 9 chiffres commençant par 6 (comportement conservé)
for (const ok of ["677 12 34 56", "+237 677 12 34 56", "237677123456", "677123456"]) assert.ok(validateMobileMoneyPhone(ok).ok, ok);
for (const bad of ["577123456", "67712345", "", "abc"]) assert.equal(validateMobileMoneyPhone(bad).ok, false, bad);

// 3) Configuration : sandbox si la clé commence par FAK_TEST_ ; jamais « configuré » sans les deux identifiants
assert.equal(isFapshiConfigured({}), false);
assert.equal(isFapshiConfigured({ FAPSHI_API_USER: "u" }), false);
assert.equal(isFapshiConfigured({ FAPSHI_API_USER: "u", FAPSHI_API_KEY: "FAK_x" }), true);
assert.equal(fapshiConfig({ FAPSHI_API_USER: "u", FAPSHI_API_KEY: "FAK_TEST_x" }).base, "https://sandbox.fapshi.com");
assert.equal(fapshiConfig({ FAPSHI_API_USER: "u", FAPSHI_API_KEY: "FAK_live" }).base, "https://live.fapshi.com");
assert.equal(fapshiProvider.isConfigured(), false, "rien de configuré dans l'environnement de test");
assert.equal(fapshiProvider.currency(), "XAF");

// 4) Corps du paiement direct : notre référence, opérateur selon le moyen, numéro national
const body = buildDirectPay(ctx);
assert.deepEqual([body.amount, body.phone, body.medium, body.externalId, body.userId], [1000, "677123456", "mobile money", ctx.ref, "user-1"]);
assert.equal(buildDirectPay({ ...ctx, method: "orange" }).medium, "orange money");
assert.ok(!("email" in buildDirectPay({ ...ctx, customerEmail: null })) && !("name" in buildDirectPay({ ...ctx, customerName: " " })));
assert.ok(!/pin|code/i.test(Object.keys(body).join(",")), "aucun code secret");
assert.notEqual(fapshiProvider.newReference(), fapshiProvider.newReference());

// 5) Statuts : SUCCESSFUL seul = payé ; CREATED / PENDING / inconnu = en attente
const ok = parseFapshiStatus({ status: "SUCCESSFUL", amount: 1000, externalId: ctx.ref, userId: "user-1", transId: "T123", financialTransId: "F9" });
assert.deepEqual([ok.outcome, ok.amount, ok.currency, ok.providerTxnId, ok.echoRef, ok.userRef], ["success", 1000, "XAF", "F9", ctx.ref, "user-1"]);
assert.equal(parseFapshiStatus({ status: "successful" }).outcome, "success", "casse ignorée");
for (const s of ["CREATED", "PENDING", "N_IMPORTE_QUOI", ""]) assert.equal(parseFapshiStatus({ status: s }).outcome, "pending", s);
assert.equal(parseFapshiStatus({}).outcome, "pending");
assert.equal(parseFapshiStatus({ status: "FAILED" }).outcome, "failed");
assert.equal(parseFapshiStatus({ status: "EXPIRED" }).outcome, "expired");
assert.equal(parseFapshiStatus({ status: "SUCCESSFUL", amount: "abc" }).amount, null, "montant illisible : jamais accepté tel quel");

// 6) Simulation réseau : paiement créé ≠ paiement confirmé ; erreurs réseau jamais « payé »
process.env.FAPSHI_API_USER = "u"; process.env.FAPSHI_API_KEY = "FAK_TEST_k";
const calls: { url: string; init: RequestInit }[] = [];
const net = (handler: (url: string, init: RequestInit) => Response) => { globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return handler(url, init); }) as typeof fetch; };
net(() => new Response(JSON.stringify({ message: "Accepted", transId: "TX12345", dateInitiated: "2026-10-20" }), { status: 200 }));
const init = await fapshiProvider.initiate(ctx);
assert.equal(init.ok, true);
assert.equal(init.ok && init.flow, "push");
assert.equal(init.ok && init.meta?.fapshi_trans_id, "TX12345");
const h = calls[0].init.headers as Record<string, string>;
assert.deepEqual([calls[0].url, h.apiuser, h.apikey], ["https://sandbox.fapshi.com/direct-pay", "u", "FAK_TEST_k"]);
assert.equal(JSON.parse(calls[0].init.body as string).externalId, ctx.ref);

net(() => new Response(JSON.stringify({ message: "invalid phone" }), { status: 400 }));
assert.equal((await fapshiProvider.initiate(ctx)).ok, false);
net(() => new Response(JSON.stringify({ message: "ok" }), { status: 200 })); // sans transId
assert.equal((await fapshiProvider.initiate(ctx)).ok, false, "pas de transId : on n'enregistre rien d'inventé");
net(() => new Response("{}", { status: 401 }));
const unauth = await fapshiProvider.initiate(ctx);
assert.ok(!unauth.ok && unauth.code === "payment_unavailable");
assert.equal((await fapshiProvider.initiate({ ...ctx, amount: 50 })).ok, false, "sous le minimum Fapshi (100 FCFA)");

const pay = { provider_ref: ctx.ref, amount: 1000, currency: "XAF", meta: { fapshi_trans_id: "TX12345" } };
net((url) => (url.endsWith("/payment-status/TX12345") ? new Response(JSON.stringify({ status: "PENDING", transId: "TX12345" }), { status: 200 }) : new Response("", { status: 500 })));
assert.equal((await fapshiProvider.check(pay)).outcome, "pending", "une demande en attente n'est PAS un paiement");
net(() => new Response(JSON.stringify({ status: "SUCCESSFUL", amount: 1000, externalId: ctx.ref, userId: "user-1", transId: "TX12345", financialTransId: "F9" }), { status: 200 }));
const paid = await fapshiProvider.check(pay);
assert.deepEqual([paid.outcome, paid.amount, paid.echoRef], ["success", 1000, ctx.ref]);
net(() => new Response("", { status: 503 }));
await assert.rejects(() => fapshiProvider.check(pay), /fapshi status HTTP 503/, "panne : réessai, jamais payé");
net(() => new Response("", { status: 404 }));
assert.equal((await fapshiProvider.check(pay)).outcome, "pending");
assert.equal((await fapshiProvider.check({ ...pay, meta: null })).outcome, "pending", "sans transId : en attente");
assert.equal((await fapshiProvider.check({ ...pay, meta: { fapshi_trans_id: "../../x" } })).outcome, "pending", "transId invalide : jamais utilisé dans une URL");

console.log("fapshi : tous les tests passent");
