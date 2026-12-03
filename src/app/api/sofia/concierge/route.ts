import { NextResponse } from 'next/server';
import { answerConcierge } from '@/lib/sofiaConcierge';
import {
  normalizeVisitorKey,
  evaluateChatCreditAccess,
  consumeChatCredits,
  type ChatCreditBalance,
} from '@/lib/chatCredits';
import {
  attachLowBalanceNudge,
  creditExhaustedMessage,
} from '@/lib/chatCreditEngine';
import {
  getPlaceWeather,
  tikkoRerankAndReply,
  type ChatHistoryItem,
  type LastShownItem,
} from '@/lib/geminiConcierge';
import { searchDirectory, type DirectorySearchResult, type SearchCard } from '@/lib/directorySearch';
import { lookupPlace } from '@/lib/directorySearchGeo';
import {
  expandSemanticCategories,
  learnFromTikko,
  semanticRerankCards,
} from '@/lib/oriveSemantic';

export const dynamic = 'force-dynamic';

const hits = new Map<string, { count: number; reset: number }>();

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const row = hits.get(ip);
  if (!row || row.reset < now) {
    hits.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  row.count += 1;
  return row.count <= 20;
}

async function sofiaUpstream(message: string, language: 'de' | 'en') {
  const base = process.env.SOFIA_SERVER_URL?.replace(/\/$/, '');
  if (!base) return null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.SOFIA_API_KEY) headers['x-api-key'] = process.env.SOFIA_API_KEY;
  const res = await fetch(`${base}/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, language: language.toUpperCase(), voiceId: 'sofia' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  const text = data?.reply || data?.message || data?.content;
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}

function serializeBalance(balance: ChatCreditBalance) {
  return {
    remaining: Number.isFinite(balance.remaining) ? balance.remaining : null,
    freeRemaining: balance.freeRemaining,
    prepaid: balance.prepaid,
    lifetime: balance.lifetime,
    graceUsed: balance.graceUsed,
  };
}

function sanitizeHistory(raw: unknown): ChatHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatHistoryItem[] = [];
  for (const item of raw.slice(-6)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as Record<string, unknown>).role === 'user' ? 'user' : 'assistant';
    const text = String((item as Record<string, unknown>).text || '').trim().slice(0, 300);
    if (text) out.push({ role, text });
  }
  return out;
}

function sanitizeLastShown(raw: unknown): LastShownItem[] {
  if (!Array.isArray(raw)) return [];
  const out: LastShownItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 8); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const name = String(r.name || '').trim().slice(0, 90);
    const id = String(r.id || '').trim().slice(0, 120);
    if (!name || !id) continue;
    out.push({
      nr: i + 1,
      id,
      name,
      city: r.city ? String(r.city).slice(0, 40) : null,
      country: r.country ? String(r.country).slice(0, 40) : null,
      category: r.category ? String(r.category).slice(0, 40) : null,
      offerTitle: r.offerTitle ? String(r.offerTitle).slice(0, 90) : null,
      price: r.price ? String(r.price).slice(0, 30) : null,
      offerCount: typeof r.offerCount === 'number' ? r.offerCount : undefined,
      distanceKm: typeof r.distanceKm === 'number' ? r.distanceKm : null,
    });
  }
  return out;
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const message = String(body.message || '').slice(0, 4000);
  const languageHint = body.language === 'de' || body.language === 'en' ? body.language : undefined;
  const history = sanitizeHistory(body.history);
  const lastShown = sanitizeLastShown(body.lastShown);
  const visitorKey = normalizeVisitorKey(
    body.visitorKey || req.headers.get('x-orive-client-token')
  );

  if (!visitorKey) {
    return NextResponse.json({ error: 'Missing visitor key' }, { status: 400 });
  }

  const { balance: before, priced, decision } = evaluateChatCreditAccess(visitorKey, message);
  const lang: 'de' | 'en' = languageHint || (/[äöüß]|(\b(ich|und|oder|suche|bitte)\b)/i.test(message) ? 'de' : 'en');

  let [local, dir] = await Promise.all([
    answerConcierge(message, languageHint),
    searchDirectory(message, { languageHint }).catch((e): DirectorySearchResult | null => {
      console.error('[directory-search]', String(e?.message || e));
      return null;
    }),
  ]);

  // Semantic zero-hit rescue: if user described a feeling/need (e.g. "Ich schlafe schlecht in Hamburg")
  // without naming a practice and direct search returned no cards, retry with semantic category expansion.
  if (!local.crisis && (!dir || (!dir.cards.length && !dir.alternatives.length))) {
    const semCats = expandSemanticCategories(message);
    if (semCats.length > 0) {
      const augmented = `${message} ${semCats[0]}`;
      const rescued = await searchDirectory(augmented, { languageHint }).catch(() => null);
      if (rescued && (rescued.cards.length > 0 || rescued.alternatives.length > 0)) {
        dir = rescued;
      }
    }
  }

  let directoryHit = Boolean(!local.crisis && dir && (dir.cards.length > 0 || dir.alternatives.length > 0));
  // Discovery searches (facilitator directory, offers, or follow-ups on shown cards) are always FREE (0 credits).
  const isFreeDiscovery = Boolean(directoryHit || local.offerings.length > 0 || lastShown.length > 0);

  if (!isFreeDiscovery && !decision.canProceed) {
    return NextResponse.json(
      {
        error: 'credits_exhausted',
        needsCredits: true,
        creditCost: priced.creditCost,
        habitType: priced.habitType,
        balance: serializeBalance(before),
        reply: creditExhaustedMessage(lang, priced.habitType),
      },
      { status: 402 }
    );
  }
  // Semantic + self-learned pre-ranking (0€,<2ms): gives Tikko the best top-12 AND serves as instant fallback
  let finalCards: SearchCard[] = dir?.cards
    ? semanticRerankCards(message, dir.cards, local.language)
    : [];
  let mode: 'answer' | 'cards' = 'cards';
  let tikkoEngine: string | null = directoryHit ? 'semantic' : null;

  if (!local.crisis) {
    // Resolve weather for the most relevant city (search result, last shown, or fallback)
    const cityHint = finalCards[0]?.city || lastShown[0]?.city || '';
    const placeHit = cityHint ? lookupPlace(cityHint, { allowFuzzy: true }) : null;
    const weather = placeHit?.place
      ? await getPlaceWeather(placeHit.place.name, placeHit.place.lat, placeHit.place.lng, local.language)
      : null;

    try {
      const tikko = await tikkoRerankAndReply({
        message,
        language: local.language,
        history,
        lastShown,
        directoryCards: directoryHit ? finalCards : [],
        offerings: directoryHit ? [] : local.offerings,
        weather,
      });

      if (tikko) {
        tikkoEngine = 'tikko+gemini';
        mode = tikko.mode;
        local.reply = tikko.intro;

        if (tikko.mode === 'answer') {
          // Follow-up answer about previously shown cards or general wellbeing guidance: keep chat clean
          directoryHit = false;
          local.offerings = [];
        } else if (directoryHit && tikko.picks.length > 0) {
          // Distill Gemini's ranking into anonymous local weights (non-blocking, zero PII)
          learnFromTikko(message, finalCards, tikko.picks);
          // Reorder real directory cards by Tikko's ranking + attach personalized reasons
          const bySlug = new Map(finalCards.map((c) => [c.slug, c]));
          const picked: SearchCard[] = [];
          const used = new Set<string>();
          for (const p of tikko.picks) {
            const card = bySlug.get(p.id);
            if (!card) continue;
            used.add(card.slug);
            picked.push({ ...card, reason: p.reason || card.reason });
          }
          for (const c of finalCards) {
            if (!used.has(c.slug)) picked.push(c);
          }
          finalCards = picked;
        }
      } else if (directoryHit && dir) {
        local.reply = dir.text;
      } else {
        const upstream = await sofiaUpstream(message, local.language);
        if (upstream) {
          local.reply = `${upstream}\n\n${local.offerings.length ? local.reply : ''}`.trim();
        }
      }
    } catch {
      if (directoryHit && dir) local.reply = dir.text;
    }
  }

  const effectiveCost = isFreeDiscovery || decision.isGrace ? 0 : priced.creditCost;
  const consumed = consumeChatCredits(visitorKey, effectiveCost, {
    isGrace: !isFreeDiscovery && decision.isGrace,
  });
  if (!consumed.ok && !isFreeDiscovery) {
    return NextResponse.json(
      {
        error: 'credits_exhausted',
        needsCredits: true,
        balance: serializeBalance(consumed.balance),
        reply: creditExhaustedMessage(local.language, priced.habitType),
      },
      { status: 402 }
    );
  }

  const usedGrace = consumed.ok ? consumed.usedGrace : false;
  const remaining = Number.isFinite(consumed.balance.remaining)
    ? consumed.balance.remaining
    : 999999;
  if (!isFreeDiscovery) {
    local.reply = attachLowBalanceNudge(
      local.reply,
      remaining,
      consumed.balance.lifetime,
      usedGrace,
      local.language,
    );
  }

  const whatsapp = process.env.NEXT_PUBLIC_SOFIA_WHATSAPP?.replace(/\D/g, '') || '';
  return NextResponse.json({
    ...local,
    mode,
    assistantName: 'Tikko',
    creditCost: effectiveCost,
    habitType: priced.habitType,
    usedGrace,
    balance: serializeBalance(consumed.balance),
    whatsapp: whatsapp
      ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message || 'Breathwork Berlin')}`
      : null,
    ...(directoryHit && dir
      ? {
          provider: tikkoEngine ? `directory+${tikkoEngine}` : dir.provider ? `directory+${dir.provider}` : 'directory',
          directory: {
            cards: finalCards,
            total: dir.total,
            alternatives: dir.alternatives.map((a) => ({ label: a.label, cards: a.cards })),
            widened: dir.widened,
          },
        }
      : tikkoEngine
        ? { provider: tikkoEngine }
        : {}),
  });
}
