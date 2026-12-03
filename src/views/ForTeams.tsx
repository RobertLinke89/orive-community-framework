"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  FileCheck2,
  Globe2,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

export default function ForTeams() {
  const { copy } = useLanguage();
  const [company, setCompany] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [teamSize, setTeamSize] = useState("10–25");
  const [format, setFormat] = useState("Team-Session (90 Min.)");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refId, setRefId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/teams/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          name,
          email,
          teamSize,
          format,
          city,
          notes,
          lang: copy("de", "en"),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || copy("Bitte prüfe deine Eingaben.", "Please check your details."));
        return;
      }
      setRefId(data.refId);
    } catch {
      setError(copy("Verbindungsfehler – bitte versuche es erneut.", "Connection error – please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const packages = [
    {
      icon: Users,
      featured: false,
      tag: copy("Im Büro, vor Ort oder Remote", "At your office, on-site or remote"),
      title: copy("Team-Session (90 Min.)", "Team Session (90 min)"),
      price: copy("ab 490 €", "from €490"),
      sub: copy("zzgl. MwSt. · 8–30 Personen", "excl. VAT · 8–30 people"),
      bullets: [
        copy("Breathwork, Eisbaden, Sound Bath, Yoga oder Stress-Reset", "Breathwork, ice bathing, sound bath, yoga or stress reset"),
        copy("Kuratierte Facilitators direkt an eurem Standort", "Curated facilitators directly at your location"),
        copy("Schlüsselfertige Organisation & eine Sammelrechnung", "Turnkey coordination & a single invoice"),
      ],
    },
    {
      icon: Compass,
      featured: true,
      tag: copy("Meistgewählt · 1–3 Tage · Europaweit", "Most popular · 1–3 days · Europe-wide"),
      title: copy("Team-Offsite & Leadership-Retreat", "Team Offsite & Leadership Retreat"),
      price: copy("ab 2.900 €", "from €2,900"),
      sub: copy("zzgl. MwSt. · maßgeschneidertes Programm", "excl. VAT · tailored program"),
      bullets: [
        copy("Ausgewogene Dramaturgie aus Fokus, Regeneration & Team-Verbindung", "Balanced flow of focus, recovery & genuine team connection"),
        copy("Facilitator-Matching + geprüfte Location-Empfehlungen in DACH & EU", "Facilitator matching + curated venues across Europe"),
        copy("Persönliche Programm-Begleitung durch das ORIVE-Team", "Dedicated program coordination by the ORIVE team"),
      ],
    },
    {
      icon: HeartHandshake,
      featured: false,
      tag: copy("Laufendes Corporate Benefit", "Ongoing corporate benefit"),
      title: copy("ORIVE Mitarbeiter-Guthaben", "ORIVE Employee Credits"),
      price: copy("ab 25 €", "from €25"),
      sub: copy("pro Mitarbeitenden / Monat", "per employee / month"),
      bullets: [
        copy("Einlösbar bei über 27.354 Facilitators in 32 Ländern Europas", "Redeemable with 27,354+ facilitators across 32 European countries"),
        copy("Frei nutzbar für Schlaf, Stressabbau, Bewegung & Regeneration", "Flexible for sleep, stress relief, movement & recovery"),
        copy("Eine monatliche Sammelrechnung – minimaler HR-Aufwand", "One consolidated monthly invoice – minimal HR effort"),
      ],
    },
  ];

  const experiences = [
    {
      src: "/facilitators/motif-breath.jpg?v=real1",
      kicker: copy("Fokus & Stressregulation", "Focus & stress regulation"),
      title: copy("Breathwork & Nervensystem-Reset", "Breathwork & nervous system reset"),
      body: copy(
        "In 60 bis 90 Minuten spürbar aus dem Dauer-Alarm zurück in Ruhe, Klarheit und Entscheidungsfähigkeit.",
        "Move noticeably from chronic stress back to calm, clarity, and sharp decision-making in 60–90 minutes."
      ),
    },
    {
      src: "/facilitators/motif-cold.jpg?v=real1",
      kicker: copy("Resilienz & Energie", "Resilience & energy"),
      title: copy("Kältetraining & Eisbaden", "Cold exposure & ice bathing"),
      body: copy(
        "Professionell angeleitetes Kältetraining für Teams: Ruhe unter Druck trainieren und gemeinsam Grenzen erweitern.",
        "Professionally guided cold immersion for teams: stay calm under pressure and build shared resilience."
      ),
    },
    {
      src: "/facilitators/motif-sound.jpg?v=real1",
      kicker: copy("Tiefenregeneration", "Deep recovery"),
      title: copy("Sound Healing & Klangbäder", "Sound healing & sound baths"),
      body: copy(
        "Ideal nach intensiven Projekt-Sprints oder Quartalsabschlüssen — tiefgehende Entspannung ohne Vorwissen.",
        "Ideal after intense project sprints or quarter-end pushes — effortless deep recovery for everyone."
      ),
    },
    {
      src: "/facilitators/motif-format-retreat.jpg?v=real1",
      kicker: copy("Offsites & Leadership", "Offsites & leadership"),
      title: copy("Natur-Retreats & Team-Tage", "Nature retreats & team offsites"),
      body: copy(
        "Raus aus dem Konferenzraum: echte Gespräche, Bewegung und Erdung an inspirierenden Orten in ganz Europa.",
        "Step out of the conference room: real conversations, movement, and grounding in inspiring European venues."
      ),
    },
  ];

  const pillars = [
    {
      icon: Sparkles,
      title: copy("Wirkung statt Folien-Vortrag", "Real impact instead of slide decks"),
      body: copy(
        "Körperorientierte Formate regulieren Stress direkt im Nervensystem — spürbar ab der ersten Session, nicht erst nach Wochen.",
        "Somatic practices regulate stress directly in the nervous system — felt from the very first session."
      ),
    },
    {
      icon: Clock,
      title: copy("Null Orga-Aufwand für People & HR", "Zero coordination overhead for HR"),
      body: copy(
        "Ein kurzes Briefing genügt. Wir übernehmen Kuratierung, Facilitator-Briefing, Terminabstimmung und Abrechnung.",
        "One short brief is enough. We handle curation, facilitator briefing, scheduling, and invoicing."
      ),
    },
    {
      icon: Globe2,
      title: copy("Lokal & europaweit skalierbar", "Local & scalable across Europe"),
      body: copy(
        "Mit über 27.354 Facilitators in 32 Ländern begleiten wir Standorte in Berlin, München, Zürich oder Wien ebenso wie Remote-Teams.",
        "With 27,354+ facilitators across 32 countries, we serve local offices in Berlin, Munich, Zurich or Vienna as well as distributed teams."
      ),
    },
    {
      icon: FileCheck2,
      title: copy("Klare Festpreise auf Rechnung", "Clear fixed pricing on invoice"),
      body: copy(
        "Transparente Angebote ohne versteckte Gebühren, 14 Tage Zahlungsziel und saubere Sammelrechnung für Buchhaltung & Einkauf.",
        "Transparent proposals with no hidden fees, 14-day payment terms, and clean consolidated invoicing for finance."
      ),
    },
  ];

  const faqs = [
    {
      q: copy("Wie läuft die Abrechnung für Unternehmen ab?", "How does invoicing work for companies?"),
      a: copy(
        "Ihr erhaltet eine ordentliche Sammelrechnung mit ausgewiesener MwSt. direkt auf euer Unternehmen (Zahlungsziel 14 Tage) — kein Einsammeln einzelner Quittungen oder privater Auslagen.",
        "You receive a single consolidated invoice with VAT addressed to your company (14-day payment terms) — no chasing individual receipts or employee reimbursements."
      ),
    },
    {
      q: copy("Funktioniert das auch für hybride oder verteilte Teams?", "Does this work for hybrid or distributed teams?"),
      a: copy(
        "Ja. Alle Team-Sessions können vor Ort an einem oder mehreren Standorten in Europa oder als interaktive Live-Online-Session durchgeführt werden. Das Mitarbeiter-Guthaben lässt sich flexibel lokal vor Ort in 32 Ländern einsetzen.",
        "Yes. Team sessions can run on-site across European offices or as interactive live online sessions. Employee credits can be redeemed flexibly locally across 32 countries."
      ),
    },
    {
      q: copy("Wie kurzfristig können wir eine Session oder ein Offsite buchen?", "How quickly can we book a session or offsite?"),
      a: copy(
        "Ihr erhaltet innerhalb von 24 Stunden 2–3 konkrete Vorschläge. Einzelne Team-Sessions sind meist innerhalb von 5–7 Werktagen realisierbar, mehrtägige Offsites idealerweise mit 2–4 Wochen Vorlauf.",
        "You receive 2–3 curated proposals within 24 hours. Single team sessions can usually happen within 5–7 business days; multi-day offsites ideally with 2–4 weeks lead time."
      ),
    },
    {
      q: copy("Sind Vorerfahrungen im Team nötig?", "Does our team need prior experience?"),
      a: copy(
        "Nein. Alle Formate werden so kuratiert und moderiert, dass sie bodenständig, inklusiv und auch für Skeptiker oder Erstteilnehmende angenehm zugänglich sind — professionell, warm und frei von Esoterik-Klischees.",
        "Not at all. Every format is curated and facilitated to feel grounded, inclusive, and welcoming even for first-timers or skeptics — professional, warm, and free of clichés."
      ),
    },
  ];

  return (
    <Layout>
      {/* 1. HERO */}
      <section className="relative w-full overflow-hidden border-b border-slate-200/90 dark:border-white/10 -mt-16 pt-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/facilitators/motif-format-group.jpg?v=real1"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/88 via-white/92 to-[#F8FAFC] dark:from-[#01182E]/88 dark:via-[#01223F]/90 dark:to-[#011B33]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(0,205,172,0.14),transparent_65%)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-8 sm:pb-24 sm:pt-24">
          <div className="mb-5 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#00CDAC]/45 bg-[#00CDAC]/[0.08] px-4 py-1.5 text-xs font-semibold tracking-tight text-[#017F80] backdrop-blur-md dark:border-[#00CDAC]/50 dark:text-[#00CDAC]">
              <Building2 className="h-3.5 w-3.5" />
              {copy("ORIVE für Unternehmen · Corporate Wellbeing", "ORIVE for Companies · Corporate Wellbeing")}
            </span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight text-[#01223F] dark:text-white sm:text-5xl lg:text-6xl">
            {copy("Leistungsfähige, klare Teams – ", "High-performing, clear-headed teams – ")}
            <span className="bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-transparent">
              {copy("durch echte Regeneration.", "through real recovery.")}
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-white/75 sm:text-lg">
            {copy(
              "Kuratierte Breathwork-, Eisbaden-, Sound- und Yoga-Formate, Leadership-Offsites und flexible Mitarbeiter-Guthaben über Europas größtes Facilitator-Netzwerk. Bodenständig, planbar und einfach auf Rechnung.",
              "Curated breathwork, ice bathing, sound and yoga sessions, leadership offsites and flexible employee credits across Europe's largest facilitator network. Grounded, reliable and simply on invoice."
            )}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#anfrage"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] px-6 text-sm font-bold text-white shadow-sm shadow-[#00CDAC]/25 transition hover:brightness-105"
            >
              {copy("Angebot in 24 Std. anfragen", "Request proposal in 24h")}
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#formate"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-6 text-sm font-semibold text-[#01223F] transition hover:border-[#00CDAC] dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              {copy("Formate & Preise ansehen", "View formats & pricing")}
            </a>
          </div>

          {/* Executive Proof Bar */}
          <div className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-white/85 px-4 py-6 backdrop-blur-md dark:border-white/10 dark:bg-[#021222]/80 sm:grid-cols-4 sm:gap-6 sm:px-8">
            <div>
              <div className="text-2xl font-extrabold text-[#01223F] dark:text-white sm:text-3xl">27.354+</div>
              <div className="mt-1 text-xs text-slate-600 dark:text-white/60">
                {copy("Facilitators in Europa", "Facilitators across Europe")}
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#00CDAC] sm:text-3xl">32</div>
              <div className="mt-1 text-xs text-slate-600 dark:text-white/60">
                {copy("Länder · Vor Ort & Remote", "Countries · On-site & remote")}
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#01223F] dark:text-white sm:text-3xl">&lt; 24 h</div>
              <div className="mt-1 text-xs text-slate-600 dark:text-white/60">
                {copy("Kuratierte Vorschläge", "Curated proposals")}
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#01223F] dark:text-white sm:text-3xl">1</div>
              <div className="mt-1 text-xs text-slate-600 dark:text-white/60">
                {copy("Sammelrechnung · HR-konform", "Single invoice · HR-ready")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHY ORIVE FOR COMPANIES */}
      <section className="border-b border-slate-200/80 bg-white py-20 dark:border-white/10 dark:bg-[#021222] sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
              {copy("WARUM ORIVE", "WHY ORIVE")}
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-4xl">
              {copy(
                "Nachhaltige Performance entsteht, wenn Menschen wirklich abschalten können.",
                "Sustainable performance happens when people can genuinely recover."
              )}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-white/65">
              {copy(
                "Hoher Takt, permanente Erreichbarkeit und KI-getriebener Wandel fordern Teams mental wie körperlich. ORIVE verbindet unternehmerische Verlässlichkeit mit echten, menschlichen Formaten — jenseits von generischen Obstkörben oder trockenen PowerPoint-Seminaren.",
                "Fast cycles, constant connectivity, and rapid change stretch teams mentally and physically. ORIVE combines business reliability with genuine human experiences — far beyond fruit baskets or dry slide workshops."
              )}
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-6 dark:border-white/10 dark:bg-[#011B33]"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00CDAC]/15 text-[#00A88E]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#01223F] dark:text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-white/65">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. REAL-PHOTO EXPERIENCE SHOWCASE */}
      <section className="border-b border-slate-200/80 bg-[#F8FAFC] py-20 dark:border-white/10 dark:bg-[#011B33] sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                {copy("ERLEBNISSE MIT WIRKUNG", "HIGH-IMPACT FORMATS")}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-4xl">
                {copy("Praxiserprobte Formate, die Teams wirklich bewegen.", "Proven practices that genuinely move teams.")}
              </h2>
            </div>
            <a
              href="#anfrage"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#017F80] hover:underline dark:text-[#00CDAC]"
            >
              {copy("Individuelles Programm anfragen", "Request a custom program")}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {experiences.map((exp) => (
              <article
                key={exp.title}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#021222]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-[#011B33]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={exp.src}
                    alt={exp.title}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#017F80] dark:text-[#00CDAC]">
                    {exp.kicker}
                  </p>
                  <h3 className="mt-2 text-base font-bold text-[#01223F] dark:text-white">{exp.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-white/65">{exp.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PACKAGES / PRICING */}
      <section id="formate" className="scroll-mt-20 border-b border-slate-200/80 bg-white py-20 dark:border-white/10 dark:bg-[#021222] sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
              {copy("MODELLE & PREISE", "FORMATS & PRICING")}
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-4xl">
              {copy("Drei klare Wege für euer Unternehmen", "Three clear ways to work with ORIVE")}
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-white/65 sm:text-base">
              {copy(
                "Vom einmaligen Team-Impuls bis zum laufenden Wellbeing-Benefit — alle Pakete sind flexibel kombinierbar.",
                "From a single team reset to an ongoing wellbeing benefit — all packages can be combined flexibly."
              )}
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {packages.map((pkg) => {
              const Icon = pkg.icon;
              return (
                <div
                  key={pkg.title}
                  className={
                    pkg.featured
                      ? "flex flex-col justify-between rounded-3xl border-2 border-[#00CDAC] bg-gradient-to-b from-[#EBF7F5]/60 to-white p-7 shadow-lg shadow-[#00CDAC]/10 dark:from-[#012847] dark:to-[#011B33]"
                      : "flex flex-col justify-between rounded-3xl border border-slate-200 bg-[#F8FAFC] p-7 dark:border-white/10 dark:bg-[#011B33]"
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00CDAC]/15 text-[#00A88E]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#017F80] dark:text-[#00CDAC]">
                        {pkg.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-[#01223F] dark:text-white">{pkg.title}</h3>
                    <div className="mt-2">
                      <span className="text-3xl font-extrabold text-[#01223F] dark:text-white">{pkg.price}</span>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{pkg.sub}</p>
                    </div>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      {pkg.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00A88E]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <a
                    href="#anfrage"
                    onClick={() => setFormat(pkg.title)}
                    className={
                      pkg.featured
                        ? "mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-sm font-bold text-white shadow-sm transition hover:brightness-105"
                        : "mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-[#01223F] transition hover:border-[#00CDAC] hover:text-[#017F80] dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:text-[#00CDAC]"
                    }
                  >
                    {copy("Dieses Format anfragen", "Inquire about this format")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (3 STEPS) */}
      <section className="border-b border-slate-200/80 bg-[#F8FAFC] py-16 dark:border-white/10 dark:bg-[#011B33] sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
              {copy("SO LÄUFT ES AB", "HOW IT WORKS")}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-3xl">
              {copy("In drei Schritten von der Idee zur fertigen Session", "From brief to session in three simple steps")}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: copy("Kurzes Briefing (2 Min.)", "Short brief (2 min)"),
                body: copy(
                  "Ihr nennt uns Teamgröße, Ort, groben Zeitraum und euer Ziel — Fokus, Regeneration, Teambuilding oder laufendes Benefit.",
                  "Share your team size, location, timeframe, and goal — focus, recovery, team bonding, or ongoing benefit."
                ),
              },
              {
                step: "02",
                title: copy("2–3 Vorschläge in 24 Std.", "2–3 proposals within 24h"),
                body: copy(
                  "Unser Team wählt die passendsten Facilitators aus über 27.354 Profilen aus und sendet euch ein klares Festpreisangebot.",
                  "Our team curates the best-fit facilitators from 27,354+ profiles and sends you a transparent fixed-price proposal."
                ),
              },
              {
                step: "03",
                title: copy("Durchführung & 1 Rechnung", "Delivery & 1 invoice"),
                body: copy(
                  "Wir koordinieren Ablauf und Details mit dem Facilitator. Nach der Durchführung erhaltet ihr eine saubere Unternehmensrechnung.",
                  "We handle coordination and logistics with the facilitator. Afterwards, you receive one clean corporate invoice."
                ),
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-white/10 dark:bg-[#021222]"
              >
                <span className="text-xs font-bold tracking-[0.2em] text-[#00CDAC]">{s.step}</span>
                <h3 className="mt-3 text-lg font-bold text-[#01223F] dark:text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-white/65">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="border-b border-slate-200/80 bg-white py-16 dark:border-white/10 dark:bg-[#021222] sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
            FAQ
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-3xl">
            {copy("Häufige Fragen von HR, People & Geschäftsführung", "Common questions from HR, People & Leadership")}
          </h2>

          <div className="mt-8 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] dark:divide-white/10 dark:border-white/10 dark:bg-[#011B33]">
            {faqs.map((item) => (
              <details key={item.q} className="group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#01223F] dark:text-white sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 group-open:text-[#00CDAC]" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-white/70">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INQUIRY SECTION (2-COLUMN EXECUTIVE LAYOUT) */}
      <section id="anfrage" className="scroll-mt-20 bg-[#F8FAFC] py-20 dark:bg-[#011B33] sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            {/* Left: Trust & Direct Promise */}
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                {copy("UNVERBINDLICHE ANFRAGE", "NO-OBLIGATION INQUIRY")}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-4xl">
                {copy("Lasst uns das passende Format für euer Team finden.", "Let's design the right format for your team.")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-white/70 sm:text-base">
                {copy(
                  "Ihr erhaltet innerhalb von 24 Stunden 2–3 konkrete Facilitator- und Programmvorschläge inklusive transparentem Festpreisangebot — persönlich kuratiert von unserem Team.",
                  "Receive 2–3 tailored facilitator and program proposals with transparent fixed pricing within 24 hours — personally curated by our team."
                )}
              </p>

              <ul className="mt-8 space-y-3.5 text-sm text-slate-700 dark:text-white/80">
                {[
                  copy("100 % unverbindlich & kostenloses Erstkonzept", "100% non-binding & complimentary initial concept"),
                  copy("Geprüfte Facilitators in DACH & 32 Ländern Europas", "Vetted facilitators across DACH & 32 European countries"),
                  copy("Ordentliche Sammelrechnung · 14 Tage Zahlungsziel", "Consolidated corporate invoice · 14-day payment terms"),
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00CDAC]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Form Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-[#021222] sm:p-10 lg:col-span-7">
              {refId ? (
                <div className="flex items-start gap-3 rounded-2xl border border-[#00CDAC]/30 bg-[#EBF7F5] p-5 dark:bg-[#00CDAC]/10">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00A88E]" />
                  <div className="text-sm text-[#01223F] dark:text-white">
                    <p className="font-bold">{copy("Vielen Dank für eure Anfrage!", "Thank you for your inquiry!")}</p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {copy(
                        `Referenz: ${refId}. Wir melden uns innerhalb von 24 Stunden mit passenden Vorschlägen.`,
                        `Reference: ${refId}. We will get back to you within 24 hours with tailored proposals.`
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Unternehmen *", "Company *")}
                      </label>
                      <input
                        type="text"
                        required
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Acme GmbH"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Ansprechpartner", "Contact person")}
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={copy("Max Mustermann", "Jane Doe")}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Geschäftliche E-Mail *", "Work email *")}
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="people@unternehmen.de"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Stadt / Region", "City / region")}
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={copy("z. B. Berlin, München, Zürich, Remote", "e.g. Berlin, Munich, Zurich, Remote")}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Format", "Format")}
                      </label>
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-[#011B33] dark:text-white"
                      >
                        <option value="Team-Session (90 Min.)">{copy("Team-Session (90 Min.)", "Team Session (90 min)")}</option>
                        <option value="Team-Offsite & Leadership-Retreat">{copy("Team-Offsite & Leadership-Retreat", "Team Offsite & Leadership Retreat")}</option>
                        <option value="ORIVE Mitarbeiter-Guthaben">{copy("ORIVE Mitarbeiter-Guthaben", "ORIVE Employee Credits")}</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {copy("Teamgröße", "Team size")}
                      </label>
                      <select
                        value={teamSize}
                        onChange={(e) => setTeamSize(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-[#011B33] dark:text-white"
                      >
                        <option value="5–10">5–10</option>
                        <option value="10–25">10–25</option>
                        <option value="25–50">25–50</option>
                        <option value="50–150">50–150</option>
                        <option value="150+">150+</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {copy("Wünsche, Zeitraum oder Thema (optional)", "Preferences, timeframe or topic (optional)")}
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={copy("z. B. Breathwork & Eisbaden für unser Q2-Offsite oder monatliches Guthaben für 40 Mitarbeitende", "e.g. breathwork & ice bathing for our Q2 offsite or monthly credits for 40 employees")}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-[#01223F] focus:border-[#00CDAC] focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                  </div>

                  {error ? <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p> : null}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
                  >
                    {submitting ? copy("Wird gesendet …", "Sending …") : copy("Unverbindliches Angebot anfragen", "Request proposal")}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
