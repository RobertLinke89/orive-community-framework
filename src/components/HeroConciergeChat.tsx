"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { getAnonClientToken } from "@/lib/anonClientToken";

// Search examples: the hero input searches all directory facilitators + offers (AI search) and opens the results in the chat.
const CHIPS_DE = ["Eisbaden in Hamburg", "Yoga in München", "Breathwork Berlin", "Klangschalen Wien"];
const CHIPS_EN = ["Ice bathing in Hamburg", "Yoga in Munich", "Breathwork Berlin", "Sound bath Vienna"];

export function HeroDirectoryBadge() {
  const { copy } = useLanguage();
  const [dirTotal, setDirTotal] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/directory/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (alive && j && typeof j.total === "number" && j.total > 0) setDirTotal(j.total);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="mb-3 flex justify-center sm:mb-3.5 lg:mb-4">
      <span
        data-testid="hero-directory-badge"
        className="inline-flex items-center gap-2 rounded-full border border-[#00CDAC]/45 bg-[#00CDAC]/[0.08] px-3.5 py-1 text-[11px] font-semibold tracking-tight text-[#017F80] backdrop-blur-md dark:border-[#00CDAC]/50 dark:bg-[#00CDAC]/[0.08] dark:text-[#00CDAC] sm:px-4 sm:py-1.5 sm:text-xs"
      >
        <span
          aria-hidden
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#00CDAC] shadow-[0_0_8px_rgba(0,205,172,0.8)]"
        />
        {dirTotal
          ? copy(
              `${dirTotal.toLocaleString("de-DE")} Facilitators · 32 Länder in Europa`,
              `${dirTotal.toLocaleString("en-GB")} facilitators · 32 countries across Europe`
            )
          : copy(
              "Über 27.000 Facilitators · 32 Länder in Europa",
              "Over 27,000 facilitators · 32 countries across Europe"
            )}
      </span>
    </div>
  );
}

export function HeroConciergeChat() {
  const { language, copy } = useLanguage();
  const router = useRouter();
  const isDe = language === "de";
  const chips = isDe ? CHIPS_DE : CHIPS_EN;

  const [input, setInput] = useState("");

  function launch(raw: string) {
    const message = raw.trim();
    if (!message) return;
    getAnonClientToken();
    // Same tab: a new tab from a form submit is blocked by many mobile browsers and loses the user.
    router.push(`/chat?q=${encodeURIComponent(message)}`);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    launch(input);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-2">
      <form
        onSubmit={onSubmit}
        data-zen-origin
        className="rounded-2xl sm:rounded-full border-2 border-slate-200 bg-white shadow-[0_12px_36px_-8px_rgba(15,23,42,0.12)] transition-colors focus-within:border-[#00CDAC] dark:border-white/15 dark:bg-[#02182B] dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={copy(
              "z. B. Eisbaden in Hamburg, Yoga in München …",
              "e.g. ice bathing in Hamburg, yoga in Munich …"
            )}
            className="min-w-0 flex-1 bg-transparent border-0 px-2 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-white dark:placeholder:text-white/35"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label={copy("Suchen", "Search")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00CDAC] to-[#02AAB0] text-white disabled:opacity-40"
          >
            <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </form>

      <div className="mt-2.5 hidden lg:mt-3.5 lg:flex flex-nowrap items-center justify-center gap-2 overflow-x-auto px-1 no-scrollbar">
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => launch(chip)}
            className="shrink-0 rounded-full border border-slate-200/90 bg-white/80 px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-[#00CDAC]/50 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-white/55 dark:hover:text-white sm:px-3 sm:py-1.5 sm:text-[11px]"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
