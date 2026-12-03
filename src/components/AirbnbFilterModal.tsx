"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type HomeFilterState = {
  q: string;
  city: string;
  radius: number;
  cc: string;
  offersOnly: boolean;
};

export type CountryFacet = { code: string; name: string; n: number };

const QUICK_CITIES: { city: string; de: string; en: string }[] = [
  { city: "Amsterdam", de: "Amsterdam", en: "Amsterdam" },
  { city: "Zurich", de: "Zürich", en: "Zurich" },
  { city: "Berlin", de: "Berlin", en: "Berlin" },
  { city: "Dublin", de: "Dublin", en: "Dublin" },
  { city: "Vienna", de: "Wien", en: "Vienna" },
  { city: "Hamburg", de: "Hamburg", en: "Hamburg" },
  { city: "Brussels", de: "Brüssel", en: "Brussels" },
  { city: "Helsinki", de: "Helsinki", en: "Helsinki" },
];

export function AirbnbFilterModal({
  open,
  onClose,
  value,
  onApply,
  onReset,
  countries,
  isDe,
  tab,
}: {
  open: boolean;
  onClose: () => void;
  value: HomeFilterState;
  onApply: (next: HomeFilterState) => void;
  onReset: () => void;
  countries: CountryFacet[];
  isDe: boolean;
  tab: "offers" | "facilitators";
}) {
  const [draft, setDraft] = useState<HomeFilterState>(value);

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const lang = isDe ? "de" : "en";
  let regionName = (c: CountryFacet) => c.name;
  try {
    const dn = new Intl.DisplayNames([lang], { type: "region" });
    regionName = (c) => dn.of(c.code === "UK" ? "GB" : c.code) || c.name;
  } catch {
    /* keep fallback */
  }
  const fmt = (n: number) => n.toLocaleString(isDe ? "de-DE" : "en-GB");

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="inline-filter-drawer"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-b border-slate-200/80 bg-slate-50/95 backdrop-blur-md dark:border-white/10 dark:bg-[#01182E]/95"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onApply(draft);
              onClose();
            }}
            className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-10 xl:px-16"
          >
            {/* Row 1: Compact horizontal inputs */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-3">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-white/45">
                  {isDe ? "Stichwort oder Name" : "Keyword or name"}
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 dark:border-white/15 dark:bg-white/[0.06]">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-white/40" />
                  <input
                    value={draft.q}
                    onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
                    placeholder={isDe ? "z. B. Wim Hof, Klangschale …" : "e.g. Wim Hof, sound bath …"}
                    className="h-9 min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/35 sm:text-sm"
                  />
                  {draft.q ? (
                    <button
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, q: "" }))}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="lg:col-span-3">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-white/45">
                  {isDe ? "Stadt" : "City"}
                </label>
                <input
                  value={draft.city}
                  onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))}
                  placeholder={isDe ? "z. B. München, Wien, Zürich" : "e.g. Munich, Vienna, Zurich"}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:placeholder:text-white/35 sm:text-sm"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-white/45">
                  {isDe ? "Umkreis" : "Radius"}
                </label>
                <select
                  value={String(draft.radius)}
                  onChange={(e) => setDraft((d) => ({ ...d, radius: Number(e.target.value) }))}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-[#01223F] dark:text-white sm:text-sm"
                >
                  <option value="0">{isDe ? "Nur Stadt" : "City only"}</option>
                  {[10, 25, 50, 100].map((r) => (
                    <option key={r} value={r}>{`${r} km`}</option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-white/45">
                  {isDe ? "Land" : "Country"}
                </label>
                <select
                  value={draft.cc}
                  onChange={(e) => setDraft((d) => ({ ...d, cc: e.target.value }))}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-[#01223F] dark:text-white sm:text-sm"
                >
                  <option value="">{isDe ? "Alle Länder" : "All countries"}</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {regionName(c)} ({fmt(c.n)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 lg:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#00CDAC] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#02AAB0] sm:text-sm"
                >
                  {isDe ? "Anwenden" : "Apply"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isDe ? "Filter schließen" : "Close filters"}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:text-slate-900 dark:border-white/15 dark:bg-white/[0.06] dark:text-white/65 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Row 2: Quick City Chips + Facilitators Offers toggle + Reset */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_CITIES.map((c) => {
                  const active = draft.city.toLowerCase() === c.city.toLowerCase();
                  return (
                    <button
                      key={c.city}
                      type="button"
                      onClick={() => {
                        const next = { ...draft, city: active ? "" : c.city };
                        setDraft(next);
                        onApply(next);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                        active
                          ? "border-[#00CDAC] bg-[#00CDAC]/15 text-[#017F80] dark:text-[#00CDAC]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/15 dark:bg-white/[0.05] dark:text-white/75 dark:hover:text-white"
                      )}
                    >
                      <MapPin className="h-3 w-3 opacity-70" />
                      {isDe ? c.de : c.en}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4">
                {tab === "facilitators" ? (
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-white/80">
                    <input
                      type="checkbox"
                      checked={draft.offersOnly}
                      onChange={(e) => {
                        const next = { ...draft, offersOnly: e.target.checked };
                        setDraft(next);
                        onApply(next);
                      }}
                      className="h-3.5 w-3.5 rounded accent-[#00CDAC]"
                    />
                    <span>{isDe ? "Nur mit Angeboten" : "With offers only"}</span>
                  </label>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    const cleared = { q: "", city: "", radius: 25, cc: "", offersOnly: false };
                    setDraft(cleared);
                    onReset();
                  }}
                  className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline dark:text-white/55 dark:hover:text-white"
                >
                  {isDe ? "Zurücksetzen" : "Reset"}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
