import { NextResponse } from "next/server";
import { recordTikkoFeedback } from "@/lib/oriveSemantic";

export const dynamic = "force-dynamic";

const hits = new Map<string, { n: number; reset: number }>();
function rateOk(ip: string) {
  const now = Date.now();
  const row = hits.get(ip);
  if (!row || row.reset < now) {
    hits.set(ip, { n: 1, reset: now + 60_000 });
    return true;
  }
  row.n += 1;
  return row.n <= 30;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateOk(ip)) return NextResponse.json({ ok: false }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const rating = body.rating === "up" ? "up" : body.rating === "down" ? "down" : null;
  const query = String(body.query || "").slice(0, 300);
  const slugs = Array.isArray(body.slugs) ? body.slugs.map((s: unknown) => String(s || "").slice(0, 120)).filter(Boolean) : [];
  const categories = Array.isArray(body.categories) ? body.categories.map((c: unknown) => String(c || "").slice(0, 60)).filter(Boolean) : [];

  if (!rating || !query) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  recordTikkoFeedback({ query, rating, slugs, categories });
  return NextResponse.json({ ok: true });
}
