import { permanentRedirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default function EntdeckenRedirectPage({ searchParams }: { searchParams: SP }) {
  const p = new URLSearchParams();
  for (const key of ["tab", "q", "cat", "category", "city", "location", "radius", "cc", "offers", "page", "lang"] as const) {
    const val = one(searchParams[key]);
    if (val) p.set(key, val);
  }
  const qs = p.toString();
  permanentRedirect(qs ? `/?${qs}` : "/");
}
