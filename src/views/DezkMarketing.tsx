"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  LayoutGrid,
  Link2,
  Megaphone,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { setMetaDescription, setPageTitle } from "@/lib/branding";
import { useLanguage } from "@/hooks/useLanguage";

const CTA_HREF = "/auth?mode=facilitator&returnUrl=/dezk";
const PRIMARY_BTN =
  "inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#00CDAC] px-7 text-sm font-semibold text-[#01223F] shadow-[0_8px_30px_rgba(0,205,172,0.35)] transition-colors hover:bg-white";

function SectionLabel({ index, label, light = false }: { index: string; label: string; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${light ? "text-[#00CDAC]" : "text-[#017F80] dark:text-[#00CDAC]"}`}>
      <span className="font-mono tracking-normal">{index}</span>
      <span className={`mx-2 ${light ? "text-white/30" : "text-slate-300 dark:text-white/20"}`}>·</span>
      {label}
    </p>
  );
}

/* ───────────── Product mockups (pure CSS/JSX, no screenshots needed) ───────────── */

function BrowserFrame({ children, url = "orive.co/dezk" }: { children: React.ReactNode; url?: string }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/50 ring-1 ring-white/20 dark:bg-[#02182B]">
      <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-2.5 dark:border-white/10 dark:bg-[#011B33]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="mx-auto rounded-md bg-white px-3 py-0.5 text-[10px] text-slate-400 ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10">{url}</span>
      </div>
      {children}
    </div>
  );
}

function HeroMock({ m }: { m: Mock }) {
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#00CDAC]/40 to-transparent blur-2xl" />
      <div className="relative">
        <BrowserFrame>
          <div className="grid grid-cols-[3.2rem_1fr] text-[#01223F] dark:text-white">
            <div className="flex flex-col items-center gap-4 border-r border-slate-100 bg-slate-50/70 py-4 dark:border-white/10 dark:bg-white/[0.03]">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00CDAC] text-[#01223F]"><CalendarDays className="h-4 w-4" /></span>
              <LayoutGrid className="h-4 w-4 text-slate-400" />
              <Users className="h-4 w-4 text-slate-400" />
              <Wallet className="h-4 w-4 text-slate-400" />
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{m.today}</p>
                  <p className="mt-0.5 text-base font-semibold tracking-tight sm:text-lg">{m.greeting}</p>
                </div>
                <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10">
                  <Bell className="h-4 w-4 text-slate-500" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 animate-pulse rounded-full bg-[#00CDAC]" />
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {m.kpis.map((k) => (
                  <div key={k.label} className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-100 dark:bg-white/[0.04] dark:ring-white/10">
                    <p className="text-lg font-semibold leading-none sm:text-xl">{k.value}</p>
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-white/50">{k.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {m.sessions.map((x, i) => (
                  <div key={x.title} className={`flex items-center gap-3 rounded-xl p-2.5 ring-1 ${i === 0 ? "bg-[#00CDAC]/10 ring-[#00CDAC]/40" : "bg-white ring-slate-100 dark:bg-white/[0.03] dark:ring-white/10"}`}>
                    <div className="w-11 shrink-0 text-center">
                      <p className="text-xs font-semibold">{x.time}</p>
                      <p className="text-[9px] text-slate-400">{x.dur}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{x.title}</p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-white/50">{x.place}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#017F80] ring-1 ring-[#00CDAC]/30 dark:bg-white/10 dark:text-[#00CDAC]">{x.spots}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </BrowserFrame>

        {/* floating payout toast */}
        <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-2xl shadow-black/40 ring-1 ring-slate-200 sm:-left-8 dark:bg-[#02182B] dark:ring-white/15">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00CDAC]/15"><Wallet className="h-4 w-4 text-[#017F80] dark:text-[#00CDAC]" /></span>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-white/50">{m.payoutLabel}</p>
            <p className="text-sm font-semibold text-[#01223F] dark:text-white">+ 180,00 €</p>
          </div>
        </div>
        {/* floating booking chip */}
        <div className="absolute -right-2 top-16 hidden items-center gap-2 rounded-full bg-[#01223F] px-3.5 py-2 text-[11px] font-semibold text-white shadow-xl ring-1 ring-white/20 sm:flex sm:-right-6">
          <Sparkles className="h-3.5 w-3.5 text-[#00CDAC]" />
          {m.newBooking}
        </div>
      </div>
    </div>
  );
}

function MiniCalendar() {
  const days = ["M", "D", "M", "D", "F", "S", "S"];
  const filled: Record<string, number> = { "0-1": 2, "1-0": 1, "2-2": 3, "3-1": 2, "4-3": 1, "5-0": 2 };
  return (
    <div className="mt-6 grid grid-cols-7 gap-1.5">
      {days.map((d, i) => (
        <p key={i} className="text-center text-[10px] font-semibold text-slate-400">{d}</p>
      ))}
      {Array.from({ length: 28 }).map((_, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const hit = filled[`${col}-${row}`];
        return (
          <div
            key={i}
            className={`h-7 rounded-md ${hit ? "bg-[#00CDAC]" : "bg-slate-100 dark:bg-white/[0.06]"}`}
            style={hit ? { opacity: 0.35 + hit * 0.2 } : undefined}
          />
        );
      })}
    </div>
  );
}

function MiniKanban({ cols }: { cols: string[] }) {
  return (
    <div className="mt-6 grid grid-cols-3 gap-2">
      {cols.map((c, ci) => (
        <div key={c} className="rounded-xl bg-slate-100/80 p-2 dark:bg-white/[0.05]">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{c}</p>
          <div className="space-y-1.5">
            {Array.from({ length: 3 - ci }).map((_, k) => (
              <div key={k} className="h-6 rounded-md bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-white/10 dark:ring-white/10" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniGuests({ names }: { names: string[] }) {
  return (
    <ul className="mt-6 space-y-2">
      {names.map((n, i) => (
        <li key={n} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-100 dark:bg-white/[0.04] dark:ring-white/10">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#01223F] text-[10px] font-semibold text-white dark:bg-[#00CDAC] dark:text-[#01223F]">{n.slice(0, 1)}</span>
          <span className="flex-1 truncate text-[13px] font-medium text-[#01223F] dark:text-white">{n}</span>
          <span className={`flex h-5 w-5 items-center justify-center rounded-full ${i < 2 ? "bg-[#00CDAC]/20 text-[#017F80] dark:text-[#00CDAC]" : "bg-slate-200 text-slate-400 dark:bg-white/10"}`}>
            <Check className="h-3 w-3" />
          </span>
        </li>
      ))}
    </ul>
  );
}

function MiniPayout({ m }: { m: Mock }) {
  return (
    <div className="mt-6 rounded-xl bg-[#01223F] p-4 text-white">
      <p className="text-[10px] uppercase tracking-wider text-white/50">{m.payoutLabel}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">1.240 €</p>
      <div className="mt-3 flex items-end gap-1.5">
        {[30, 45, 28, 60, 52, 78, 90].map((h, i) => (
          <span key={i} className="flex-1 rounded-sm bg-[#00CDAC]" style={{ height: `${h * 0.5}px`, opacity: 0.4 + i * 0.09 }} />
        ))}
      </div>
      <p className="mt-3 text-[11px] text-white/60">Stripe Connect · 0 % ORIVE</p>
    </div>
  );
}

function MiniOffer({ m }: { m: Mock }) {
  return (
    <div className="mt-6 overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-white/10">
      <div className="h-20 bg-cover bg-center" style={{ backgroundImage: "url(/experiences/breathwork-retreat.jpg)" }} />
      <div className="flex items-center justify-between bg-white p-3 dark:bg-white/[0.04]">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[#01223F] dark:text-white">{m.offerTitle}</p>
          <p className="text-[11px] text-slate-500 dark:text-white/50">90 min · 35 €</p>
        </div>
        <span className="rounded-full bg-[#00CDAC] px-2.5 py-1 text-[10px] font-bold text-[#01223F]">{m.live}</span>
      </div>
    </div>
  );
}

/* ───────────── Page ───────────── */

export default function DezkMarketing() {
  const { language } = useLanguage();
  const isDe = language === "de";
  const t = isDe ? de : en;

  useEffect(() => {
    setPageTitle("ORIVE dezk");
    setMetaDescription(t.meta);
  }, [isDe, t.meta]);

  const bento = [
    { key: "calendar", icon: CalendarDays, visual: <MiniCalendar />, span: "lg:col-span-2" },
    { key: "workspace", icon: LayoutGrid, visual: <MiniKanban cols={t.mock.cols} />, span: "" },
    { key: "offers", icon: Sparkles, visual: <MiniOffer m={t.mock} />, span: "" },
    { key: "guests", icon: Users, visual: <MiniGuests names={t.mock.guests} />, span: "" },
    { key: "pay", icon: Wallet, visual: <MiniPayout m={t.mock} />, span: "" },
  ] as const;

  return (
    <Layout>
      <article className="bg-background text-foreground">
        {/* ───── Hero ───── */}
        <header className="relative overflow-hidden bg-[#01223F]">
          <img src="/facilitators/motif-still.jpg" alt="" className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#01223F]/88 via-[#01223F]/94 to-[#011B33]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50" style={{ background: "radial-gradient(ellipse 60% 50% at 75% 40%, rgba(0,205,172,0.22), transparent 62%)" }} />

          <div className="relative mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-14 px-5 pb-24 pt-20 sm:px-8 sm:pb-28 sm:pt-28 lg:grid-cols-[1.02fr_1fr] lg:gap-10">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#00CDAC]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00CDAC]" />
                ORIVE dezk
              </span>
              <h1 className="mt-6 max-w-[14ch] text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-6xl lg:text-[4.3rem]">
                {t.hero.title}
              </h1>
              <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-white/70 sm:text-xl">{t.hero.lede}</p>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                <Link href={CTA_HREF} className={PRIMARY_BTN}>
                  {t.hero.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#operate" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/75 transition hover:text-white">
                  {t.hero.secondary}
                  <ChevronDown className="h-4 w-4" />
                </a>
              </div>
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-white/70">
                {t.hero.trust.map((x) => (
                  <li key={x} className="inline-flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#00CDAC]/20"><Check className="h-2.5 w-2.5 text-[#00CDAC]" /></span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-1 pb-6 sm:px-6 lg:px-0">
              <HeroMock m={t.mock} />
            </div>
          </div>
        </header>

        {/* ───── Stat strip ───── */}
        <section className="border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#011B33]">
          <dl className="mx-auto grid max-w-[1180px] grid-cols-2 gap-px px-5 py-10 sm:px-8 md:grid-cols-4">
            {t.stats.map((x) => (
              <div key={x.label} className="px-2 py-4 text-center md:border-l md:border-slate-200/80 md:first:border-l-0 dark:md:border-white/10">
                <dt className="bg-gradient-to-r from-[#017F80] to-[#00CDAC] bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">{x.value}</dt>
                <dd className="mt-2 text-[13px] text-slate-600 dark:text-white/60">{x.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ───── 01 Operate (bento) ───── */}
        <section id="operate" className="scroll-mt-28 border-b border-slate-200/80 bg-[#F7F7F7] dark:border-white/10 dark:bg-[#02182B]">
          <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
            <SectionLabel index="01" label={t.operate.label} />
            <h2 className="mt-4 max-w-[20ch] text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#01223F] sm:text-5xl dark:text-white">{t.operate.title}</h2>
            <p className="mt-6 max-w-[40rem] text-[17px] leading-[1.7] text-slate-600 dark:text-slate-300">{t.operate.body}</p>

            <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {bento.map((b) => {
                const item = t.operate.items[b.key];
                return (
                  <div key={b.key} className={`group flex flex-col rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-[#00CDAC]/50 sm:p-7 dark:bg-[#01223F] dark:ring-white/10 ${b.span}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00CDAC]/12 text-[#017F80] dark:text-[#00CDAC]"><b.icon className="h-5 w-5" strokeWidth={1.6} /></span>
                      <h3 className="text-lg font-semibold tracking-tight text-[#01223F] dark:text-white">{item.title}</h3>
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{item.detail}</p>
                    <div className="mt-auto">{b.visual}</div>
                  </div>
                );
              })}
            </div>
            <p className="mt-6 text-center text-xs text-slate-400">{t.mock.disclaimer}</p>
          </div>
        </section>

        {/* ───── Orchestration & Marketing Hub ───── */}
        <section id="orchestration" className="scroll-mt-28 border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#011B33]">
          <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#017F80] dark:text-[#00CDAC]">
                <RefreshCw className="h-3.5 w-3.5" />
                {t.compare.kicker}
              </span>
              <h2 className="mt-4 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#01223F] sm:text-5xl dark:text-white">
                {t.compare.title}
              </h2>
              <p className="mt-5 max-w-[42rem] text-[17px] leading-[1.7] text-slate-600 dark:text-slate-300">
                {t.compare.body}
              </p>
            </div>

            {/* 3-Column Visual Architecture: Existing Tools -> ORIVE dezk Hub -> ORIVE Marketing */}
            <div className="mt-14 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[1.1fr_auto_1fr_auto_1.1fr] lg:gap-4">
              {/* Column 1: Existing Tools (Connected, not crossed out) */}
              <div className="flex flex-col rounded-3xl bg-[#F7F7F7] p-6 ring-1 ring-slate-200/90 sm:p-7 dark:bg-[#02182B] dark:ring-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#017F80] dark:text-[#00CDAC]">
                    {t.compare.beforeLabel}
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00CDAC]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#017F80] dark:text-[#00CDAC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00CDAC]" />
                    {t.compare.connectedTag}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-white/60">
                  {t.compare.beforeSub}
                </p>
                <ul className="mt-5 space-y-2.5">
                  {t.compare.tools.map((tool, i) => {
                    const ToolIcon = [CalendarDays, MessageCircle, Wallet, Video, FileText, Link2][i] || Link2;
                    return (
                      <li
                        key={tool.name}
                        className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-slate-200/80 transition hover:ring-[#00CDAC]/50 dark:bg-[#01223F] dark:ring-white/10"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#00CDAC]/12 text-[#017F80] dark:text-[#00CDAC]">
                          <ToolIcon className="h-4 w-4" strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-semibold text-[#01223F] dark:text-white">
                            {tool.name}
                          </p>
                          <p className="truncate text-[11.5px] text-slate-500 dark:text-white/55">
                            {tool.role}
                          </p>
                        </div>
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#00CDAC]" title={t.compare.connectedTag} />
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Connector 1 */}
              <div aria-hidden className="flex items-center justify-center py-1 lg:py-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00CDAC]/15 text-[#017F80] ring-1 ring-[#00CDAC]/40 dark:text-[#00CDAC]">
                  <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                </div>
              </div>

              {/* Column 2: ORIVE dezk Central Orchestration Hub */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#01223F] via-[#02304f] to-[#017F80] p-6 text-white shadow-2xl shadow-[#01223F]/25 ring-1 ring-[#00CDAC]/50 sm:p-7">
                <div aria-hidden className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#00CDAC]/30 blur-3xl" />
                <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-14 h-48 w-48 rounded-full bg-[#00CDAC]/15 blur-3xl" />
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/15 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#00CDAC]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00CDAC]" />
                    {t.compare.hubLabel}
                  </span>
                  <h3 className="mt-5 text-3xl font-semibold tracking-tight">ORIVE dezk</h3>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/75">
                    {t.compare.hubBody}
                  </p>
                </div>

                <ul className="relative mt-6 space-y-2.5">
                  {t.compare.after.map((x) => (
                    <li
                      key={x}
                      className="flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-2.5 text-[13.5px] font-medium text-white backdrop-blur-sm ring-1 ring-white/15"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00CDAC]">
                        <Check className="h-3 w-3 text-[#01223F]" />
                      </span>
                      {x}
                    </li>
                  ))}
                </ul>

                <p className="relative mt-6 border-t border-white/15 pt-4 text-xs text-white/65">
                  {t.compare.hubFooter}
                </p>
              </div>

              {/* Connector 2 */}
              <div aria-hidden className="flex items-center justify-center py-1 lg:py-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00CDAC]/15 text-[#017F80] ring-1 ring-[#00CDAC]/40 dark:text-[#00CDAC]">
                  <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                </div>
              </div>

              {/* Column 3: ORIVE Marketing & Growth */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-[#00CDAC]/12 via-white to-white p-6 ring-1 ring-[#00CDAC]/45 sm:p-7 dark:from-[#00CDAC]/15 dark:via-[#02182B] dark:to-[#02182B]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#017F80] dark:text-[#00CDAC]">
                      {t.compare.marketingLabel}
                    </p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#00CDAC] text-[#01223F]">
                      <Megaphone className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold tracking-tight text-[#01223F] dark:text-white">
                    {t.compare.marketingTitle}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-slate-600 dark:text-white/70">
                    {t.compare.marketingBody}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {t.compare.marketingPoints.map((pt) => (
                      <li key={pt.title} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00CDAC]/20 text-[#017F80] dark:text-[#00CDAC]">
                          <Sparkles className="h-3 w-3" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#01223F] dark:text-white">{pt.title}</p>
                          <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-white/60">{pt.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 rounded-2xl bg-[#01223F] px-4 py-3 text-center text-[13px] font-semibold text-white dark:bg-white/10">
                  {t.compare.marketingPromise}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ───── 02 Flow ───── */}
        <section id="flow" className="scroll-mt-28 border-b border-slate-200/80 bg-[#F7F7F7] dark:border-white/10 dark:bg-[#02182B]">
          <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
            <SectionLabel index="02" label={t.flow.label} />
            <h2 className="mt-4 max-w-[20ch] text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#01223F] sm:text-5xl dark:text-white">{t.flow.title}</h2>
            <p className="mt-6 max-w-[40rem] text-[17px] leading-[1.7] text-slate-600 dark:text-slate-300">{t.flow.body}</p>
            <ol className="relative mt-14 grid grid-cols-1 gap-5 md:grid-cols-4">
              <div aria-hidden className="absolute left-[12%] right-[12%] top-6 hidden h-px bg-gradient-to-r from-transparent via-[#00CDAC]/60 to-transparent md:block" />
              {t.flow.steps.map((step, i) => (
                <li key={step.title} className="relative rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 dark:bg-[#01223F] dark:ring-white/10">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#01223F] font-mono text-sm font-semibold text-[#00CDAC] ring-4 ring-[#F7F7F7] dark:bg-[#00CDAC] dark:text-[#01223F] dark:ring-[#02182B]">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight text-[#01223F] dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ───── 03 Reach ───── */}
        <section id="reach" className="relative scroll-mt-28 overflow-hidden bg-[#01223F] text-white">
          <div aria-hidden className="absolute -left-24 top-0 h-96 w-96 rounded-full bg-[#00CDAC]/15 blur-3xl" />
          <div className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
            <SectionLabel index="03" label={t.reach.label} light />
            <h2 className="mt-4 max-w-[22ch] text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl">{t.reach.title}</h2>
            <p className="mt-6 max-w-[40rem] text-[17px] leading-[1.7] text-white/70">{t.reach.body}</p>
            <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
              {t.reach.points.map((point, i) => {
                const Icon = [Globe, ShieldCheck, Wallet][i];
                return (
                  <div key={point.title} className="rounded-3xl bg-white/[0.06] p-7 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/[0.1]">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00CDAC]/15"><Icon className="h-5 w-5 text-[#00CDAC]" strokeWidth={1.6} /></span>
                    <p className="mt-5 text-xl font-semibold tracking-tight">{point.title}</p>
                    <p className="mt-3 text-[15px] leading-relaxed text-white/70">{point.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ───── 04 Pricing ───── */}
        <section id="pricing" className="scroll-mt-28 border-b border-slate-200/80 dark:border-white/10">
          <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
            <SectionLabel index="04" label={t.pricing.label} />
            <h2 className="mt-4 max-w-[20ch] text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#01223F] sm:text-5xl dark:text-white">{t.pricing.title}</h2>
            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
              {t.pricing.plans.map((plan, i) => (
                <div key={plan.name} className={`relative rounded-3xl p-8 ring-1 ${i === 0 ? "bg-gradient-to-br from-[#01223F] to-[#017F80] text-white ring-[#00CDAC]/40 shadow-2xl shadow-[#00CDAC]/10" : "bg-white text-[#01223F] ring-slate-200 dark:bg-[#02182B] dark:text-white dark:ring-white/10"}`}>
                  {i === 0 && <span className="absolute right-6 top-6 rounded-full bg-[#00CDAC] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#01223F]">{t.pricing.badge}</span>}
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] opacity-70">{plan.name}</p>
                  <p className="mt-4 flex items-baseline gap-2"><span className="text-5xl font-semibold tracking-tight">{plan.price}</span><span className="text-sm opacity-70">{plan.unit}</span></p>
                  <ul className="mt-7 space-y-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-3 text-[15px]">
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${i === 0 ? "bg-[#00CDAC]" : "bg-[#00CDAC]/20"}`}><Check className={`h-3 w-3 ${i === 0 ? "text-[#01223F]" : "text-[#017F80] dark:text-[#00CDAC]"}`} /></span>
                        <span className="opacity-90">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ───── FAQ ───── */}
        <section className="border-b border-slate-200/80 bg-[#F7F7F7] dark:border-white/10 dark:bg-[#02182B]">
          <div className="mx-auto max-w-[820px] px-5 py-20 sm:px-8 sm:py-24">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#01223F] sm:text-4xl dark:text-white">{t.faq.title}</h2>
            <div className="mt-10 divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200/80 dark:divide-white/10 dark:bg-[#01223F] dark:ring-white/10">
              {t.faq.items.map((q) => (
                <details key={q.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-[16px] font-semibold text-[#01223F] dark:text-white">
                    {q.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{q.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ───── Final CTA ───── */}
        <section id="start" className="relative scroll-mt-28 overflow-hidden bg-gradient-to-br from-[#01223F] via-[#02304f] to-[#017F80] text-white">
          <div aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#00CDAC]/25 blur-3xl" />
          <div className="relative mx-auto max-w-[900px] px-5 py-24 text-center sm:px-8 sm:py-32">
            <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-6xl">{t.start.title}</h2>
            <p className="mx-auto mt-6 max-w-[34rem] text-lg leading-relaxed text-white/75">{t.start.body}</p>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm text-white/80">
              {t.start.bullets.map((b) => (
                <li key={b} className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[#00CDAC]" />{b}</li>
              ))}
            </ul>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
              <Link href={CTA_HREF} className={PRIMARY_BTN}>
                {t.start.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/for-facilitators" className="text-sm font-semibold text-white/75 transition hover:text-white">{t.start.secondary}</Link>
            </div>
          </div>
        </section>
      </article>
    </Layout>
  );
}

type Mock = typeof de.mock;

const de = {
  meta: "ORIVE dezk — der Arbeitsraum für Facilitators: Workspace, Angebote, Termine, Gäste, Intake und Stripe-Auszahlung an einem Ort.",
  hero: {
    title: "Dein Betrieb. Ein Raum.",
    lede: "dezk ist der Facilitator-Arbeitsplatz auf ORIVE — Angebote führen, Termine setzen, Gäste und Intake sehen, Auszahlung über Stripe. Ohne monatliche Fixgebühr.",
    cta: "dezk öffnen",
    secondary: "So arbeitet dezk",
    trust: ["0 % Provision", "Kostenlos starten", "Auszahlung via Stripe"],
  },
  mock: {
    today: "Heute",
    greeting: "Guten Morgen, Mira",
    kpis: [
      { value: "3", label: "Sessions" },
      { value: "17", label: "Gäste" },
      { value: "2", label: "Neu" },
    ],
    sessions: [
      { time: "09:00", dur: "90 min", title: "Breathwork Morgenkreis", place: "Studio Mitte", spots: "8/10" },
      { time: "14:00", dur: "60 min", title: "1:1 Somatic Session", place: "Online", spots: "1/1" },
      { time: "19:00", dur: "120 min", title: "Kakao & Klang", place: "Studio Mitte", spots: "6/12" },
    ],
    payoutLabel: "Auszahlung",
    newBooking: "Neue Buchung · Breathwork",
    cols: ["Prep", "Läuft", "Fertig"],
    guests: ["Anna K.", "Jonas M.", "Lena S."],
    offerTitle: "Breathwork Retreat",
    live: "Live",
    disclaimer: "Beispielansicht mit Demo-Daten.",
  },
  stats: [
    { value: "0 %", label: "Provision auf ORIVE-Buchungen" },
    { value: "10", label: "Buchungen/Monat gratis" },
    { value: "1", label: "Ort für deinen ganzen Betrieb" },
    { value: "0 €", label: "monatliche Fixgebühr" },
  ],
  operate: {
    label: "Der Raum",
    title: "Alles, was den Tag trägt — an einem Ort.",
    body: "Kein Flickenteppich aus Tabellen, DMs und Zahlungslinks. dezk hält Angebot, Kalender, Suchende und Zahlung in einem klaren Betrieb.",
    items: {
      calendar: { title: "Heute & Kalender", detail: "Was läuft, was kommt, wo Kapazität frei ist — ohne zwischen Tools zu springen." },
      workspace: { title: "Workspace", detail: "Kanban, Boards und Timer — Prep und Follow-ups im selben Raum wie Termine und Angebote." },
      offers: { title: "Angebote & Termine", detail: "Formate anlegen, Daten veröffentlichen, Storno und Kapazität steuern." },
      guests: { title: "Gäste & Intake", detail: "Wer kommt, was sie mitbringen, was du vor der Session wissen musst." },
      pay: { title: "Zahlung & Stripe", detail: "Bei ORIVE-Buchungen zahlt der Gast über Stripe — Auszahlung landet bei dir." },
    },
  },
  compare: {
    kicker: "Zentral orchestriert · Von ORIVE vermarktet",
    title: "Deine Tools bleiben. dezk orchestriert sie. ORIVE bringt die Gäste.",
    body: "Du musst nichts aufgeben, womit du längst gerne arbeitest. dezk bindet deine bestehenden Tools zentral an, hält Termine, Gäste und Zahlungen synchron — und ORIVE kümmert sich um die Vermarktung deiner Angebote.",
    beforeLabel: "Deine Tools",
    connectedTag: "Angebunden",
    beforeSub: "Was du heute schon nutzt — zentral verbunden statt verstreut.",
    tools: [
      { name: "Google Calendar & iCal", role: "Termine & freie Plätze synchron" },
      { name: "WhatsApp & E-Mail", role: "Erinnerungen & Gäste-Kontakt" },
      { name: "Stripe", role: "Zahlung & direkte Auszahlung" },
      { name: "Zoom & Online-Links", role: "Automatisch bei Online-Sessions" },
      { name: "Notizen & Boards", role: "Session-Prep & Intake-Daten" },
      { name: "Website & Social Bio", role: "Ein direkter Buchungslink" },
    ],
    hubLabel: "Zentraler Hub",
    hubBody: "Ein Arbeitsraum, der alles zusammenführt und im Hintergrund sauber orchestriert.",
    after: [
      "Termine & Kapazität zentral gesteuert",
      "Gäste, Intake & Kommunikation an einem Ort",
      "Zahlung & Auszahlung automatisch verbunden",
      "Keine doppelte Pflege mehr",
    ],
    hubFooter: "Einmal anbinden — dein gesamter Betrieb läuft aus einem Raum.",
    marketingLabel: "Vermarktung durch ORIVE",
    marketingTitle: "ORIVE kümmert sich um die Vermarktung.",
    marketingBody: "Während du deine Sessions vorbereitest und hältst, sorgt ORIVE dafür, dass passende Suchende dich finden und direkt buchen.",
    marketingPoints: [
      { title: "Europaweiter Marktplatz", detail: "Sichtbar nach Stadt, Praxis, Datum und Thema — weit über dein eigenes Netzwerk hinaus." },
      { title: "Gezielte Nachfrage", detail: "ORIVE bringt aktive Suchende auf dein Profil, ohne dass du Ads schalten musst." },
      { title: "Direkt buchbar", detail: "Von der ersten Entdeckung bis zur bezahlten Buchung in einem nahtlosen Fluss." },
    ],
    marketingPromise: "Du hältst den Raum. ORIVE füllt ihn.",
  },
  flow: {
    label: "Ablauf",
    title: "Vom Angebot zur Auszahlung.",
    body: "Vier Schritte. Kein CRM. Kein zweites Backend. Der Alltag eines Facilitators — verdichtet.",
    steps: [
      { title: "Angebot anlegen", detail: "Breathwork, Yoga, 1:1, Retreat — klar benannt, mit Dauer und Preis." },
      { title: "Termin setzen", detail: "Datum, Ort oder Online, Kapazität. Sichtbar für Suchende auf dem Marktplatz." },
      { title: "Gäste begleiten", detail: "Buchungen, Intake und Profil auf einen Blick — vor und nach der Session." },
      { title: "Auszahlung erhalten", detail: "Stripe Connect für ORIVE-Buchungen. Transparent, ohne Abo-Druck." },
    ],
  },
  reach: {
    label: "Reichweite",
    title: "Gebaut für den europaweiten Marktplatz.",
    body: "dezk ist nicht nur Verwaltung — es ist der Ort, an dem dein Profil Nachfrage trifft. Ein Arbeitsraum, der mit dem ORIVE-Marktplatz zusammenhängt.",
    points: [
      { title: "Europa", detail: "Suchende finden dich über Stadt, Praxis und Termin — nicht nur über dein Netzwerk." },
      { title: "Klarheit", detail: "Ein Profil, sichtbare Termine, verbindliche Buchung. Weniger Hin und Her." },
      { title: "0 € Start", detail: "Bis 10 Buchungen/Monat gratis bei 0 % Provision. Danach optional 29 €/Monat Pro." },
    ],
  },
  pricing: {
    label: "Preis",
    title: "Fair. Transparent. Ohne Abo-Druck.",
    badge: "Start",
    plans: [
      { name: "Free", price: "0 €", unit: "/ Monat", features: ["Bis 10 Buchungen/Monat", "0 % Provision", "Workspace, Kalender, Gäste & Intake", "Stripe-Auszahlung"] },
      { name: "Pro", price: "29 €", unit: "/ Monat · optional", features: ["Wenn dein Betrieb wächst", "Mehr als 10 Buchungen/Monat", "0 % Provision", "Jederzeit wechselbar"] },
    ],
  },
  faq: {
    title: "Häufige Fragen",
    items: [
      { q: "Was kostet dezk?", a: "Du startest kostenlos. Bis 10 Buchungen pro Monat zahlst du nichts und ORIVE nimmt 0 % Provision. Danach kannst du optional zu Pro für 29 €/Monat wechseln." },
      { q: "Wie bekomme ich mein Geld?", a: "Bei ORIVE-Buchungen zahlt der Gast über Stripe. Du verbindest Stripe Connect und erhältst die Auszahlung direkt auf dein Konto." },
      { q: "Kann ich meine bestehenden Tools weiter nutzen?", a: "Ja. Genau dafür ist dezk gebaut: Kalender, Stripe, WhatsApp, E-Mail und Online-Links werden zentral angebunden und orchestriert — während ORIVE deine Angebote vermarktet." },
      { q: "Werde ich auf dem Marktplatz gefunden?", a: "Ja. Dein Profil und deine Termine sind für Suchende sichtbar — nach Stadt, Praxis und Datum." },
    ],
  },
  start: {
    label: "Start",
    title: "Heute öffnen. Morgen führen.",
    body: "Claim dein Profil, verbinde Stripe, setze den ersten Termin. dezk ist bereit, wenn du es bist.",
    bullets: ["Kostenlos starten — kein Abo", "Stripe für ORIVE-Buchungen", "Direkt in den Arbeitsraum"],
    cta: "Kostenlos starten",
    secondary: "Mehr für Facilitators →",
  },
};

const en: typeof de = {
  meta: "ORIVE dezk — the facilitator workspace: boards, offerings, dates, guests, intake, and Stripe payout in one place.",
  hero: {
    title: "Your practice. One room.",
    lede: "dezk is the facilitator workspace on ORIVE — run offerings, set dates, see guests and intake, get paid through Stripe. No monthly fixed fee.",
    cta: "Open dezk",
    secondary: "How dezk works",
    trust: ["0% commission", "Start free", "Payouts via Stripe"],
  },
  mock: {
    today: "Today",
    greeting: "Good morning, Mira",
    kpis: [
      { value: "3", label: "Sessions" },
      { value: "17", label: "Guests" },
      { value: "2", label: "New" },
    ],
    sessions: [
      { time: "09:00", dur: "90 min", title: "Breathwork morning circle", place: "Studio Central", spots: "8/10" },
      { time: "14:00", dur: "60 min", title: "1:1 somatic session", place: "Online", spots: "1/1" },
      { time: "19:00", dur: "120 min", title: "Cacao & sound", place: "Studio Central", spots: "6/12" },
    ],
    payoutLabel: "Payout",
    newBooking: "New booking · Breathwork",
    cols: ["Prep", "Doing", "Done"],
    guests: ["Anna K.", "Jonas M.", "Lena S."],
    offerTitle: "Breathwork retreat",
    live: "Live",
    disclaimer: "Sample view with demo data.",
  },
  stats: [
    { value: "0%", label: "commission on ORIVE bookings" },
    { value: "10", label: "bookings/month free" },
    { value: "1", label: "place for your whole practice" },
    { value: "€0", label: "monthly fixed fee" },
  ],
  operate: {
    label: "The room",
    title: "Everything that carries the day — in one place.",
    body: "No patchwork of spreadsheets, DMs, and payment links. dezk keeps offerings, calendar, seekers, and payout in one clear operation.",
    items: {
      calendar: { title: "Today & calendar", detail: "What’s live, what’s next, where capacity is open — without jumping between tools." },
      workspace: { title: "Workspace", detail: "Kanban, boards, and timer — prep and follow-ups in the same room as dates and offerings." },
      offers: { title: "Offerings & dates", detail: "Create formats, publish dates, manage capacity and cancellation." },
      guests: { title: "Guests & intake", detail: "Who’s coming, what they bring, what you need before the session." },
      pay: { title: "Payment & Stripe", detail: "On ORIVE bookings, guests pay through Stripe — payout lands with you." },
    },
  },
  compare: {
    kicker: "Centrally orchestrated · Marketed by ORIVE",
    title: "Keep your tools. dezk orchestrates them. ORIVE brings the guests.",
    body: "You don’t have to throw away what already works for you. dezk connects your existing tools in one hub, keeps dates, guests, and payouts in sync — and ORIVE takes care of marketing your offerings.",
    beforeLabel: "Your tools",
    connectedTag: "Connected",
    beforeSub: "What you already use every day — unified instead of scattered.",
    tools: [
      { name: "Google Calendar & iCal", role: "Dates & availability in sync" },
      { name: "WhatsApp & Email", role: "Reminders & guest communication" },
      { name: "Stripe", role: "Checkout & direct payouts" },
      { name: "Zoom & Online links", role: "Automatic for online sessions" },
      { name: "Notes & Boards", role: "Session prep & intake details" },
      { name: "Website & Social bio", role: "One direct booking link" },
    ],
    hubLabel: "Central hub",
    hubBody: "One workspace that brings everything together and orchestrates it cleanly in the background.",
    after: [
      "Dates & capacity managed centrally",
      "Guests, intake & messages in one place",
      "Payments & payouts connected automatically",
      "No more double entry",
    ],
    hubFooter: "Connect once — your entire practice runs from one room.",
    marketingLabel: "Marketed by ORIVE",
    marketingTitle: "ORIVE handles the marketing.",
    marketingBody: "While you prepare and hold your sessions, ORIVE makes sure the right seekers discover your work and book directly.",
    marketingPoints: [
      { title: "Europe-wide marketplace", detail: "Found by city, practice, date, and topic — far beyond your own network." },
      { title: "Targeted demand", detail: "ORIVE brings active seekers to your profile without you running ads." },
      { title: "Instant booking", detail: "From first discovery to paid booking in one seamless flow." },
    ],
    marketingPromise: "You hold the space. ORIVE fills it.",
  },
  flow: {
    label: "Flow",
    title: "From offering to payout.",
    body: "Four steps. No CRM. No second backend. The facilitator’s day — distilled.",
    steps: [
      { title: "Create an offering", detail: "Breathwork, yoga, 1:1, retreat — clearly named, with duration and price." },
      { title: "Set a date", detail: "Time, place or online, capacity. Visible to seekers on the marketplace." },
      { title: "Host your guests", detail: "Bookings, intake, and profile at a glance — before and after the session." },
      { title: "Receive payout", detail: "Stripe Connect for ORIVE bookings. Transparent, without subscription pressure." },
    ],
  },
  reach: {
    label: "Reach",
    title: "Built for the Europe-wide marketplace.",
    body: "dezk is not only operations — it’s where your profile meets demand. A workspace wired into the ORIVE marketplace.",
    points: [
      { title: "Europe", detail: "Seekers find you by city, practice, and date — not only through your network." },
      { title: "Clarity", detail: "One profile, visible dates, binding booking. Less back-and-forth." },
      { title: "€0 to start", detail: "Up to 10 bookings/month free at 0% commission. Then optional €29/month Pro." },
    ],
  },
  pricing: {
    label: "Pricing",
    title: "Fair. Transparent. No subscription pressure.",
    badge: "Start",
    plans: [
      { name: "Free", price: "€0", unit: "/ month", features: ["Up to 10 bookings/month", "0% commission", "Workspace, calendar, guests & intake", "Stripe payout"] },
      { name: "Pro", price: "€29", unit: "/ month · optional", features: ["When your practice grows", "More than 10 bookings/month", "0% commission", "Switch any time"] },
    ],
  },
  faq: {
    title: "Frequently asked questions",
    items: [
      { q: "What does dezk cost?", a: "You start free. Up to 10 bookings per month cost nothing and ORIVE takes 0% commission. After that you can optionally switch to Pro for €29/month." },
      { q: "How do I get paid?", a: "On ORIVE bookings, guests pay through Stripe. You connect Stripe Connect and receive the payout directly to your account." },
      { q: "Can I keep using my existing tools?", a: "Yes. That’s exactly what dezk is built for: calendars, Stripe, WhatsApp, email, and online links are connected and orchestrated centrally — while ORIVE markets your offerings." },
      { q: "Will I be found on the marketplace?", a: "Yes. Your profile and dates are visible to seekers — by city, practice, and date." },
    ],
  },
  start: {
    label: "Start",
    title: "Open today. Run tomorrow.",
    body: "Claim your profile, connect Stripe, publish the first date. dezk is ready when you are.",
    bullets: ["Start free — no subscription", "Stripe for ORIVE bookings", "Straight into the workspace"],
    cta: "Get started free",
    secondary: "More for facilitators →",
  },
};
