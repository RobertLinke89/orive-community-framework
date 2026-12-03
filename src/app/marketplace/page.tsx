import { permanentRedirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default function MarketplaceRedirectPage({ searchParams }: { searchParams: SP }) {
  const p = new URLSearchParams();
  const q = one(searchParams.q);
  const cat = one(searchParams.cat) || one(searchParams.category);
  const city = one(searchParams.city) || one(searchParams.location);
  const lang = one(searchParams.lang);
  const tab = one(searchParams.tab);

  if (tab === "facilitators") p.set("tab", "facilitators");
  if (q) p.set("q", q);
  if (cat && cat !== "all") p.set("cat", cat);
  if (city) p.set("city", city);
  if (lang) p.set("lang", lang);

  const qs = p.toString();
  permanentRedirect(qs ? `/?${qs}` : "/");
}
