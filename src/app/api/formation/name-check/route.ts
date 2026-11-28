import { NextResponse } from 'next/server';
import { promises as dns } from 'dns';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/formation';

export const dynamic = 'force-dynamic';

function slugifyForDomain(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 50);
}

async function checkDomainLive(domain: string): Promise<'likely_free' | 'taken' | 'unknown'> {
  try {
    // Live DNS NS/A lookup: if nameservers or A/AAAA records exist, the domain is definitely registered.
    const ns = await dns.resolveNs(domain).catch(() => null);
    if (ns && ns.length > 0) return 'taken';
    const a = await dns.resolve4(domain).catch(() => null);
    if (a && a.length > 0) return 'taken';
    return 'likely_free';
  } catch {
    return 'unknown';
  }
}

const nameCheckSchema = z.object({
  name: z.string().trim().min(2, 'Bitte gib mindestens 2 Zeichen ein.').max(120),
  country: z.enum(['DE', 'AT', 'ES', 'PT', 'NL', 'CY']).default('DE'),
});

const FORBIDDEN_LEGAL_SUFFIXES = [
  { pattern: /\bgmbh\b/i, label: 'GmbH' },
  { pattern: /\bug\b/i, label: 'UG (haftungsbeschränkt)' },
  { pattern: /\bag\b/i, label: 'AG' },
  { pattern: /\be\.?\s?k\.?\b/i, label: 'e.K.' },
  { pattern: /\bohg\b/i, label: 'OHG' },
  { pattern: /\bkg\b/i, label: 'KG' },
  { pattern: /\bgbr\b/i, label: 'GbR' },
  { pattern: /\bltd\.?\b/i, label: 'Ltd.' },
  { pattern: /\binc\.?\b/i, label: 'Inc.' },
  { pattern: /\bs\.?l\.?\b/i, label: 'S.L.' },
  { pattern: /\bb\.?v\.?\b/i, label: 'B.V.' },
  { pattern: /\bpartner(schaft)?\b/i, label: 'Partnerschaft' },
];

const REGULATED_HEALTH_OR_TITLE_TERMS = [
  { pattern: /\b(arzt|ärztin|dr\.?\s*med|medizin|klinik|ambulatorium)\b/i, reason: 'Heilberufliche / medizinische Bezeichnung — nur mit Approbation bzw. behördlicher Zulassung zulässig.' },
  { pattern: /\bpsychotherap/i, reason: '„Psychotherapie“ ist gesetzlich geschützt (PsychThG / HPG) und erfordert eine entsprechende Erlaubnis.' },
  { pattern: /\bheilpraktik/i, reason: '„Heilpraktiker“ erfordert zwingend eine behördliche Erlaubnis nach dem Heilpraktikergesetz (HPG).' },
  { pattern: /\binstitut\b/i, reason: '„Institut“ wird von IHK/Gewerbeämtern bei Einzelunternehmen häufig als irreführend beanstandet (vermittelt wissenschaftlichen/öffentlichen Charakter).' },
  { pattern: /\bakademie\b/i, reason: '„Akademie“ kann bei Einzelunternehmen als Größen-/Ausbildungs-Irreführung geprüft werden.' },
];

export type NameCheckItem = {
  id: string;
  title: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
};

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = nameCheckSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Bitte gib eine gültige Geschäftsbezeichnung (2–120 Zeichen) ein.' },
        { status: 400 }
      );
    }

    const { name, country } = parsed.data;
    const checks: NameCheckItem[] = [];

    // 1. Formal sole-proprietorship legal suffix check
    const suffixHits = FORBIDDEN_LEGAL_SUFFIXES.filter((s) => s.pattern.test(name)).map((s) => s.label);
    if (suffixHits.length > 0) {
      checks.push({
        id: 'legal_suffix',
        title: 'Rechtsform-Zulässigkeit (Einzelunternehmen)',
        status: 'fail',
        detail: `Unzulässiger Rechtsformzusatz erkannt (${suffixHits.join(', ')}). Ein Einzelunternehmen darf keinen Kapital- oder Personengesellschaftszusatz führen (§ 18 HGB / § 5 UWG).`,
      });
    } else {
      checks.push({
        id: 'legal_suffix',
        title: 'Rechtsform-Zulässigkeit (Einzelunternehmen)',
        status: 'pass',
        detail: 'Kein unzulässiger Rechtsformzusatz erkannt. Als Geschäftsbezeichnung zusammen mit deinem Vor- und Nachnamen formal zulässig.',
      });
    }

    // 2. Regulated health / protected title check (especially relevant for facilitators)
    const regulatedHits = REGULATED_HEALTH_OR_TITLE_TERMS.filter((r) => r.pattern.test(name));
    if (regulatedHits.length > 0) {
      checks.push({
        id: 'regulated_terms',
        title: 'Geschützte Berufs- & Heilbezeichnungen',
        status: 'warn',
        detail: regulatedHits.map((h) => h.reason).join(' '),
      });
    } else {
      checks.push({
        id: 'regulated_terms',
        title: 'Geschützte Berufs- & Heilbezeichnungen',
        status: 'pass',
        detail: 'Keine geschützten medizinischen, psychotherapeutischen oder institutionellen Begriffe erkannt.',
      });
    }

    // 3. Real collision check against ORIVE's live facilitator directory (28k+ entries in Supabase)
    let directoryMatches: Array<{ name: string; city: string | null }> = [];
    try {
      const admin = getSupabaseAdmin();
      const cleaned = name.replace(/[%_]/g, '').trim();
      const { data } = await admin
        .from('facilitators')
        .select('name, city')
        .ilike('name', `%${cleaned}%`)
        .limit(5);

      directoryMatches = (data || []).map((r: any) => ({
        name: String(r.name || ''),
        city: r.city ? String(r.city) : null,
      }));
    } catch (dbErr) {
      console.warn('[Formation NameCheck] Directory lookup skipped:', dbErr);
    }

    if (directoryMatches.length > 0) {
      checks.push({
        id: 'directory_collision',
        title: 'Branchen-Abgleich (ORIVE Verzeichnis)',
        status: 'warn',
        detail: `${directoryMatches.length} ähnliche Einträge im europäischen Facilitator-Verzeichnis gefunden (${directoryMatches
          .slice(0, 3)
          .map((m) => (m.city ? `${m.name} · ${m.city}` : m.name))
          .join(', ')}). Prüfe die Verwechslungsgefahr in deiner Region.`,
      });
    } else {
      checks.push({
        id: 'directory_collision',
        title: 'Branchen-Abgleich (ORIVE Verzeichnis)',
        status: 'pass',
        detail: 'Keine identische oder direkt ähnliche Bezeichnung im europäischen ORIVE-Verzeichnis gefunden.',
      });
    }

    // 4. Live Domain Check (.de & .com via DNS NS/A lookup — zero API key required)
    const domainSlug = slugifyForDomain(name);
    let domains: Array<{ domain: string; status: 'likely_free' | 'taken' | 'unknown' }> = [];
    if (domainSlug.length >= 2) {
      const [deStatus, comStatus] = await Promise.all([
        checkDomainLive(`${domainSlug}.de`),
        checkDomainLive(`${domainSlug}.com`),
      ]);
      domains = [
        { domain: `${domainSlug}.de`, status: deStatus },
        { domain: `${domainSlug}.com`, status: comStatus },
      ];
      const bothTaken = deStatus === 'taken' && comStatus === 'taken';
      checks.push({
        id: 'domain_check',
        title: 'Domain-Verfügbarkeit (.de / .com Live-DNS)',
        status: bothTaken ? 'warn' : 'pass',
        detail: bothTaken
          ? `Sowohl ${domainSlug}.de als auch ${domainSlug}.com sind bereits registriert. Prüfe, wer diese Domains betreibt (Verwechslungsgefahr).`
          : `${domains
              .map((d) => `${d.domain}: ${d.status === 'taken' ? 'vergeben' : d.status === 'likely_free' ? 'voraussichtlich frei' : 'unbekannt'}`)
              .join(' · ')}`,
      });
    }

    // Overall verdict
    const hasFail = checks.some((c) => c.status === 'fail');
    const hasWarn = checks.some((c) => c.status === 'warn');
    const overallStatus: 'available' | 'caution' | 'blocked' = hasFail
      ? 'blocked'
      : hasWarn
        ? 'caution'
        : 'available';

    const encoded = encodeURIComponent(name);
    const officialLinks = [
      {
        label: 'DPMAregister (Deutsche Marken)',
        url: `https://register.dpma.de/DPMAregister/marke/basis?AKZ=&WM=${encoded}`,
      },
      {
        label: 'EUIPO eSearch (EU-Marken)',
        url: `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/${encoded}`,
      },
      {
        label: 'Handelsregister.de (Registerportal)',
        url: 'https://www.handelsregister.de/rp_web/normalesuche/welcome.xhtml',
      },
    ];

    return NextResponse.json({
      name,
      country,
      status: overallStatus,
      checks,
      domains,
      directoryMatches,
      recommendedLegalDisplay: `Vorname Nachname – ${name}`,
      officialLinks,
      disclaimer:
        'Automatisierte Vorprüfung (Namensrecht, ORIVE-Verzeichnis, Live-DNS). Keine Garantie auf Markenfreiheit — bitte zusätzlich DPMA/EUIPO gegenprüfen.',
    });
  } catch (err: any) {
    console.error('[Formation NameCheck Error]:', err);
    return NextResponse.json({ error: 'Namensprüfung konnte nicht ausgeführt werden.' }, { status: 500 });
  }
}
