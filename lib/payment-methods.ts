// Moyens de paiement Premium — partagés entre le navigateur (choix, champ téléphone) et le serveur (routage, validation). Aucun secret ici.
//
// Un SEUL prestataire : FAPSHI (https://fapshi.com). MTN Mobile Money et Orange Money sont proposés via le paiement direct de Fapshi :
// le client saisit son numéro, reçoit la demande de paiement sur son téléphone et la confirme lui-même chez l'opérateur.
// Study Helper ne demande, ne reçoit et n'enregistre JAMAIS le code secret (PIN) Mobile Money.
//
// Anciens prestataires (CamPay, Lygos, Monetbil, CinetPay, MTN/Orange/PayPal directs) : RETIRÉS ; leurs transactions restent dans la
// base (historique) et s'affichent toujours (voir methodLabel).

export type ProviderId = "fapshi";
export type PaymentMethodId = "mtn" | "orange";

export type PaymentMethod = {
  id: PaymentMethodId;
  label: string;
  /** Une phrase qui explique le parcours au client. */
  tagline: string;
  provider: ProviderId;
  /** Logo servi depuis /public/payment (aucune dépendance externe). */
  logo: string;
  /** Le numéro de téléphone est demandé : la demande de paiement est envoyée à ce numéro. */
  requiresPhone: boolean;
  /** push = confirmation sur le téléphone. */
  flow: "push" | "redirect";
  /** Valeur « medium » du paiement direct Fapshi. */
  medium: "mobile money" | "orange money";
};

export const PAYMENT_METHODS: Record<PaymentMethodId, PaymentMethod> = {
  mtn: {
    id: "mtn",
    label: "MTN MoMo",
    tagline: "Confirmation directement sur votre téléphone",
    provider: "fapshi",
    logo: "/payment/mtn-momo.svg",
    requiresPhone: true,
    flow: "push",
    medium: "mobile money",
  },
  orange: {
    id: "orange",
    label: "Orange Money",
    tagline: "Confirmation directement sur votre téléphone",
    provider: "fapshi",
    logo: "/payment/orange-money.svg",
    requiresPhone: true,
    flow: "push",
    medium: "orange money",
  },
};

/** Ordre d'affichage dans la fiche de paiement. */
export const CHECKOUT_METHODS: PaymentMethodId[] = ["mtn", "orange"];

export function isPaymentMethodId(value: unknown): value is PaymentMethodId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PAYMENT_METHODS, value);
}

export function methodRequiresPhone(id: PaymentMethodId): boolean {
  return PAYMENT_METHODS[id].requiresPhone;
}

/** Libellé d'un moyen de paiement enregistré, y compris les ANCIENNES valeurs de l'historique (cartes, PayPal, CamPay, Lygos…). */
export function methodLabel(method: string | null | undefined, provider?: string | null): string {
  if (method && isPaymentMethodId(method)) return PAYMENT_METHODS[method].label;
  if (method === "mastercard") return "Mastercard";
  if (method === "visa") return "Carte Visa";
  if (method === "card") return "Visa / Mastercard";
  if (method === "paypal") return "PayPal";
  if (provider === "monetbil" || provider === "campay" || provider === "cinetpay") return "Mobile Money";
  return method ?? "—";
}

// ---------------------------------------------------------------------------
// Numéro de téléphone (Cameroun). Modifie ces constantes pour un autre pays.
// ---------------------------------------------------------------------------

export const PHONE_COUNTRY_CODE = "237";
const NATIONAL_MOBILE = /^6\d{8}$/; // 9 chiffres, commence par 6

export const PHONE_REQUIRED_MESSAGE = "Le numéro de téléphone est obligatoire.";
export const PHONE_INVALID_MESSAGE =
  "Numéro invalide : saisis 9 chiffres commençant par 6 (ex. 6XX XXX XXX).";

export type PhoneCheck =
  | { ok: true; /** 9 chiffres */ national: string; /** 237 + 9 chiffres (MSISDN) */ international: string }
  | { ok: false; error: string };

/**
 * Valide et normalise un numéro mobile camerounais.
 * Accepte « 677 12 34 56 », « 677-12-34-56 », « +237 677 12 34 56 », « 00237677123456 »…
 */
export function validateMobileMoneyPhone(input: string | null | undefined): PhoneCheck {
  const raw = (input ?? "").trim();
  if (!raw) return { ok: false, error: PHONE_REQUIRED_MESSAGE };

  let digits = raw.replace(/[\s.\-()\u00a0]/g, "");
  if (!/^\+?\d+$/.test(digits)) return { ok: false, error: PHONE_INVALID_MESSAGE };
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);

  if (digits.startsWith(PHONE_COUNTRY_CODE) && digits.length === PHONE_COUNTRY_CODE.length + 9) {
    digits = digits.slice(PHONE_COUNTRY_CODE.length);
  }

  if (!NATIONAL_MOBILE.test(digits)) return { ok: false, error: PHONE_INVALID_MESSAGE };
  return { ok: true, national: digits, international: `${PHONE_COUNTRY_CODE}${digits}` };
}

/** « 677123456 » → « 6•• ••• •56 » : de quoi s'y retrouver sans stocker le numéro complet. */
export function maskPhone(national: string): string {
  return `${national.slice(0, 1)}•• ••• •${national.slice(-2)}`;
}
