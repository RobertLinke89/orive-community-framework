import fs from 'fs';
import path from 'path';
import type { SearchCard } from '@/lib/directorySearch';

export type SemanticCluster = {
  id: string;
  queryTriggers: string[];
  boostCats: string[];
  boostTerms: string[];
  avoidTerms: string[];
  reasonDe: string;
  reasonEn: string;
};

export const ORIVE_SEMANTIC_CLUSTERS: SemanticCluster[] = [
  {
    id: 'sleep_calm',
    queryTriggers: [
      'schlaf', 'schlafen', 'einschlafen', 'schlaflos', 'nacht', 'abend', 'muede', 'erschoepft',
      'sleep', 'insomnia', 'night', 'evening', 'rest', 'exhausted', 'tired',
    ],
    boostCats: ['Sound Healing', 'Meditation', 'Mindfulness', 'Yoga'],
    boostTerms: ['nidra', 'yin', 'klang', 'sound', 'meditation', 'ruhe', 'stille', 'entspannung', 'restorative', 'relax'],
    avoidTerms: ['kambo', 'eisbad', 'ice bath', 'cold plunge', 'extrem', 'power', 'hiit'],
    reasonDe: 'Sanfte Tiefenentspannung für besseren Schlaf',
    reasonEn: 'Gentle deep relaxation for better sleep',
  },
  {
    id: 'stress_reset',
    queryTriggers: [
      'stress', 'ueberfordert', 'burnout', 'nervensystem', 'unruhe', 'kopf', 'abschalten', 'druck', 'angst', 'hektik',
      'overwhelmed', 'anxious', 'anxiety', 'nervous system', 'calm', 'decompress', 'unwind',
    ],
    boostCats: ['Breathwork', 'Mindfulness', 'Sound Healing', 'Meditation'],
    boostTerms: ['breathwork', 'atem', 'nervensystem', 'polyvagal', 'achtsamkeit', 'mindfulness', 'mbsr', 'klang', 'stille', 'stress'],
    avoidTerms: ['kambo'],
    reasonDe: 'Hilft dem Nervensystem spürbar runterzufahren',
    reasonEn: 'Helps your nervous system noticeably unwind',
  },
  {
    id: 'gentle_beginner',
    queryTriggers: [
      'sanft', 'anfaenger', 'einstieg', 'einsteiger', 'leicht', 'bodenstaendig', 'ohne esoterik', 'ruhig',
      'gentle', 'beginner', 'first time', 'soft', 'grounded', 'accessible', 'calm',
    ],
    boostCats: ['Yoga', 'Mindfulness', 'Meditation', 'Breathwork'],
    boostTerms: ['anfaenger', 'beginner', 'sanft', 'yin', 'hatha', 'achtsamkeit', 'mindfulness', 'einstieg', 'basic'],
    avoidTerms: ['kambo', 'shamanic', 'schaman', 'ayahuasca', 'extrem', 'advanced'],
    reasonDe: 'Angenehmer, bodenständiger Einstieg ohne Vorwissen',
    reasonEn: 'Welcoming, grounded entry with no prior experience',
  },
  {
    id: 'energy_cold',
    queryTriggers: [
      'energie', 'wach', 'kaelte', 'eisbad', 'eisbaden', 'resilienz', 'immun', 'wim hof', 'sauna', 'schwitzen',
      'energy', 'cold', 'ice bath', 'plunge', 'resilience', 'wim hof', 'sauna', 'heat', 'vitality',
    ],
    boostCats: ['Ice Bathing', 'Sauna & Heat', 'Breathwork'],
    boostTerms: ['eisbad', 'ice', 'cold', 'kalt', 'wim hof', 'sauna', 'aufguss', 'breathwork', 'atem', 'resilienz'],
    avoidTerms: [],
    reasonDe: 'Aktiviert Energie, Fokus und innere Widerstandskraft',
    reasonEn: 'Boosts energy, focus, and inner resilience',
  },
  {
    id: 'body_tension',
    queryTriggers: [
      'ruecken', 'nacken', 'verspannt', 'verspannung', 'schmerz', 'koerper', 'faszien', 'massage', 'somatik', 'bewegung',
      'back', 'neck', 'tension', 'pain', 'body', 'fascia', 'massage', 'somatic', 'mobility', 'stretch',
    ],
    boostCats: ['BodyWork', 'Yoga'],
    boostTerms: ['bodywork', 'koerperarbeit', 'somatic', 'somatik', 'massage', 'faszien', 'shiatsu', 'cranio', 'yoga', 'tre'],
    avoidTerms: ['kambo'],
    reasonDe: 'Löst körperliche Spannungen gezielt und achtsam',
    reasonEn: 'Releases physical tension mindfully and effectively',
  },
  {
    id: 'clarity_coaching',
    queryTriggers: [
      'klarheit', 'entscheidung', 'job', 'beruf', 'orientierung', 'sinn', 'coaching', 'fuehrung', 'veraenderung',
      'clarity', 'decision', 'career', 'purpose', 'coaching', 'leadership', 'change', 'direction',
    ],
    boostCats: ['Life Coaching', 'Personal Coaching', 'Mindfulness'],
    boostTerms: ['coaching', 'mentoring', 'klarheit', 'leadership', 'mindset', 'begleitung', 'persoenlich'],
    avoidTerms: [],
    reasonDe: 'Schafft Klarheit und neue Perspektiven im Alltag',
    reasonEn: 'Creates clarity and fresh perspective for daily life',
  },
  {
    id: 'nature_retreat',
    queryTriggers: [
      'natur', 'wald', 'auszeit', 'retreat', 'wochenende', 'urlaub', 'raus', 'meer', 'berge', 'see',
      'nature', 'forest', 'retreat', 'weekend', 'getaway', 'outdoor', 'mountains', 'sea', 'lake',
    ],
    boostCats: ['Mindfulness', 'Yoga', 'Breathwork', 'Spiritual Growth'],
    boostTerms: ['retreat', 'auszeit', 'wald', 'forest', 'natur', 'nature', 'wochenende', 'weekend', 'outdoor'],
    avoidTerms: [],
    reasonDe: 'Raus aus dem Alltag – Auftanken in echter Auszeit',
    reasonEn: 'Step away from routine and recharge deeply',
  },
  {
    id: 'ceremony_deep',
    queryTriggers: [
      'zeremonie', 'kakao', 'cacao', 'ritual', 'kreis', 'gemeinschaft', 'spiritual', 'spirituell', 'klangreise',
      'ceremony', 'cacao', 'ritual', 'circle', 'community', 'spiritual', 'sound journey',
    ],
    boostCats: ['Spiritual Growth', 'Sound Healing', 'Kambo'],
    boostTerms: ['cacao', 'kakao', 'zeremonie', 'ceremony', 'circle', 'kreis', 'ritual', 'klang', 'gong', 'shamanic'],
    avoidTerms: [],
    reasonDe: 'Besondere Atmosphäre und tiefgehende Ritual-Erfahrung',
    reasonEn: 'Unique atmosphere and deeply grounded ritual space',
  },
];

const STOPWORDS = new Set([
  'und', 'oder', 'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer',
  'mit', 'fuer', 'für', 'von', 'vom', 'zum', 'zur', 'bei', 'aus', 'auf', 'in', 'im', 'an', 'am',
  'nach', 'vor', 'bis', 'durch', 'ohne', 'um', 'als', 'wie', 'auch', 'noch', 'nur', 'mehr', 'sehr',
  'ich', 'wir', 'mir', 'uns', 'du', 'ihr', 'bitte', 'suche', 'suchen', 'brauche', 'moechte', 'möchte',
  'etwas', 'was', 'gibt', 'heute', 'morgen', 'wochenende', 'hier', 'gute', 'guter', 'gutes', 'the',
  'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have', 'want', 'need', 'looking', 'find',
]);

type AlgoWeights = {
  learned_queries: number;
  token_cat: Record<string, Record<string, number>>;
  token_slug: Record<string, Record<string, number>>;
  slug_reasons: Record<string, string>;
};

const WEIGHTS_PATH = path.join(process.cwd(), '.directory-data', 'tikko-semantic-weights.json');
let weightsCache: AlgoWeights | null = null;

function normStr(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
}

function loadWeights(): AlgoWeights {
  if (weightsCache) return weightsCache;
  try {
    const raw = fs.readFileSync(WEIGHTS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      weightsCache = {
        learned_queries: Number(parsed.learned_queries || 0),
        token_cat: parsed.token_cat && typeof parsed.token_cat === 'object' ? parsed.token_cat : {},
        token_slug: parsed.token_slug && typeof parsed.token_slug === 'object' ? parsed.token_slug : {},
        slug_reasons: parsed.slug_reasons && typeof parsed.slug_reasons === 'object' ? parsed.slug_reasons : {},
      };
      return weightsCache;
    }
  } catch {
    // first run
  }
  weightsCache = { learned_queries: 0, token_cat: {}, token_slug: {}, slug_reasons: {} };
  return weightsCache;
}

function saveWeightsAsync(w: AlgoWeights) {
  try {
    const dir = path.dirname(WEIGHTS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFile(WEIGHTS_PATH, JSON.stringify(w), 'utf8', () => {});
  } catch {
    // non-critical
  }
}

export function extractLearnTokens(query: string): string[] {
  // Zero PII: strip emails, URLs, and long numeric sequences
  const cleaned = normStr(query).replace(/\S+@\S+|https?:\/\/\S+|\d{3,}/g, ' ');
  const matches = cleaned.match(/[a-z]{3,24}/g) || [];
  const out: string[] = [];
  for (const tok of matches) {
    if (!STOPWORDS.has(tok) && !out.includes(tok)) {
      out.push(tok);
      if (out.length >= 8) break;
    }
  }
  return out;
}

export function detectSemanticClusters(query: string): SemanticCluster[] {
  const qNorm = normStr(query);
  return ORIVE_SEMANTIC_CLUSTERS.filter((cl) =>
    cl.queryTriggers.some((trigger) => qNorm.includes(trigger))
  );
}

/** Suggests fallback directory categories when a user describes a feeling/need without naming a practice. */
export function expandSemanticCategories(query: string): string[] {
  const clusters = detectSemanticClusters(query);
  const cats: string[] = [];
  for (const cl of clusters) {
    for (const c of cl.boostCats) {
      if (!cats.includes(c)) cats.push(c);
    }
  }
  return cats.slice(0, 4);
}

/** Distill Tikko's successful Gemini picks into anonymous persistent weights for fast 0€ fallback. */
export function learnFromTikko(
  query: string,
  candidates: SearchCard[],
  picks: Array<{ id: string; reason: string }>
) {
  if (!picks.length || !candidates.length) return;
  const toks = extractLearnTokens(query);
  if (!toks.length) return;

  const bySlug = new Map(candidates.map((c) => [c.slug, c]));
  const w = loadWeights();
  w.learned_queries += 1;

  const pickedSet = new Set(picks.map((p) => p.id));

  for (const p of picks) {
    const card = bySlug.get(p.id);
    if (!card) continue;
    if (p.reason && p.reason.length >= 10) {
      w.slug_reasons[card.slug] = p.reason.slice(0, 75);
    }
    const cat = card.category || '';
    for (const tok of toks) {
      if (cat) {
        w.token_cat[tok] = w.token_cat[tok] || {};
        w.token_cat[tok][cat] = Math.min(20, (w.token_cat[tok][cat] || 0) + 1);
      }
      w.token_slug[tok] = w.token_slug[tok] || {};
      w.token_slug[tok][card.slug] = Math.min(20, (w.token_slug[tok][card.slug] || 0) + 1.5);
    }
  }

  // Slight negative signal for unpicked candidates so ranking sharpens over time
  for (const c of candidates.slice(0, 12)) {
    if (pickedSet.has(c.slug)) continue;
    for (const tok of toks) {
      if (w.token_slug[tok]?.[c.slug]) {
        w.token_slug[tok][c.slug] = Math.max(0, w.token_slug[tok][c.slug] - 0.25);
      }
    }
  }

  // Bound dictionary size so memory stays tiny
  const tokenKeys = Object.keys(w.token_slug);
  if (tokenKeys.length > 600) {
    for (const k of tokenKeys.slice(0, tokenKeys.length - 500)) {
      delete w.token_slug[k];
      delete w.token_cat[k];
    }
  }
  const reasonKeys = Object.keys(w.slug_reasons);
  if (reasonKeys.length > 800) {
    for (const k of reasonKeys.slice(0, reasonKeys.length - 600)) {
      delete w.slug_reasons[k];
    }
  }

  saveWeightsAsync(w);
}

/** Explicit user 👍/👎 feedback loop — directly sharpens local semantic weights (0 PII). */
export function recordTikkoFeedback(input: {
  query: string;
  rating: 'up' | 'down';
  slugs: string[];
  categories: string[];
}) {
  const toks = extractLearnTokens(input.query);
  if (!toks.length) return;
  const w = loadWeights();
  const deltaSlug = input.rating === 'up' ? 2.5 : -1.5;
  const deltaCat = input.rating === 'up' ? 1.5 : -0.8;

  for (const tok of toks) {
    for (const slug of input.slugs.slice(0, 6)) {
      if (!slug) continue;
      w.token_slug[tok] = w.token_slug[tok] || {};
      w.token_slug[tok][slug] = Math.max(0, Math.min(25, (w.token_slug[tok][slug] || 0) + deltaSlug));
    }
    for (const cat of input.categories.slice(0, 6)) {
      if (!cat) continue;
      w.token_cat[tok] = w.token_cat[tok] || {};
      w.token_cat[tok][cat] = Math.max(0, Math.min(25, (w.token_cat[tok][cat] || 0) + deltaCat));
    }
  }
  saveWeightsAsync(w);
}

/** Fast (<2ms, 0€) semantic + self-learned reranker used both as pre-ranker and resilient fallback. */
export function semanticRerankCards(
  query: string,
  cards: SearchCard[],
  language: 'de' | 'en'
): SearchCard[] {
  if (!cards.length) return [];
  const clusters = detectSemanticClusters(query);
  const toks = extractLearnTokens(query);
  const w = loadWeights();

  const scored = cards.map((card, idx) => {
    // Preserve gentle base preference for original retrieval order
    let score = Math.max(0, 10 - idx * 0.4);
    const hay = normStr(
      `${card.name} ${card.category} ${(card.categories || []).join(' ')} ${card.offer?.title || ''}`
    );

    let matchedCluster: SemanticCluster | null = null;
    for (const cl of clusters) {
      let clBoost = 0;
      if (cl.boostCats.some((bc) => normStr(card.category) === normStr(bc) || (card.categories || []).some((cc) => normStr(cc) === normStr(bc)))) {
        clBoost += 6;
      }
      for (const bt of cl.boostTerms) {
        if (hay.includes(bt)) clBoost += 2.2;
      }
      for (const at of cl.avoidTerms) {
        if (hay.includes(at)) clBoost -= 9;
      }
      if (clBoost > 0 && !matchedCluster) matchedCluster = cl;
      score += clBoost;
    }

    // Learned distillation weights from previous Tikko (Gemini) answers
    for (const tok of toks) {
      const catScore = w.token_cat[tok]?.[card.category] || 0;
      const slugScore = w.token_slug[tok]?.[card.slug] || 0;
      score += Math.min(5, catScore * 0.6) + Math.min(8, slugScore * 1.2);
    }

    // Quality & proximity nudges
    if (card.offerCount > 0) score += Math.min(3, card.offerCount * 0.5);
    if (card.offer?.price != null && card.offer.price > 0) score += 1;
    if (card.distanceKm != null && card.distanceKm <= 10) score += 1.5;

    const fallbackReason =
      card.reason ||
      w.slug_reasons[card.slug] ||
      (matchedCluster ? (language === 'de' ? matchedCluster.reasonDe : matchedCluster.reasonEn) : null);

    return { card: fallbackReason ? { ...card, reason: fallbackReason } : card, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.card);
}
