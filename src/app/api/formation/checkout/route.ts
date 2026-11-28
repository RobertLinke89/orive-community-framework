import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import {
  FORMATION_COUNTRIES,
  FORMATION_PRICING_CENTS,
  formationCheckoutSchema,
  getAuthenticatedUser,
  getSupabaseAdmin,
  logFormationAudit,
  resolveOrCreateGuestUser,
  sendFormationDashboardMagicLink,
  triggerN8nWebhook,
} from '@/lib/formation';
import { isStripeKeyUsable } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = formationCheckoutSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ungültige Eingaben.', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const countryCfg = FORMATION_COUNTRIES[input.country];
    if (!countryCfg.live) {
      return NextResponse.json(
        {
          error: `${countryCfg.nameDe} befindet sich aktuell in der Warteliste. Derzeit ist Deutschland (DE) als Live-Flow verfügbar.`,
        },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();

    // Guest Checkout: use logged-in user if available, otherwise seamlessly resolve/create by email
    let authUser = await getAuthenticatedUser(req);
    let userId = authUser?.id || '';
    let isGuest = false;
    if (!userId) {
      const guest = await resolveOrCreateGuestUser(
        admin,
        input.email,
        `${input.legal_first_name} ${input.legal_last_name}`.trim()
      );
      userId = guest.userId;
      isGuest = true;
    }

    const pricing = FORMATION_PRICING_CENTS[input.tier];
    const isFreeStarter = pricing.amountCents === 0;
    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get('origin') ||
      'https://orive.co';

    // Optional link to facilitator_accounts
    const { data: facAcc } = await admin
      .from('facilitator_accounts')
      .select('facilitator_id')
      .eq('user_id', userId)
      .maybeSingle();

    const nowIso = new Date().toISOString();
    const initialStatus = isFreeStarter ? 'paid' : 'payment_pending';

    const { data: createdCase, error: caseErr } = await admin
      .from('formation_cases')
      .insert({
        user_id: userId,
        facilitator_id: facAcc?.facilitator_id ?? null,
        country: input.country,
        fulfillment_mode: countryCfg.mode,
        tier: input.tier,
        status: initialStatus,
        currency: 'EUR',
        amount_cents: pricing.amountCents,
        paid_at: isFreeStarter ? nowIso : null,
      })
      .select('id')
      .single();

    if (caseErr || !createdCase) {
      console.error('[Formation Checkout] Case insert failed:', caseErr);
      return NextResponse.json({ error: 'Gründungsfall konnte nicht angelegt werden.' }, { status: 500 });
    }

    const { error: intakeErr } = await admin.from('formation_intake').insert({
      case_id: createdCase.id,
      user_id: userId,
      legal_first_name: input.legal_first_name,
      legal_last_name: input.legal_last_name,
      birth_date: input.birth_date,
      nationality: input.nationality,
      email: input.email,
      phone: input.phone || null,
      street_address: input.street_address,
      postal_code: input.postal_code,
      city: input.city,
      residence_country: input.country,
      trade_name: input.trade_name || null,
      activity_description: input.activity_description,
      planned_start_date: input.planned_start_date,
      estimated_annual_revenue_eur: input.estimated_annual_revenue_eur,
      kleinunternehmer_opt_in: input.kleinunternehmer_opt_in,
      country_specific: {
        tax_id: input.tax_id || null,
        municipality: input.municipality || input.city,
        is_side_business: input.is_side_business,
      },
      agb_accepted_at: nowIso,
      privacy_accepted_at: nowIso,
      no_tax_advice_disclaimer_accepted_at: nowIso,
    });

    if (intakeErr) {
      console.error('[Formation Checkout] Intake insert failed:', intakeErr);
      return NextResponse.json({ error: 'Intake-Daten konnten nicht gespeichert werden.' }, { status: 500 });
    }

    // ── FREE 0 € STARTER FLOW (Qonto-Style) ──
    if (isFreeStarter) {
      await logFormationAudit(admin, {
        case_id: createdCase.id,
        actor_type: 'user',
        actor_id: userId,
        event_type: 'free_starter_formation_created',
        from_status: 'draft',
        to_status: 'paid',
        payload: { tier: input.tier, country: input.country, amount_cents: 0, guest_checkout: isGuest },
      });

      // Mark funnel session as converted
      await admin
        .from('formation_funnel_sessions')
        .update({
          furthest_step: 7,
          current_step: 7,
          followup_status: 'converted',
          converted_case_id: createdCase.id,
        })
        .eq('email', input.email.trim().toLowerCase())
        .neq('followup_status', 'converted');

      // Generate DE PDF pack immediately if webhook secret is configured
      const secret = process.env.ORIVE_WEBHOOK_SECRET || '';
      if (secret) {
        await fetch('http://127.0.0.1:8089/api/internal/formation/generate-de-pack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-orive-webhook-secret': secret },
          body: JSON.stringify({ case_id: createdCase.id }),
        }).catch((e) => console.warn('[Formation Free Starter PDF Trigger]:', e));
      }

      // Send 1-click Magic Link to Dashboard
      await sendFormationDashboardMagicLink(admin, input.email, input.legal_first_name, createdCase.id, true);

      // Optional n8n notification
      await triggerN8nWebhook('formation/on-paid', {
        case_id: createdCase.id,
        tier: input.tier,
        free_starter: true,
      }).catch(() => {});

      return NextResponse.json({
        freeStarter: true,
        caseId: createdCase.id,
        redirectUrl: `/formation/dashboard?case=${createdCase.id}&starter=1${isGuest ? '&magic_link_sent=1' : ''}`,
      });
    }

    // ── PAID UPGRADE FLOW (Professional 79 € / Concierge 199 €) via Stripe Checkout ──
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!isStripeKeyUsable(stripeSecretKey)) {
      return NextResponse.json(
        { error: 'Stripe-Zahlungen sind auf diesem Server aktuell nicht konfiguriert.' },
        { status: 503 }
      );
    }

    const stripe = new Stripe(stripeSecretKey as string, {
      apiVersion: '2024-06-20' as any,
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card', 'sepa_debit'],
      mode: 'payment',
      customer_email: input.email,
      line_items: [
        {
          price_data: {
            currency: 'eur',
            unit_amount: pricing.amountCents,
            product_data: {
              name: `ORIVE ${pricing.label} (${input.country})`,
              description: pricing.description,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: 'orive_formation',
        caseId: createdCase.id,
        userId,
        country: input.country,
        tier: input.tier,
      },
      success_url: `${origin}/formation/dashboard?case=${createdCase.id}&checkout=success${isGuest ? '&magic_link_sent=1' : ''}`,
      cancel_url: `${origin}/formation/checkout?country=${input.country}&tier=${input.tier}&cancelled=1`,
    });

    await admin
      .from('formation_cases')
      .update({ stripe_checkout_session_id: session.id })
      .eq('id', createdCase.id);

    await logFormationAudit(admin, {
      case_id: createdCase.id,
      actor_type: 'user',
      actor_id: userId,
      event_type: 'checkout_session_created',
      from_status: 'draft',
      to_status: 'payment_pending',
      payload: {
        tier: input.tier,
        country: input.country,
        amount_cents: pricing.amountCents,
        stripe_session_id: session.id,
        guest_checkout: isGuest,
      },
    });

    if (isGuest) {
      await sendFormationDashboardMagicLink(admin, input.email, input.legal_first_name, createdCase.id, false);
    }

    return NextResponse.json({
      url: session.url,
      caseId: createdCase.id,
    });
  } catch (error: any) {
    console.error('[Formation Checkout Error]:', error);
    return NextResponse.json(
      { error: error?.message || 'Checkout konnte nicht gestartet werden.' },
      { status: 500 }
    );
  }
}
