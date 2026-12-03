import { permanentRedirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default function FacilitatorsRedirectPage({ searchParams }: { searchParams: SP }) {
  const p = new URLSearchParams();
  p.set("tab", "facilitators");

  for (const key of ["q", "cat", "city", "radius", "cc", "offers", "page", "lang"] as const) {
    const val = one(searchParams[key]);
    if (val) p.set(key, val);
  }

  permanentRedirect(`/?${p.toString()}`);
}
