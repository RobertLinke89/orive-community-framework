"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Sparkles } from "lucide-react";
import { fixText } from "@/lib/textFix";
import { ElementAvatar } from "@/components/directory/ElementAvatar";
import type { ElementKey } from "@/components/directory/elements";

export type DirectoryCard = {
  slug: string; href: string; name: string; city: string | null; country: string | null; category: string;
  offer: { title: string; price: number | null; currency: string | null; date: string | null } | null;
  offerCount: number; distanceKm: number | null; reason: string | null;
  element?: ElementKey | null; avatar?: string | null;
};
export type DirectoryPayload = { cards: DirectoryCard[]; total: number; alternatives: { label: string; cards: DirectoryCard[] }[]; widened?: string | null };

function price(o: DirectoryCard["offer"], de: boolean) {
  if (!o || o.price == null) return null;
  if (o.price === 0) return de ? "kostenlos" : "free";
  const cur = o.currency === "EUR" || !o.currency ? "€" : o.currency;
  return `${Number.isInteger(o.price) ? o.price : o.price.toFixed(2)} ${cur}`;
}
function date(d: string | null, de: boolean) {
  if (!d) return null;
  try { return new Date(d).toLocaleDateString(de ? "de-DE" : "en-GB", { weekday: "short", day: "numeric", month: "short" }); } catch { return null; }
}

export function DirectoryCardItem({
  c,
  de,
  newTab = true,
  onInquire,
}: {
  c: DirectoryCard;
  de: boolean;
  newTab?: boolean;
  onInquire?: (card: DirectoryCard) => void;
}) {
  const p = price(c.offer, de);
  const d = date(c.offer?.date || null, de);
  return (
    <li>
      <div
        className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_2px_10px_-4px_rgba(1,34,63,0.06)] transition hover:border-[#00CDAC]/60 hover:shadow-md dark:border-white/10 dark:bg-[#021C35] dark:hover:border-[#00CDAC]/50"
        data-search-card={c.slug}
      >
        <Link href={c.href} target={newTab ? "_blank" : undefined} className="block">
          <div className="flex items-start gap-3">
            <ElementAvatar element={c.element} avatar={c.avatar} size={46} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[14px] font-semibold leading-snug text-[#01223F] dark:text-white">
                  {fixText(c.name)}
                </span>
                <span className="shrink-0 rounded-full bg-[#00CDAC]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#017F80] dark:text-[#5ee6cf]">
                  {c.category}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-white/55">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400 dark:text-white/40" />
                <span className="truncate">
                  {[c.city, c.country].filter(Boolean).join(", ") || (de ? "Ort unbekannt" : "Location unknown")}
                </span>
                {c.distanceKm != null && c.distanceKm >= 3 ? (
                  <span className="shrink-0">· {c.distanceKm} km</span>
                ) : null}
              </div>
            </div>
          </div>

          {c.offer ? (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-white/[0.04]">
              <span className="line-clamp-1 font-medium text-[#01223F] dark:text-white/90">
                {fixText(c.offer.title)}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 dark:text-white/55">
                {p || d ? (
                  <span className="font-semibold text-[#01223F] dark:text-white">
                    {[d, p].filter(Boolean).join(" · ")}
                  </span>
                ) : null}
                {c.offerCount > 1 ? (
                  <span>{de ? `· ${c.offerCount} Angebote` : `· ${c.offerCount} offers`}</span>
                ) : null}
              </div>
            </div>
          ) : null}

          {c.reason ? (
            <div className="mt-2.5 flex items-start gap-1.5 text-xs leading-snug text-[#017F80] dark:text-[#5ee6cf]/90">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 opacity-80" />
              <span>{c.reason}</span>
            </div>
          ) : null}
        </Link>

        {onInquire ? (
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
            <Link
              href={c.href}
              target={newTab ? "_blank" : undefined}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-[#01223F] dark:text-white/55 dark:hover:text-white"
            >
              <span>{de ? "Profil" : "Profile"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => onInquire(c)}
              className="inline-flex items-center justify-center rounded-full bg-[#00CDAC] px-3.5 py-1.5 text-xs font-bold text-[#011B33] shadow-xs transition hover:bg-[#02AAB0] hover:text-white"
            >
              {de ? "Anfragen" : "Inquire"}
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

/** Same cards as the hero search, as a grid (used on /facilitators, category pages and profile pages). */
export function DirectoryCardGrid({
  cards,
  de,
  newTab = false,
  className = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
}: {
  cards: DirectoryCard[];
  de: boolean;
  newTab?: boolean;
  className?: string;
}) {
  return (
    <ul className={className}>
      {cards.map((c) => (
        <DirectoryCardItem key={c.slug} c={c} de={de} newTab={newTab} />
      ))}
    </ul>
  );
}

export function DirectorySearchResults({
  data,
  de,
  onInquire,
}: {
  data: DirectoryPayload;
  de: boolean;
  onInquire?: (card: DirectoryCard) => void;
}) {
  // Show 4 curated airy top cards by default (user can expand more on demand)
  const [shown, setShown] = useState(4);
  const cards = data.cards || [];
  return (
    <div className="mt-4" data-directory-results>
      {cards.length ? (
        <>
          <ul className="grid gap-3 sm:grid-cols-2">
            {cards.slice(0, shown).map((c) => (
              <DirectoryCardItem key={c.slug} c={c} de={de} onInquire={onInquire} />
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {cards.length > shown ? (
              <button
                type="button"
                onClick={() => setShown((s) => s + 4)}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#01223F] transition hover:border-[#00CDAC] hover:text-[#017F80] dark:border-white/15 dark:bg-white/[0.06] dark:text-white/80 dark:hover:text-[#00CDAC]"
              >
                {de ? `Weitere ${Math.min(4, cards.length - shown)} Treffer anzeigen` : `Show ${Math.min(4, cards.length - shown)} more`}
              </button>
            ) : <span />}
            <Link
              href="/?tab=facilitators"
              className="text-xs font-semibold text-[#017F80] hover:underline dark:text-[#00CDAC]"
            >
              {de ? "Alle mit Filtern durchsuchen →" : "Browse all with filters →"}
            </Link>
          </div>
        </>
      ) : null}

      {data.alternatives?.map((alt) => (
        <div key={alt.label} className="mt-4">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-white/55">{alt.label}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {alt.cards.slice(0, 4).map((c) => (
              <DirectoryCardItem key={c.slug} c={c} de={de} onInquire={onInquire} />
            ))}
          </ul>
        </div>
      ))}

      {!cards.length && !data.alternatives?.length ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-white/55">
          {de
            ? "Tipp: Probiere eine größere Stadt in der Nähe oder eine verwandte Praxis (z. B. Meditation statt Achtsamkeit)."
            : "Tip: try a larger city nearby or a related practice (e.g. meditation instead of mindfulness)."}
        </p>
      ) : null}
    </div>
  );
}
