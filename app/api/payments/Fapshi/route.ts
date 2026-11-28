
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    // 1. Vérifier la configuration
    const apiUser = process.env.FAPSHI_API_USER;
    const apiKey = process.env.FAPSHI_API_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (!apiUser || !apiKey || !siteUrl) {
      console.error('Configuration Fapshi incomplète');

      return NextResponse.json(
        { error: 'Configuration du paiement indisponible' },
        { status: 500 }
      );
    }

    // 2. Récupérer les données
    const body = await req.json();
    const { amount, email, name, phone } = body;

    // 3. Valider les informations
    const paymentAmount = Number(amount);

    if (
      !Number.isSafeInteger(paymentAmount) ||
      paymentAmount <= 0
    ) {
      return NextResponse.json(
        { error: 'Montant invalide' },
        { status: 400 }
      );
    }

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: 'Adresse email invalide' },
        { status: 400 }
      );
    }

    if (
      typeof name !== 'string' ||
      name.trim().length < 2
    ) {
      return NextResponse.json(
        { error: 'Nom invalide' },
        { status: 400 }
      );
    }

    if (
      typeof phone !== 'string' ||
      !/^\+?[0-9\s()-]{8,20}$/.test(phone)
    ) {
      return NextResponse.json(
        { error: 'Numéro de téléphone invalide' },
        { status: 400 }
      );
    }

    // 4. Générer une référence unique
    const reference = `studyhelper_${randomUUID()}`;

    // 5. Construire l'URL de retour
    const redirectUrl = new URL('/payments/return', siteUrl);
    redirectUrl.searchParams.set('ref', reference);

    // 6. Envoyer la demande à Fapshi
    const response = await fetch(
      'https://live.fapshi.com/initiate-pay',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apiuser: apiUser,
          apikey: apiKey,
        },
        body: JSON.stringify({
          amount: paymentAmount,
          email: email.trim(),
          redirectUrl: redirectUrl.toString(),
          userId: name.trim(),
          externalId: reference,
          message: 'Abonnement Premium Studyhelper',
          // Ajouter phone uniquement si ton intégration
          // Fapshi utilise ce champ dans son API.
        }),
        signal: AbortSignal.timeout(15000),
        cache: 'no-store',
      }
    );

    // 7. Lire la réponse de Fapshi
    const data = await response.json();

    if (!response.ok) {
      console.error('Erreur Fapshi:', response.status, data);

      return NextResponse.json(
        { error: 'Impossible d’initier le paiement' },
        { status: 502 }
      );
    }

    // 8. Récupérer le lien de paiement
    const paymentUrl = data?.paymentLink || data?.link;

    if (
      typeof paymentUrl !== 'string' ||
      !paymentUrl.startsWith('https://')
    ) {
      console.error('Lien Fapshi invalide:', data);

      return NextResponse.json(
        { error: 'Lien de paiement indisponible' },
        { status: 502 }
      );
    }

    // 9. Retourner les informations au frontend
    return NextResponse.json({
      success: true,
      paymentUrl,
      ref: reference,
    });

  } catch (error) {
    console.error('Erreur API paiement:', error);

    return NextResponse.json(
      { error: 'Une erreur est survenue lors du paiement' },
      { status: 500 }
    );
  }
}
