"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { DirectoryTileGrid, type TileCard } from "@/components/directory/DirectoryTile";
import { directoryCatsFor } from "@/components/directory/CategoryFacilitators";
import type { CountryFacet, HomeFilterState } from "@/components/AirbnbFilterModal";

type DirectoryListResponse = {
  cards: TileCard[];
  total: number;
  page: number;
  pages: number;
  per: number;
  mode: "list" | "search";
  place: { name: string; cc: string } | null;
  unknownCity: boolean;
  searchText: string | null;
  facets?: { total: number; countries: CountryFacet[] };
};

export function HomeFacilitatorsGrid({
  selectedCategory,
  filters,
  page,
  onPageChange,
  onResetFilters,
  onTotalChange,
  onCountriesLoaded,
  isDe,
}: {
  selectedCategory: string;
  filters: HomeFilterState;
  page: number;
  onPageChange: (nextPage: number) => void;
  onResetFilters: () => void;
  onTotalChange?: (total: number) => void;
  onCountriesLoaded?: (countries: CountryFacet[]) => void;
  isDe: boolean;
}) {
  const [data, setData] = useState<DirectoryListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [facetsLoaded, setFacetsLoaded] = useState(false);

  const mappedCats = directoryCatsFor(selectedCategory);
  const dirCat = mappedCats && mappedCats.length > 0 ? mappedCats[0] : "";

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const p = new URLSearchParams({
      lang: isDe ? "de" : "en",
      page: String(page),
      per: "24",
    });
    if (dirCat) p.set("cat", dirCat);
    if (filters.q) p.set("q", filters.q);
    if (filters.city) {
      p.set("city", filters.city);
      p.set("radius", String(filters.radius));
    }
    if (filters.cc) p.set("cc", filters.cc);
    if (filters.offersOnly) p.set("offers", "1");
    if (!facetsLoaded) p.set("facets", "1");

    fetch(`/api/directory/list?${p.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: DirectoryListResponse | null) => {
        if (!alive || !j) return;
        setData(j);
        onTotalChange?.(j.total);
        if (j.facets?.countries) {
          setFacetsLoaded(true);
          onCountriesLoaded?.(j.facets.countries);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirCat, filters.q, filters.city, filters.radius, filters.cc, filters.offersOnly, page, isDe]);

  const fmt = (n: number) => n.toLocaleString(isDe ? "de-DE" : "en-GB");
  const hasAnyFilter = Boolean(dirCat || filters.q || filters.city || filters.cc || filters.offersOnly);

  if (loading && !data) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#00CDAC]" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="w-full">
      {/* Subtle result meta bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-white/55">
        <p aria-live="polite">
          <b className="font-semibold text-[#01223F] dark:text-white">{fmt(data.total)}</b>{" "}
          {isDe ? "Facilitators" : data.total === 1 ? "facilitator" : "facilitators"}
          {data.place ? (
            <>
              {" "}
              {isDe ? "in und um" : "in and around"}{" "}
              <b className="font-semibold text-[#01223F] dark:text-white">{data.place.name}</b>
              {filters.radius ? ` (${filters.radius} km)` : ""}
            </>
          ) : null}
        </p>
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00CDAC]" /> : null}
      </div>

      {data.unknownCity ? (
        <p className="mb-4 text-xs text-amber-700 dark:text-amber-300">
          {isDe
            ? `„${filters.city}“ kennen wir noch nicht als Ort – es wird nur nach dem Namen gefiltert.`
            : `We don't know “${filters.city}” as a place yet – filtering by name only.`}
        </p>
      ) : null}

      {data.mode === "search" && data.searchText ? (
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-white/65">
          {data.searchText}
        </p>
      ) : null}

      {data.cards.length > 0 ? (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <DirectoryTileGrid
            cards={data.cards}
            de={isDe}
            className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 lg:gap-5"
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-white/[.03]">
          <p className="text-sm text-slate-600 dark:text-white/65">
            {isDe ? "Keine Facilitators zu diesen Filtern." : "No facilitators match these filters."}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {isDe
              ? "Tipp: Umkreis vergrößern, eine andere Stadt wählen oder die Filter zurücksetzen."
              : "Tip: widen the radius, pick another city or clear filters."}
          </p>
          {hasAnyFilter ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex rounded-full bg-[#00CDAC] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#02AAB0]"
            >
              {isDe ? "Alle Facilitators anzeigen" : "Show all facilitators"}
            </button>
          ) : null}
        </div>
      )}

      {data.pages > 1 ? (
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-white/50">
            {isDe ? "Seite" : "Page"}{" "}
            <b className="font-semibold text-[#01223F] dark:text-white">{data.page}</b>{" "}
            {isDe ? "von" : "of"} {fmt(data.pages)}
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-1.5 text-sm" aria-label={isDe ? "Seiten" : "Pages"}>
            {data.page > 1 ? (
              <button
                type="button"
                onClick={() => onPageChange(data.page - 1)}
                className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white px-4 text-slate-700 hover:border-[#00CDAC] dark:border-white/15 dark:bg-transparent dark:text-white/80"
              >
                {isDe ? "← Zurück" : "← Previous"}
              </button>
            ) : null}
            {Array.from(new Set([1, data.page - 1, data.page, data.page + 1, data.pages]))
              .filter((n) => n >= 1 && n <= data.pages)
              .sort((a, b) => a - b)
              .map((n, i, arr) => (
                <span key={n} className="flex items-center gap-1.5">
                  {i > 0 && n - arr[i - 1] > 1 ? <span className="px-1 text-slate-400">…</span> : null}
                  {n === data.page ? (
                    <span
                      aria-current="page"
                      className="inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-full bg-[#00CDAC] px-3 font-semibold text-white"
                    >
                      {n}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPageChange(n)}
                      className="inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-full px-3 text-slate-600 hover:bg-[#00CDAC]/10 hover:text-[#017F80] dark:text-white/70 dark:hover:bg-white/10"
                    >
                      {n}
                    </button>
                  )}
                </span>
              ))}
            {data.page < data.pages ? (
              <button
                type="button"
                onClick={() => onPageChange(data.page + 1)}
                className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white px-4 text-slate-700 hover:border-[#00CDAC] dark:border-white/15 dark:bg-transparent dark:text-white/80"
              >
                {isDe ? "Weiter →" : "Next →"}
              </button>
            ) : null}
          </nav>
          <p className="hidden text-xs text-slate-500 dark:text-white/50 sm:block">
            {data.per} {isDe ? "pro Seite" : "per page"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
