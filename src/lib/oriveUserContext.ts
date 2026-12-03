import { createHash, createHmac } from "crypto";
import { allDirectoryProfiles, type DirectoryProfile } from "@/lib/directorySample";

export const ORIVE_CONTEXT_SCHEMA = "orive_user_context_v1";
const CURRENT_NEED_HALF_LIFE_DAYS = 5;
const FUTURE_VALUE_HALF_LIFE_DAYS = 120;

function foldText(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

export const ORIVE_VALUE_BLOCKS: ReadonlyArray<{ key: string; labelDe: string; labelEn: string; rx: RegExp }> = [
  { key: "breathwork", labelDe: "Breathwork", labelEn: "Breathwork", rx: /\b(breathwork|atem|atmen|holotrop|pranayama|wim\s*hof|bewusstes\s*atmen)/ },
  { key: "somatic_bodywork", labelDe: "Bodywork & Somatic", labelEn: "Bodywork & Somatic", rx: /\b(somatic|somatisch|bodywork|koerperarbeit|massage|rolfing|cranio|shiatsu|faszien|beruehrung|tantra)/ },
  { key: "coaching_growth", labelDe: "Coaching", labelEn: "Coaching", rx: /\b(coaching|coach|mentoring|persoenlichkeitsentwicklung|life\s*coach|business\s*coach|klarheit|berufung|fuehrung)/ },
  { key: "meditation_mindfulness", labelDe: "Meditation & Achtsamkeit", labelEn: "Meditation & Mindfulness", rx: /\b(meditation|meditier|achtsamkeit|mindfulness|mbsr|stille|vipassana|zen\b|ruhe|entschleunig|stressabbau)/ },
  { key: "yoga_movement", labelDe: "Yoga & Bewegung", labelEn: "Yoga & Movement", rx: /\b(yoga|vinyasa|yin\b|hatha|kundalini|pilates|ecstatic\s*dance|tanz|bewegung|qigong|tai\s*chi)/ },
  { key: "sound_healing", labelDe: "Sound Healing", labelEn: "Sound Healing", rx: /\b(sound\s*heal|klang|klangschale|gong|klangbad|sound\s*bath|frequenz|musiktherapie)/ },
  { key: "ice_heat_contrast", labelDe: "Eisbaden & Sauna", labelEn: "Ice Bath & Sauna", rx: /\b(eisbad|ice\s*bath|kaeltetherapie|sauna|aufguss|waerme|contrast)/ },
  { key: "spiritual_ceremony", labelDe: "Spiritualität & Zeremonie", labelEn: "Spiritual & Ceremony", rx: /\b(spiritual|spirituell|zeremonie|ceremony|kakao|cacao|schaman|shaman|energiearbeit|reiki|heilung|kambo)/ },
  { key: "trauma_sensitive", labelDe: "Trauma-sensibel", labelEn: "Trauma-sensitive", rx: /\b(trauma|nervensystem|nervous\s*system|regulation|polyvagal|sicherheit|heilraum|therapeut)/ },
  { key: "nature_retreat", labelDe: "Retreat & Natur", labelEn: "Retreat & Nature", rx: /\b(retreat|auszeit|natur|wald|waldbaden|berge|meer|wochenendretreat|gruppenretreat)/ },
];

export const ORIVE_NEED_BLOCKS: ReadonlyArray<{ key: string; labelDe: string; labelEn: string; rx: RegExp }> = [
  { key: "timing_urgent", labelDe: "Zeitnah / diese Woche", labelEn: "Soon / this week", rx: /\b(heute|morgen|diese\s*woche|sofort|kurzfristig|bald|schnell|asap|this\s*week|urgent)/ },
  { key: "timing_weekend", labelDe: "Wochenende", labelEn: "Weekend", rx: /\b(wochenende|samstag|sonntag|freitag|weekend|saturday|sunday)/ },
  { key: "timing_retreat", labelDe: "Mehrtägig / Retreat", labelEn: "Multi-day / Retreat", rx: /\b(retreat|mehrtaegig|woche\b|tage\b|auszeit|urlaub)/ },
  { key: "format_1on1", labelDe: "1:1 Einzelsession", labelEn: "1:1 Private session", rx: /\b(1:1|1\s*zu\s*1|einzel|privat|private|individuell|fuer\s*mich\s*allein|solo\b)/ },
  { key: "format_group", labelDe: "Gruppe / Workshop", labelEn: "Group / Workshop", rx: /\b(gruppe|group|workshop|circle|kreis|kurs|klasse|event|veranstaltung)/ },
  { key: "format_online", labelDe: "Online / Remote", labelEn: "Online / Remote", rx: /\b(online|zoom|remote|virtuell|video|ortsunabhaengig)/ },
  { key: "format_in_person", labelDe: "Vor Ort", labelEn: "In person", rx: /\b(vor\s*ort|praesenz|persoenlich|studio|praxis|in\s*person|local)/ },
  { key: "setting_couple", labelDe: "Zu zweit / Paar", labelEn: "Couple / 2 people", rx: /\b(paar|zu\s*zweit|partner|partnerin|couple|beziehung|fuer\s*zwei)/ },
  { key: "setting_team", labelDe: "Team / Firma", labelEn: "Team / Corporate", rx: /\b(team|firma|unternehmen|company|corporate|offsite|mitarbeiter|b2b)/ },
  { key: "budget_accessible", labelDe: "Einstieg / Schnuppern", labelEn: "Intro / Accessible", rx: /\b(schnupper|erstgespraech|kennenlern|einstieg|guenstig|kostenlos|intro|trial)/ },
];

export const ORIVE_REGION_BLOCKS: ReadonlyArray<{ key: string; rx: RegExp }> = [
  { key: "berlin", rx: /\bberlin\b/ },
  { key: "muenchen", rx: /\b(muenchen|munich)\b/ },
  { key: "hamburg", rx: /\bhamburg\b/ },
  { key: "koeln", rx: /\b(koeln|cologne)\b/ },
  { key: "frankfurt", rx: /\bfrankfurt\b/ },
  { key: "stuttgart", rx: /\bstuttgart\b/ },
  { key: "leipzig", rx: /\bleipzig\b/ },
  { key: "dresden", rx: /\bdresden\b/ },
  { key: "wien", rx: /\b(wien|vienna)\b/ },
  { key: "zuerich", rx: /\b(zuerich|zurich)\b/ },
  { key: "basel", rx: /\bbasel\b/ },
  { key: "bern", rx: /\bbern\b/ },
  { key: "amsterdam", rx: /\bamsterdam\b/ },
  { key: "paris", rx: /\bparis\b/ },
  { key: "london", rx: /\blondon\b/ },
  { key: "mallorca", rx: /\bmallorca\b/ },
  { key: "ibiza", rx: /\bibiza\b/ },
  { key: "portugal", rx: /\b(portugal|lissabon|lisbon|algarve)\b/ },
  { key: "bali", rx: /\bbali\b/ },
  { key: "online", rx: /\b(online|remote|zoom)\b/ },
];

const FUTURE_INTENT_RX = /\b(immer|oft|gerne|gern|regelmaessig|langfristig|zukunft|zukuenftig|wieder|ongoing|regular|long[- ]?term)/;

function contextSecret(): string {
  return process.env.ORIVE_SIGNING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CRON_SECRET || "orive-context-dev";
}

export function hashOriveUserId(identifier: string, secret = contextSecret()): string {
  const clean = String(identifier || "").trim().toLowerCase();
  const digest = createHmac("sha256", secret).update(`orive:user:${clean}`).digest("hex").slice(0, 32);
  return `usr_${digest}`;
}

export function hashOriveBlock(namespace: string, key: string, secret = contextSecret()): string {
  const digest = createHmac("sha256", secret).update(`orive:${namespace}:${key}`).digest("hex").slice(0, 16);
  return `${namespace}_${digest}`;
}

export interface ExtractedSignals {
  values: string[];
  currentNeeds: string[];
  futureNeeds: string[];
  regions: string[];
  labelsDe: string[];
  labelsEn: string[];
}

export function extractOriveSignals(text: string): ExtractedSignals {
  const input = foldText(text).trim();
  if (!input) return { values: [], currentNeeds: [], futureNeeds: [], regions: [], labelsDe: [], labelsEn: [] };

  const values: string[] = [];
  const currentNeeds: string[] = [];
  const futureNeeds: string[] = [];
  const regions: string[] = [];
  const labelsDe: string[] = [];
  const labelsEn: string[] = [];

  const hasFutureIntent = FUTURE_INTENT_RX.test(input);

  for (const b of ORIVE_VALUE_BLOCKS) {
    if (b.rx.test(input)) {
      values.push(b.key);
      labelsDe.push(b.labelDe);
      labelsEn.push(b.labelEn);
      if (hasFutureIntent) futureNeeds.push(b.key);
    }
  }
  for (const b of ORIVE_NEED_BLOCKS) {
    if (b.rx.test(input)) {
      currentNeeds.push(b.key);
      labelsDe.push(b.labelDe);
      labelsEn.push(b.labelEn);
    }
  }
  for (const b of ORIVE_REGION_BLOCKS) {
    if (b.rx.test(input)) regions.push(b.key);
  }

  return {
    values: [...new Set(values)],
    currentNeeds: [...new Set(currentNeeds)],
    futureNeeds: [...new Set(futureNeeds)],
    regions: [...new Set(regions)],
    labelsDe: [...new Set(labelsDe)],
    labelsEn: [...new Set(labelsEn)],
  };
}

export function buildSeekerContextCard(input: {
  message: string;
  offerTitle: string;
  preferredDate: string | null;
  city?: string | null;
  categories?: string[];
  lang?: string;
}): { summary: string; tags: string[]; signals: ExtractedSignals } {
  const combined = [input.offerTitle, input.message, input.city || "", ...(input.categories || [])].join(" ");
  const signals = extractOriveSignals(combined);
  const isDe = (input.lang || "de").toLowerCase().startsWith("de");
  const tags = (isDe ? signals.labelsDe : signals.labelsEn).slice(0, 6);

  const parts: string[] = [];
  if (tags.length > 0) parts.push(tags.join(" · "));
  if (input.preferredDate) parts.push(isDe ? `Wunschtermin: ${input.preferredDate}` : `Preferred date: ${input.preferredDate}`);
  if (input.city) parts.push(isDe ? `Ort: ${input.city}` : `Location: ${input.city}`);

  const summary = parts.length > 0
    ? parts.join(" | ")
    : (isDe ? `Direktanfrage zu „${input.offerTitle}“` : `Direct enquiry for "${input.offerTitle}"`);

  return { summary, tags, signals };
}

type WeightedEntry = { w: number; c: number; at: string };

function mergeWeightedMap(
  prev: Record<string, WeightedEntry> | undefined,
  keys: string[],
  namespace: string,
  halfLifeDays: number,
  nowMs: number,
  secret: string
): Record<string, WeightedEntry> {
  const out: Record<string, WeightedEntry> = {};
  const nowIso = new Date(nowMs).toISOString();

  for (const [h, entry] of Object.entries(prev || {})) {
    const ageDays = Math.max(0, (nowMs - Date.parse(entry.at || nowIso)) / 86_400_000);
    const decayed = Number(entry.w || 0) * Math.pow(0.5, ageDays / halfLifeDays);
    if (decayed >= 0.05) out[h] = { w: Number(decayed.toFixed(4)), c: entry.c || 1, at: entry.at };
  }

  for (const key of keys) {
    const h = hashOriveBlock(namespace, key, secret);
    const existing = out[h];
    out[h] = {
      w: Number(Math.min(10, (existing?.w || 0) + 1).toFixed(4)),
      c: (existing?.c || 0) + 1,
      at: nowIso,
    };
  }
  return out;
}

export async function recordOriveUserContext(input: {
  identifier: string;
  channel: "web" | "email" | "telegram" | "whatsapp";
  text: string;
  now?: Date;
}): Promise<{ ok: boolean; userHash?: string; signalCount?: number }> {
  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!baseUrl || !serviceKey || !input.identifier) return { ok: false };

  const signals = extractOriveSignals(input.text);
  const totalNew = signals.values.length + signals.currentNeeds.length + signals.futureNeeds.length + signals.regions.length;
  if (totalNew === 0) return { ok: true, signalCount: 0 };

  const secret = contextSecret();
  const userHash = hashOriveUserId(input.identifier, secret);
  const nowMs = (input.now || new Date()).getTime();
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  try {
    const getRes = await fetch(`${baseUrl}/rest/v1/user_contexts?user_hash=eq.${encodeURIComponent(userHash)}&limit=1`, {
      cache: "no-store",
      headers,
    });
    const rows = getRes.ok ? ((await getRes.json()) as any[]) : [];
    const prev = rows[0] || null;
    if (prev?.erased) return { ok: true, userHash, signalCount: 0 };

    const value_hashes = mergeWeightedMap(prev?.value_hashes, signals.values, "val", FUTURE_VALUE_HALF_LIFE_DAYS, nowMs, secret);
    const current_need_hashes = mergeWeightedMap(prev?.current_need_hashes, signals.currentNeeds, "cur", CURRENT_NEED_HALF_LIFE_DAYS, nowMs, secret);
    const future_need_hashes = mergeWeightedMap(prev?.future_need_hashes, signals.futureNeeds, "fut", FUTURE_VALUE_HALF_LIFE_DAYS, nowMs, secret);
    const region_hashes = mergeWeightedMap(prev?.region_hashes, signals.regions, "reg", FUTURE_VALUE_HALF_LIFE_DAYS, nowMs, secret);

    const canonical = JSON.stringify({
      v: ORIVE_CONTEXT_SCHEMA,
      u: userHash,
      val: Object.entries(value_hashes).sort(([a], [b]) => a.localeCompare(b)),
      cur: Object.entries(current_need_hashes).sort(([a], [b]) => a.localeCompare(b)),
      fut: Object.entries(future_need_hashes).sort(([a], [b]) => a.localeCompare(b)),
      reg: Object.entries(region_hashes).sort(([a], [b]) => a.localeCompare(b)),
    });
    const context_hash = createHash("sha256").update(canonical, "utf8").digest("hex");
    const signal_count = Number(prev?.signal_count || 0) + totalNew;

    await fetch(`${baseUrl}/rest/v1/user_contexts`, {
      method: "POST",
      cache: "no-store",
      headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        user_hash: userHash,
        channel: input.channel,
        context_hash,
        value_hashes,
        current_need_hashes,
        future_need_hashes,
        region_hashes,
        signal_count,
        erased: false,
        updated_at: new Date(nowMs).toISOString(),
      }),
    });
    return { ok: true, userHash, signalCount: signal_count };
  } catch (err) {
    console.warn("[oriveUserContext] persist failed:", String((err as Error)?.message || err));
    return { ok: false };
  }
}

export interface AlternativeFacilitator {
  slug: string;
  name: string;
  city: string | null;
  country: string | null;
  primary: string | null;
  url: string;
  score: number;
}

export async function findAlternativeFacilitators(input: {
  excludeSlug: string;
  categories?: string[];
  city?: string | null;
  countryCode?: string | null;
  message?: string;
  baseUrl?: string;
  limit?: number;
}): Promise<AlternativeFacilitator[]> {
  const base = (input.baseUrl || "https://orive.co").replace(/\/$/, "");
  const limit = input.limit ?? 3;
  const profiles = await allDirectoryProfiles().catch(() => [] as DirectoryProfile[]);
  if (!profiles.length) return [];

  const targetCats = new Set((input.categories || []).map((c) => foldText(c)));
  const targetCity = foldText(input.city || "");
  const targetCountry = String(input.countryCode || "").toUpperCase();
  const msgSignals = extractOriveSignals(input.message || "");
  const msgValues = new Set(msgSignals.values);

  const scored: AlternativeFacilitator[] = [];
  for (const p of profiles) {
    if (!p || p.slug === input.excludeSlug) continue;
    let score = 0;

    const pCats = [p.primary, ...(p.categories || [])].filter(Boolean).map((c) => foldText(String(c)));
    for (const c of pCats) {
      if (targetCats.has(c)) score += 30;
    }

    if (msgValues.size > 0) {
      const pText = [p.name, p.description, ...(p.categories || []), ...(p.offers || []).map((o) => o.title)].join(" ");
      const pSignals = extractOriveSignals(pText);
      for (const v of pSignals.values) {
        if (msgValues.has(v)) score += 18;
      }
    }

    if (targetCity && p.city && foldText(p.city) === targetCity) score += 28;
    else if (targetCountry && p.countryCode && p.countryCode.toUpperCase() === targetCountry) score += 10;

    if ((p.offers || []).length > 0) score += 6;

    if (score > 0) {
      scored.push({
        slug: p.slug,
        name: p.name,
        city: p.city || null,
        country: p.country || null,
        primary: p.primary || p.categories?.[0] || null,
        url: `${base}/${p.slug}`,
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
