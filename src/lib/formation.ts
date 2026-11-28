import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';

export type FormationCountry = 'DE' | 'AT' | 'ES' | 'PT' | 'NL' | 'CY';
export type FormationTier = 'basic' | 'professional' | 'premium';
export type FormationMode = 'self_filing' | 'partner_assisted';

export const FORMATION_COUNTRIES: Record<
  FormationCountry,
  {
    nameDe: string;
    legalFormDe: string;
    mode: FormationMode;
    live: boolean;
    idLabelDe: string;
    noteDe: string;
  }
> = {
  DE: {
    nameDe: 'Deutschland',
    legalFormDe: 'Einzelunternehmen (Freiberufler § 18 EStG oder Gewerbe § 14 GewO)',
    mode: 'self_filing',
    live: true,
    idLabelDe: 'Steuerliche Identifikationsnummer (11-stellig)',
    noteDe: 'Geführtes Self-Filing inkl. IDnow-Identifizierung, Plausibilitätscheck, PDF-Paket & ELSTER/Gewerbeamt-Anleitung (StBerG-konform).',
  },
  AT: {
    nameDe: 'Österreich',
    legalFormDe: 'Einzelunternehmen (EPU)',
    mode: 'self_filing',
    live: false,
    idLabelDe: 'SVNR / ID Austria',
    noteDe: 'Warteliste — GISA/USP & FinanzOnline Vorbereitung in Arbeit.',
  },
  ES: {
    nameDe: 'Spanien',
    legalFormDe: 'Autónomo',
    mode: 'partner_assisted',
    live: false,
    idLabelDe: 'NIE-Nummer',
    noteDe: 'Warteliste — Partner-Gestoría-Anbindung in Vorbereitung.',
  },
  PT: {
    nameDe: 'Portugal',
    legalFormDe: 'Empresário em Nome Individual / Trabalhador Independente',
    mode: 'partner_assisted',
    live: false,
    idLabelDe: 'NIF-Nummer',
    noteDe: 'Warteliste — Partner-Contabilista-Anbindung in Vorbereitung.',
  },
  NL: {
    nameDe: 'Niederlande',
    legalFormDe: 'Eenmanszaak',
    mode: 'self_filing',
    live: false,
    idLabelDe: 'BSN (Burgerservicenummer)',
    noteDe: 'Warteliste — KVK-Terminvorbereitung in Arbeit (persönlicher Termin vor Ort Pflicht).',
  },
  CY: {
    nameDe: 'Zypern',
    legalFormDe: 'Sole Trader',
    mode: 'partner_assisted',
    live: false,
    idLabelDe: 'TIC / Yellow Slip (MEU1)',
    noteDe: 'Warteliste — Lokale Accountant-Anbindung in Vorbereitung.',
  },
};

/** Authoritative server-side pricing in EUR cents (Qonto-inspired 0€ Starter + optional HITL/Concierge upgrades). */
export const FORMATION_PRICING_CENTS: Record<FormationTier, { label: string; amountCents: number; description: string }> = {
  basic: {
    label: 'Einzelunternehmen Starter (Kostenlos)',
    amountCents: 0,
    description: 'Kostenlose Gründungsvorbereitung: Live-Namenscheck, strukturierter Intake, DE-Gründungspaket (PDF) & ELSTER/Gewerbeamt-Leitfaden.',
  },
  professional: {
    label: 'Einzelunternehmen Professional (HITL-geprüft)',
    amountCents: 7900,
    description: 'Alles aus Starter + IDnow-Identifizierung (KYC), persönliche Human-in-the-Loop-Prüfung, WZ-2008 & § 18/§ 14 Check + 12 Mon. Dokumentensafe.',
  },
  premium: {
    label: 'Einzelunternehmen Concierge',
    amountCents: 19900,
    description: 'Alles aus Professional + Prioritäts-Review (24–48h), Rückfragen-Begleitung bis zur Steuernummer & Steuerberater-Übergabepaket.',
  },
};

export const formationCheckoutSchema = z.object({
  country: z.enum(['DE', 'AT', 'ES', 'PT', 'NL', 'CY']).default('DE'),
  tier: z.enum(['basic', 'professional', 'premium']).default('professional'),
  legal_first_name: z.string().trim().min(1).max(120),
  legal_last_name: z.string().trim().min(1).max(120),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD erforderlich'),
  nationality: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  street_address: z.string().trim().min(2).max(200),
  postal_code: z.string().trim().min(3).max(20),
  city: z.string().trim().min(2).max(120),
  trade_name: z.string().trim().max(160).optional().or(z.literal('')),
  activity_description: z.string().trim().min(15, 'Bitte beschreibe deine Tätigkeit genauer (mind. 15 Zeichen)').max(2000),
  planned_start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD erforderlich'),
  estimated_annual_revenue_eur: z.coerce.number().int().min(0).max(10_000_000).default(20000),
  kleinunternehmer_opt_in: z.boolean().default(true),
  tax_id: z.string().trim().max(40).optional().or(z.literal('')),
  municipality: z.string().trim().max(120).optional().or(z.literal('')),
  is_side_business: z.boolean().default(false),
  accept_agb: z.literal(true),
  accept_privacy: z.literal(true),
  accept_no_tax_advice: z.literal(true),
});

export const formationIntakeUpdateSchema = z.object({
  case_id: z.string().uuid(),
  activity_description: z.string().trim().min(15).max(2000).optional(),
  trade_name: z.string().trim().max(160).optional(),
  street_address: z.string().trim().min(2).max(200).optional(),
  postal_code: z.string().trim().min(3).max(20).optional(),
  city: z.string().trim().min(2).max(120).optional(),
  estimated_annual_revenue_eur: z.coerce.number().int().min(0).max(10_000_000).optional(),
  kleinunternehmer_opt_in: z.boolean().optional(),
  tax_id: z.string().trim().max(40).optional(),
  municipality: z.string().trim().max(120).optional(),
});

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase server credentials (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) are missing.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/**
 * Guest Checkout helper: resolves an existing auth.users account by email or creates one seamlessly,
 * then sends a 1-click Magic Link to /formation/dashboard via Resend so there is zero login wall.
 */
export async function resolveOrCreateGuestUser(
  admin: SupabaseClient,
  email: string,
  fullName: string
): Promise<{ userId: string; isNew: boolean }> {
  const normalized = email.trim().toLowerCase();

  // Try creating the user first (idempotent check via error if email already exists)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: normalized,
    email_confirm: true,
    user_metadata: { full_name: fullName, source: 'orive_formation_guest' },
  });

  if (created?.user?.id) {
    return { userId: created.user.id, isNew: true };
  }

  // User already exists — look up via generateLink (returns user.id without listing all users)
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: normalized,
  });

  if (linkData?.user?.id) {
    return { userId: linkData.user.id, isNew: false };
  }

  console.error('[Formation Guest User Resolve Error]:', createErr, linkErr);
  throw new Error('Account konnte nicht automatisch zugeordnet werden.');
}

export async function sendFormationDashboardMagicLink(
  admin: SupabaseClient,
  email: string,
  firstName: string,
  caseId: string,
  isFreeStarter: boolean
) {
  if (!process.env.RESEND_API_KEY) return;
  const origin = process.env.NEXT_PUBLIC_APP_URL || 'https://orive.co';
  const redirectTo = `${origin}/formation/dashboard?case=${caseId}`;

  const { data: linkData } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: email.trim().toLowerCase(),
    options: { redirectTo },
  });

  const actionLink = linkData?.properties?.action_link || redirectTo;
  const subject = isFreeStarter
    ? 'Dein kostenloses DE-Gründungspaket ist bereit — ORIVE Formation'
    : 'Dein Zugang zum ORIVE Gründungs-Dashboard';

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'ORIVE Formation <formation@orive.co>',
      to: [email.trim().toLowerCase()],
      subject,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#01223F">
          <p style="font-size:14px">Hallo ${firstName || ''},</p>
          <p style="font-size:14px;color:#475569;line-height:1.5">
            ${
              isFreeStarter
                ? 'dein kostenloser Gründungsfall (Starter · 0 €) wurde angelegt. Über den sicheren 1-Klick-Link unten gelangst du direkt in dein Gründungs-Dashboard und deinen Dokumentensafe:'
                : 'vielen Dank für deine Bestellung. Über den sicheren 1-Klick-Link unten gelangst du jederzeit direkt in dein Gründungs-Dashboard:'
            }
          </p>
          <p style="margin:24px 0">
            <a href="${actionLink}" style="background:#01223F;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">
              Zum Gründungs-Dashboard →
            </a>
          </p>
          <p style="font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px">
            Case-ID: ${caseId} · ORIVE Formation · Keine Rechts- oder Steuerberatung (§ 3 StBerG/RDG).
          </p>
        </div>
      `,
    }),
  }).catch((err) => console.warn('[Formation Magic Link Email Failed]:', err));
}

export function verifyWebhookSecret(req: Request): boolean {
  const expected = process.env.ORIVE_WEBHOOK_SECRET || '';
  const received = req.headers.get('x-orive-webhook-secret') || '';
  if (expected.length < 16 || received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}

export async function logFormationAudit(
  admin: SupabaseClient,
  entry: {
    case_id: string;
    actor_type: 'user' | 'system' | 'stripe' | 'idnow' | 'n8n' | 'openclaw' | 'human_reviewer' | 'partner';
    actor_id?: string | null;
    event_type: string;
    from_status?: string | null;
    to_status?: string | null;
    payload?: Record<string, unknown>;
  }
) {
  const { error } = await admin.from('formation_audit_log').insert({
    case_id: entry.case_id,
    actor_type: entry.actor_type,
    actor_id: entry.actor_id ?? null,
    event_type: entry.event_type,
    from_status: entry.from_status ?? null,
    to_status: entry.to_status ?? null,
    payload: entry.payload ?? {},
  });
  if (error) {
    console.error('[Formation Audit Log Error]:', error);
  }
}

export async function triggerN8nWebhook(pathSuffix: string, payload: Record<string, unknown>) {
  const baseUrl = (process.env.N8N_WEBHOOK_BASE_URL || '').replace(/\/$/, '');
  const secret = process.env.ORIVE_WEBHOOK_SECRET || '';
  if (!baseUrl) {
    console.warn(`[Formation n8n] N8N_WEBHOOK_BASE_URL not configured — skipping ${pathSuffix}`);
    return { triggered: false as const };
  }
  const res = await fetch(`${baseUrl}/${pathSuffix.replace(/^\//, '')}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-orive-webhook-secret': secret,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`n8n webhook ${pathSuffix} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return { triggered: true as const };
}
