import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/formation';

export const dynamic = 'force-dynamic';

const funnelSchema = z.object({
  session_key: z.string().trim().min(8).max(80),
  step: z.number().int().min(1).max(7),
  country: z.enum(['DE', 'AT', 'ES', 'PT', 'NL', 'CY']).optional(),
  proposed_name: z.string().trim().max(120).optional(),
  name_check_status: z.enum(['available', 'caution', 'blocked']).optional(),
  tier: z.enum(['basic', 'professional', 'premium']).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal('')),
  first_name: z.string().trim().max(120).optional(),
  followup_opt_in: z.boolean().optional(),
  send_summary_email: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = funnelSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid funnel payload' }, { status: 400 });
    }

    const d = parsed.data;
    const admin = getSupabaseAdmin();

    const { data: existing } = await admin
      .from('formation_funnel_sessions')
      .select('id, furthest_step, email, followup_opt_in_at, followup_status, unsubscribe_token, unsubscribed_at')
      .eq('session_key', d.session_key)
      .maybeSingle();

    const nowIso = new Date().toISOString();
    const nextEmail = d.email && d.email.length > 3 ? d.email.toLowerCase() : existing?.email || null;
    const nextOptInAt =
      d.followup_opt_in === true
        ? existing?.followup_opt_in_at || nowIso
        : existing?.followup_opt_in_at || null;

    let nextFollowupStatus = existing?.followup_status || 'none';
    if (
      nextFollowupStatus === 'none' &&
      nextEmail &&
      nextOptInAt &&
      !existing?.unsubscribed_at
    ) {
      nextFollowupStatus = 'eligible';
    }

    const furthestStep = Math.max(existing?.furthest_step || 1, d.step);

    const payload: Record<string, unknown> = {
      session_key: d.session_key,
      current_step: d.step,
      furthest_step: furthestStep,
      last_step_at: nowIso,
      followup_status: nextFollowupStatus,
    };
    if (d.country) payload.country = d.country;
    if (d.proposed_name !== undefined) payload.proposed_name = d.proposed_name || null;
    if (d.name_check_status) payload.name_check_status = d.name_check_status;
    if (d.tier) payload.tier = d.tier;
    if (nextEmail) payload.email = nextEmail;
    if (d.first_name) payload.first_name = d.first_name;
    if (nextOptInAt) payload.followup_opt_in_at = nextOptInAt;

    const { data: saved, error } = await admin
      .from('formation_funnel_sessions')
      .upsert(payload, { onConflict: 'session_key' })
      .select('id, unsubscribe_token, proposed_name, country')
      .single();

    if (error || !saved) {
      console.error('[Formation Funnel Upsert Error]:', error);
      return NextResponse.json({ error: 'Could not save funnel state' }, { status: 500 });
    }

    // Optional immediate summary email requested by the user ("Ergebnis per E-Mail sichern")
    if (d.send_summary_email && nextEmail && process.env.RESEND_API_KEY) {
      const origin = process.env.NEXT_PUBLIC_APP_URL || 'https://orive.co';
      const resumeUrl = `${origin}/formation/checkout?country=${encodeURIComponent(saved.country || 'DE')}&tier=professional${
        saved.proposed_name ? `&name=${encodeURIComponent(saved.proposed_name)}` : ''
      }`;
      const unsubUrl = `${origin}/api/formation/unsubscribe?token=${saved.unsubscribe_token}`;

      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'ORIVE Formation <formation@orive.co>',
          to: [nextEmail],
          subject: `Dein ORIVE Namenscheck: ${saved.proposed_name || 'Einzelunternehmen'}`,
          html: `
            <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#01223F">
              <h2 style="font-size:18px;margin-bottom:8px">Dein gespeichertes Namenscheck-Ergebnis</h2>
              <p style="font-size:14px;color:#475569;line-height:1.5">
                Du hast deine gewünschte Geschäftsbezeichnung <strong>${saved.proposed_name || 'Einzelunternehmen'}</strong> (${saved.country || 'DE'}) über ORIVE vorgeprüft.
              </p>
              <p style="margin:24px 0">
                <a href="${resumeUrl}" style="background:#01223F;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">
                  Gründung jetzt fortsetzen →
                </a>
              </p>
              <p style="font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px">
                ORIVE Formation · Keine Rechts- oder Steuerberatung (§ 3 StBerG/RDG).<br/>
                <a href="${unsubUrl}" style="color:#64748b">Keine weiteren Erinnerungen erhalten (Abmelden)</a>
              </p>
            </div>
          `,
        }),
      }).catch((err) => console.warn('[Formation Summary Email Failed]:', err));
    }

    return NextResponse.json({ ok: true, id: saved.id });
  } catch (err: any) {
    console.error('[Formation Funnel Error]:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
