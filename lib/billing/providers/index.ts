// Registre des prestataires : un seul endroit pour passer d'un moyen de paiement (mtn / orange) ou d'un identifiant enregistré
// au bon prestataire. Aujourd'hui : FAPSHI pour les deux. Anciens prestataires (CamPay, Lygos, Monetbil, CinetPay, MTN / Orange /
// PayPal directs) : retirés ; leurs paiements restent dans l'historique (providerById renvoie null → « unsupported », jamais activés).

import { PAYMENT_METHODS, type PaymentMethodId, type ProviderId } from "../../payment-methods";
import { fapshiProvider } from "./fapshi";
import { supportsAutoRenew, type PaymentProvider } from "./types";

const REGISTRY: Record<ProviderId, PaymentProvider> = {
  fapshi: fapshiProvider,
};

export function providerForMethod(method: PaymentMethodId): PaymentProvider {
  return REGISTRY[PAYMENT_METHODS[method].provider];
}

/** Prestataire d'un paiement déjà enregistré ; null pour les ANCIENS (hors circuit, historique seulement). */
export function providerById(id: string | null | undefined): PaymentProvider | null {
  return id && Object.prototype.hasOwnProperty.call(REGISTRY, id) ? REGISTRY[id as ProviderId] : null;
}

export function allProviders(): PaymentProvider[] {
  return Object.values(REGISTRY);
}

/** Au moins un moyen de paiement configuré offre-t-il un VRAI renouvellement automatique ? */
export function autoRenewAvailable(): boolean {
  return allProviders().some((p) => supportsAutoRenew(p) && p.isConfigured());
}

export { supportsAutoRenew, fapshiProvider };
export type { PaymentProvider };
