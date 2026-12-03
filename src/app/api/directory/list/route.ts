import { NextResponse } from "next/server";
import { browse, facets } from "@/lib/directoryBrowse";

export const dynamic = "force-dynamic";

// Full paginated directory browse + optional facets for the Airbnb-style homepage switcher.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const lang = u.searchParams.get("lang") === "en" ? "en" : "de";
  const includeFacets = u.searchParams.get("facets") === "1";

  const f = {
    q: (u.searchParams.get("q") || "").slice(0, 200),
    cat: (u.searchParams.get("cat") || "").slice(0, 60),
    city: (u.searchParams.get("city") || "").slice(0, 80),
    radius: Number(u.searchParams.get("radius") || 25),
    cc: (u.searchParams.get("cc") || "").slice(0, 4),
    offers: u.searchParams.get("offers") === "1",
    page: Math.max(1, Number(u.searchParams.get("page") || 1)),
    per: Math.min(Math.max(Number(u.searchParams.get("per") || 24), 1), 48),
    lang: lang as "de" | "en",
  };

  try {
    const [res, fx] = await Promise.all([
      browse(f),
      includeFacets ? facets() : Promise.resolve(null),
    ]);

    return NextResponse.json(
      includeFacets ? { ...res, facets: fx } : res,
      { headers: { "Cache-Control": "public, max-age=120, s-maxage=120" } }
    );
  } catch {
    return NextResponse.json(
      { cards: [], total: 0, page: 1, pages: 0, per: f.per, mode: "list", place: null, unknownCity: false, searchText: null },
      { status: 500 }
    );
  }
}
