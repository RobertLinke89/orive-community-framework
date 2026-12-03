import type { ConciergeHit } from '@/lib/sofiaConcierge';
import type { SearchCard } from '@/lib/directorySearch';
import { extractGeminiText, fetchGeminiWithFailover, hasGeminiKey } from '@/lib/geminiPool';

export type ChatHistoryItem = {
  role: 'user' | 'assistant';
  text: string;
};

export type LastShownItem = {
  nr: number;
  id: string;
  name: string;
  city?: string | null;
  country?: string | null;
  category?: string | null;
  offerTitle?: string | null;
  price?: string | null;
  offerCount?: number;
  distanceKm?: number | null;
};

export type TikkoRerankResult = {
  mode: 'answer' | 'cards';
  intro: string;
  picks: Array<{ id: string; reason: string }>;
  engine: 'gemini';
};

// ── Live Weather Context (Open-Meteo, 1-hour cache, fail-safe) ──
const WMO_DE: Record<number, string> = {
  0: 'Klar',
  1: 'Überwiegend klar',
  2: 'Leicht bewölkt',
  3: 'Bewölkt',
  45: 'Neblig',
  48: 'Neblig',
  51: 'Leichter Nieselregen',
  53: 'Nieselregen',
  55: 'Starker Nieselregen',
  61: 'Leichter Regen',
  63: 'Regen',
  65: 'Starker Regen',
  71: 'Leichter Schneefall',
  73: 'Schneefall',
  75: 'Starker Schneefall',
  80: 'Regenschauer',
  81: 'Regenschauer',
  82: 'Starke Schauer',
  95: 'Gewitter',
};

const WMO_EN: Record<number, string> = {
  0: 'Clear',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Foggy',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Heavy showers',
  95: 'Thunderstorm',
};

const weatherCache = new Map<string, { ts: number; summary: string }>();

export async function getPlaceWeather(
  placeName: string,
  lat: number,
  lng: number,
  language: 'de' | 'en'
): Promise<string | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${language}`;
  const now = Date.now();
  const cached = weatherCache.get(key);
  if (cached && now - cached.ts < 3_600_000) return cached.summary;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,precipitation&timezone=Europe%2FBerlin`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ORIVE-Tikko/1.0' },
      signal: AbortSignal.timeout(1600),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const cur = data?.current || {};
    const temp = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null;
    const code = Number(cur.weather_code ?? 0);
    const precip = Number(cur.precipitation ?? 0);
    const isWet = code >= 51 || precip >= 0.2;

    const desc = (language === 'de' ? WMO_DE[code] : WMO_EN[code]) || (language === 'de' ? 'Wechselhaft' : 'Changeable');
    const hint =
      language === 'de'
        ? isWet
          ? 'eher Indoor-Sessions bevorzugen'
          : temp != null && temp >= 12
            ? 'gut geeignet für drinnen & draußen'
            : 'kühl – gemütliche Indoor-Orte oder bewusstes Kältetraining attraktiv'
        : isWet
          ? 'prefer indoor sessions'
          : temp != null && temp >= 12
            ? 'great for indoor & outdoor'
            : 'cool – cozy indoor spaces or intentional cold therapy appealing';

    const tempStr = temp != null ? `, ${temp} °C` : '';
    const summary =
      language === 'de'
        ? `Aktuelles Wetter in ${placeName}: ${desc}${tempStr} (${hint}).`
        : `Current weather in ${placeName}: ${desc}${tempStr} (${hint}).`;

    if (weatherCache.size > 200) weatherCache.clear();
    weatherCache.set(key, { ts: now, summary });
    return summary;
  } catch {
    return null;
  }
}

// ── In-memory 15-min rerank cache ──
const rerankCache = new Map<string, { ts: number; value: TikkoRerankResult }>();

function formatBerlinNow(language: 'de' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'en-GB', {
      timeZone: 'Europe/Berlin',
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

export async function tikkoRerankAndReply(input: {
  message: string;
  language: 'de' | 'en';
  history?: ChatHistoryItem[];
  lastShown?: LastShownItem[];
  directoryCards?: SearchCard[];
  offerings?: ConciergeHit[];
  weather?: string | null;
}): Promise<TikkoRerankResult | null> {
  if (!hasGeminiKey()) return null;

  const isDe = input.language === 'de';
  const dirCards = (input.directoryCards || []).slice(0, 12);
  const offerings = (input.offerings || []).slice(0, 8);
  const lastShown = (input.lastShown || []).slice(0, 8);
  const history = (input.history || []).slice(-6);

  // Build compact candidate list with unique IDs
  const validIds = new Set<string>();
  const compactCandidates: Array<Record<string, unknown>> = [];

  for (const c of dirCards) {
    validIds.add(c.slug);
    compactCandidates.push({
      id: c.slug,
      name: c.name,
      cat: c.category,
      cats: c.categories?.slice(0, 3),
      city: c.city,
      country: c.country,
      km: c.distanceKm,
      offer: c.offer?.title || null,
      price: c.offer?.price != null ? `${c.offer.price} ${c.offer.currency || 'EUR'}` : null,
      offerCount: c.offerCount,
    });
  }

  for (const o of offerings) {
    if (!validIds.has(o.id)) {
      validIds.add(o.id);
      compactCandidates.push({
        id: o.id,
        name: o.title,
        location: o.location,
        when: o.when,
        price: o.price,
        partner: o.partner ? 'external' : 'orive',
      });
    }
  }

  const cacheKey = JSON.stringify([
    input.language,
    input.message.trim().toLowerCase(),
    history.map((h) => `${h.role}:${h.text.slice(0, 80)}`),
    lastShown.map((s) => s.id),
    compactCandidates.map((c) => c.id),
    input.weather || '',
  ]);
  const cached = rerankCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 15 * 60_000) {
    return cached.value;
  }

  const nowStr = formatBerlinNow(input.language);
  const ctxLines = [
    isDe ? `Aktuelle Ortszeit (Europa): ${nowStr}` : `Current local time (Europe): ${nowStr}`,
  ];
  if (input.weather) ctxLines.push(input.weather);

  const histBlock = history.length
    ? (isDe
        ? `Bisheriger Gesprächsverlauf (beziehe dich bei Folgefragen natürlich darauf):\n`
        : `Conversation history (reference naturally on follow-ups):\n`) +
      history.map((h) => `- ${h.role === 'user' ? (isDe ? 'Nutzer' : 'User') : 'Tikko'}: ${h.text.slice(0, 220)}`).join('\n') +
      '\n\n'
    : '';

  const shownBlock = lastShown.length
    ? (isDe
        ? `Zuletzt gezeigte Empfehlungen (1..N, falls der Nutzer direkt nach einer davon fragt):\n`
        : `Previously shown recommendations (1..N, in case the user asks directly about one):\n`) +
      JSON.stringify(lastShown) +
      '\n\n'
    : '';

  const prompt = isDe
    ? `Du bist Tikko, der warme, ruhige und kompetente KI-Concierge von ORIVE für Breathwork, Yoga, Eisbaden, Sound Healing, Meditation, Coaching und Retreats in Europa.
AUFGABE: Entscheide zuerst den Modus:
1) mode="answer" NUR dann, wenn der Nutzer eine konkrete Rückfrage zu den ZULETZT GEZEIGTEN Empfehlungen stellt (z. B. "Welcher davon ist am günstigsten?", "Wer hat die meisten Angebote?", "Welches passt für Anfänger?", "Wie ist das Wetter?") ODER eine allgemeine Wellbeing-Frage ohne Ort/Suche stellt (z. B. "Ich bin gerade gestresst, was hilft in 2 Minuten?"). Schreibe in diesem Fall die VOLLSTÄNDIGE, KONKRETE ANTWORT (mit exakten Namen, Zahlen und Fakten aus den Daten, 2-4 Sätze, Du-Form, niemals nur eine Einleitung wie "Hier ist die Antwort:") direkt ins Feld "intro" und setze "picks": [].
2) mode="cards" für alle Such-, Entdeckungs- und Verfeinerungswünsche, wenn passende Kandidaten vorhanden sind: Wähle aus den ECHTEN Kandidaten die bis zu 6 stimmigsten aus und schreibe in "intro" eine kurze, natürliche, persönliche Einleitung (1-2 Sätze, Du-Form).
STRENGE REGELN:
- Verwende bei mode="cards" AUSSCHLIESSLICH exakte "id"-Werte aus "Kandidaten". Erfinde NIEMALS Facilitators, Orte, Preise oder Termine.
- Schreibe zu jedem Pick einen kurzen, echten, individuellen Grund ("reason", max. 68 Zeichen) basierend auf Kategorie, Angebot, Preis oder Nähe.
- Berücksichtige Uhrzeit & Wetter natürlich, wenn sie relevant sind, aber erwähne das Wetter nicht zwanghaft.
- Kein Notfalldienst, keine medizinischen Diagnosen.
- Antworte AUSSCHLIESSLICH als JSON-Objekt mit genau diesem Schema:
{"mode":"cards"|"answer","intro":"...","picks":[{"id":"...","reason":"..."}]}

Echtzeit-Kontext:
${ctxLines.join('\n')}

${histBlock}${shownBlock}Aktuelle Nutzeranfrage: ${JSON.stringify(input.message)}
Kandidaten: ${JSON.stringify(compactCandidates)}`
    : `You are Tikko, the warm, calm, and knowledgeable AI concierge on ORIVE for breathwork, yoga, ice bathing, sound healing, meditation, coaching and retreats across Europe.
TASK: First decide the mode:
1) mode="answer" ONLY when the user asks a concrete follow-up about the PREVIOUSLY SHOWN recommendations (e.g. "Which one is cheapest?", "Who has the most offers?", "Which suits beginners?") OR asks a general wellbeing question without searching for a place. Write the COMPLETE, CONCRETE ANSWER (with exact names, numbers, and facts from the data, 2-4 sentences, never just a lead-in like "Here is the answer:") directly inside "intro" and set "picks": [].
2) mode="cards" for all search, discovery, and refinement requests when candidates exist: choose up to 6 best-fitting REAL candidates and write a concise, warm, personal intro (1-2 sentences).
STRICT RULES:
- For mode="cards", use ONLY exact "id" values from "Candidates". NEVER invent facilitators, places, prices, or dates.
- Write a crisp, genuine individual "reason" (max 68 chars) for each pick based on category, offer, price, or proximity.
- Factor in local time & weather naturally when helpful, without forcing it.
- Not an emergency service; no medical diagnoses.
- Reply EXCLUSIVELY as a JSON object with this exact schema:
{"mode":"cards"|"answer","intro":"...","picks":[{"id":"...","reason":"..."}]}

Real-time context:
${ctxLines.join('\n')}

${histBlock}${shownBlock}Current user message: ${JSON.stringify(input.message)}
Candidates: ${JSON.stringify(compactCandidates)}`;

  const result = await fetchGeminiWithFailover({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 700,
      responseMimeType: 'application/json',
    },
  });

  if (!result.ok) return null;
  const rawText = extractGeminiText(result.data);
  if (!rawText) return null;

  try {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const mode: 'answer' | 'cards' =
      String(parsed.mode || '').trim().toLowerCase() === 'answer' ? 'answer' : 'cards';
    const intro = String(parsed.intro || '').trim().slice(0, 600);
    if (!intro) return null;

    if (mode === 'answer') {
      const value: TikkoRerankResult = { mode: 'answer', intro, picks: [], engine: 'gemini' };
      if (rerankCache.size > 400) rerankCache.clear();
      rerankCache.set(cacheKey, { ts: Date.now(), value });
      return value;
    }

    const rawPicks = Array.isArray(parsed.picks) ? parsed.picks : [];
    const picks: Array<{ id: string; reason: string }> = [];
    const seen = new Set<string>();
    for (const item of rawPicks) {
      if (!item || typeof item !== 'object') continue;
      const id = String((item as Record<string, unknown>).id || '').trim();
      if (!id || !validIds.has(id) || seen.has(id)) continue;
      seen.add(id);
      const reason = String((item as Record<string, unknown>).reason || '').trim().slice(0, 75);
      picks.push({ id, reason });
      if (picks.length >= 6) break;
    }

    const value: TikkoRerankResult = {
      mode: picks.length > 0 ? 'cards' : 'answer',
      intro,
      picks,
      engine: 'gemini',
    };
    if (rerankCache.size > 400) rerankCache.clear();
    rerankCache.set(cacheKey, { ts: Date.now(), value });
    return value;
  } catch {
    return null;
  }
}

// Backwards-compatible wrapper for any legacy callers
export async function geminiConciergeReply(input: {
  message: string;
  language: 'de' | 'en';
  offerings: ConciergeHit[];
}): Promise<string | null> {
  const res = await tikkoRerankAndReply({
    message: input.message,
    language: input.language,
    offerings: input.offerings,
  });
  return res?.intro || null;
}
