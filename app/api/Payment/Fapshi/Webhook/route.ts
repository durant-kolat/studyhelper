import { handleProviderNotification } from "@/lib/billing/notification-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Notification Fapshi (URL à enregistrer dans le tableau de bord Fapshi : https://TON-SITE/api/payments/fapshi/webhook).
// Elle n'est JAMAIS crue : elle ne sert qu'à déclencher la vérification serveur (lecture de /payment-status chez Fapshi, puis
// comparaison montant / référence / utilisateur avec NOTRE base). Fapshi renvoie notre référence dans « externalId ».
const OPTS = { name: "fapshi", refKeys: ["externalId"] };

export async function POST(req: Request) {
  return handleProviderNotification(req, OPTS);
}
export async function GET(req: Request) {
  return handleProviderNotification(req, OPTS);
}
