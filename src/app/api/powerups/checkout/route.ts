import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import fs from 'fs/promises';
import path from 'path';
import { sendEmail } from '@/lib/email';
import { isStripeKeyUsable } from '@/lib/payments';

export const dynamic = 'force-dynamic';

type PowerupSku = 'dezk_pro' | 'boost' | 'qr_kit' | 'profile_setup' | 'retreat_launch';

const CATALOG: Record<
  Exclude<PowerupSku, 'boost'>,
  {
    nameDe: string;
    nameEn: string;
    descriptionDe: string;
    descriptionEn: string;
    amountCents: number;
    mode: 'payment' | 'subscription';
  }
> = {
  dezk_pro: {
    nameDe: 'ORIVE dezk Pro (Monatsabo)',
    nameEn: 'ORIVE dezk Pro (Monthly)',
    descriptionDe: 'Unbegrenzte Buchungen, 0 % Provision, Wartelisten, Intake-Formulare & eigenes Profil-Branding.',
    descriptionEn: 'Unlimited bookings, 0% commission, waitlists, intake forms & custom profile branding.',
    amountCents: 2900,
    mode: 'subscription',
  },
  qr_kit: {
    nameDe: 'Studio-QR-Kit (10 Stück)',
    nameEn: 'Studio QR Kit (10 pcs)',
    descriptionDe: '10 hochwertige QR-Aufkleber/Aufsteller für dein Studio – direkter Zugang zu deinem ORIVE-Profil & Buchung.',
    descriptionEn: '10 high-quality QR stickers/stands for your studio – direct access to your ORIVE profile & booking.',
    amountCents: 3900,
    mode: 'payment',
  },
  profile_setup: {
    nameDe: 'Done-for-you Profil- & Angebots-Setup',
    nameEn: 'Done-for-you Profile & Offerings Setup',
    descriptionDe: 'Wir richten dein Profil, Texte, Bildoptimierung, Stripe-Auszahlung und 3 Angebote komplett für dich ein.',
    descriptionEn: 'We set up your profile, copy, image optimization, Stripe payout and 3 offerings completely for you.',
    amountCents: 39900,
    mode: 'payment',
  },
  retreat_launch: {
    nameDe: 'Retreat-Launch-Paket',
    nameEn: 'Retreat Launch Package',
    descriptionDe: 'Eigene Retreat-Landingpage auf ORIVE, Zahlungsplan, Warteliste und gezielter Start-Push.',
    descriptionEn: 'Dedicated retreat landing page on ORIVE, payment plan, waitlist and targeted launch push.',
    amountCents: 49900,
    mode: 'payment',
  },
};

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const itemId = String(body.itemId || '') as PowerupSku;
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim().slice(0, 120);
    const city = String(body.city || '').trim().slice(0, 120);
    const notes = String(body.notes || '').trim().slice(0, 1000);
    const lang: 'de' | 'en' = body.lang === 'en' ? 'en' : 'de';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: lang === 'de' ? 'Bitte gib eine gültige E-Mail-Adresse an.' : 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    let productName = '';
    let productDesc = '';
    let amountCents = 0;
    let mode: 'payment' | 'subscription' = 'payment';
    let contacts = 0;

    if (itemId === 'boost') {
      const rawContacts = Number(body.contacts || 100);
      contacts = Math.max(50, Math.min(2000, Math.round(rawContacts / 50) * 50));
      amountCents = contacts * 39;
      productName =
        lang === 'de'
          ? `ORIVE Reichweiten-Boost (${contacts} Kontakte)`
          : `ORIVE Reach Boost (${contacts} contacts)`;
      productDesc =
        lang === 'de'
          ? `Gezielte Ansprache an ${contacts} interessierte Suchende${city ? ` in ${city}` : ''} (0,39 € / Kontakt, inkl. MwSt.).`
          : `Targeted outreach to ${contacts} interested seekers${city ? ` in ${city}` : ''} (€0.39 / contact, incl. VAT).`;
      mode = 'payment';
    } else if (itemId in CATALOG) {
      const item = CATALOG[itemId];
      productName = lang === 'de' ? item.nameDe : item.nameEn;
      productDesc = lang === 'de' ? item.descriptionDe : item.descriptionEn;
      amountCents = item.amountCents;
      mode = item.mode;
    } else {
      return NextResponse.json({ error: 'Unknown product.' }, { status: 400 });
    }

    const orderId = `ORV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const orderRecord = {
      orderId,
      createdAt: new Date().toISOString(),
      itemId,
      productName,
      amountCents,
      mode,
      contacts: contacts || undefined,
      name,
      email,
      city,
      notes,
      lang,
    };

    try {
      const dir = path.join(process.cwd(), '.directory-data');
      await fs.mkdir(dir, { recursive: true });
      await fs.appendFile(path.join(dir, 'powerup-orders.jsonl'), JSON.stringify(orderRecord) + '\n', 'utf8');
    } catch (e) {
      console.warn('[powerups/checkout] failed to persist order log:', e);
    }

    const origin = req.headers.get('origin') || 'https://orive.co';
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (isStripeKeyUsable(stripeKey)) {
      const stripe = new Stripe(stripeKey as string, {
        apiVersion: '2024-06-20' as any,
      });

      const lineItem: Stripe.Checkout.SessionCreateParams.LineItem =
        mode === 'subscription'
          ? {
              price_data: {
                currency: 'eur',
                product_data: { name: productName, description: productDesc },
                unit_amount: amountCents,
                recurring: { interval: 'month' },
              },
              quantity: 1,
            }
          : {
              price_data: {
                currency: 'eur',
                product_data: { name: productName, description: productDesc },
                unit_amount: amountCents,
              },
              quantity: 1,
            };

      const session = await stripe.checkout.sessions.create({
        mode,
        payment_method_types: mode === 'subscription' ? ['card', 'sepa_debit'] : ['card', 'sepa_debit', 'klarna'],
        line_items: [lineItem],
        customer_email: email,
        metadata: {
          type: 'orive_powerup',
          orderId,
          itemId,
          name,
          city,
          contacts: String(contacts || ''),
        },
        success_url: `${origin}/for-facilitators?order=success&ref=${encodeURIComponent(orderId)}&item=${encodeURIComponent(itemId)}#preise`,
        cancel_url: `${origin}/for-facilitators?order=cancelled#preise`,
      });

      return NextResponse.json({
        ok: true,
        mode: 'stripe',
        url: session.url,
        orderId,
      });
    }

    // Immediate order capture via Resend internal notification when Stripe key is not yet configured
    const internalTo = process.env.ORIVE_INTERNAL_MAIL_TO || 'hello@orive.co';
    const eur = (amountCents / 100).toFixed(2).replace('.', ',');
    await sendEmail({
      to: internalTo,
      replyTo: email,
      subject: `[ORIVE Bestellung ${orderId}] ${productName} – ${eur} €`,
      html: `
        <h2>Neue ORIVE PowerUp / Pro Bestellung</h2>
        <p><strong>Bestellnummer:</strong> ${esc(orderId)}</p>
        <p><strong>Produkt:</strong> ${esc(productName)} (${eur} €${mode === 'subscription' ? ' / Monat' : ' einmalig'})</p>
        <p><strong>Name:</strong> ${esc(name || '–')}</p>
        <p><strong>E-Mail:</strong> ${esc(email)}</p>
        ${city ? `<p><strong>Stadt / Region:</strong> ${esc(city)}</p>` : ''}
        ${contacts ? `<p><strong>Kontakte:</strong> ${contacts}</p>` : ''}
        ${notes ? `<p><strong>Nachricht / Profil-Link:</strong><br/>${esc(notes).replace(/\n/g, '<br/>')}</p>` : ''}
        <hr/>
        <p style="color:#64748b;font-size:12px;">Hinweis: STRIPE_SECRET_KEY ist auf dem Server noch nicht hinterlegt – bitte Zahlungslink oder Rechnung direkt an ${esc(email)} senden.</p>
      `,
      text: `Neue ORIVE Bestellung ${orderId}\nProdukt: ${productName} (${eur} €)\nName: ${name}\nE-Mail: ${email}\nStadt: ${city}\nNotiz: ${notes}`,
    });

    return NextResponse.json({
      ok: true,
      mode: 'invoice_request',
      orderId,
      amountEur: eur,
    });
  } catch (err: any) {
    console.error('[powerups/checkout] error:', err);
    return NextResponse.json({ error: 'Checkout failed.' }, { status: 500 });
  }
}
