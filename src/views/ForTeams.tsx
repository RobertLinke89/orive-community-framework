"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { ArrowRight, Building2, Check, CheckCircle2, Compass, HeartHandshake, Users } from "lucide-react";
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
      tag: copy("Im Büro oder vor Ort", "At your office or on-site"),
      title: copy("Team-Session (90 Min.)", "Team Session (90 min)"),
      price: copy("ab 490 €", "from €490"),
      sub: copy("zzgl. MwSt. · 8–30 Personen", "excl. VAT · 8–30 people"),
      bullets: [
        copy("Breathwork, Eisbaden, Sound Bath, Yoga oder Stress-Reset", "Breathwork, ice bathing, sound bath, yoga or stress reset"),
        copy("Erfahrene Facilitators direkt in eurer Stadt", "Experienced facilitators directly in your city"),
        copy("Eine Rechnung – kein Organisationsaufwand", "One invoice – zero coordination hassle"),
      ],
    },
    {
      icon: Compass,
      tag: copy("1–3 Tage · Europaweit", "1–3 days · Europe-wide"),
      title: copy("Team-Offsite & Retreat", "Team Offsite & Retreat"),
      price: copy("ab 2.900 €", "from €2,900"),
      sub: copy("zzgl. MwSt. · kuratiertes Programm", "excl. VAT · curated program"),
      bullets: [
        copy("Maßgeschneiderte Mischung aus Fokus, Regeneration & Team-Verbindung", "Tailored mix of focus, recovery & team connection"),
        copy("Facilitator-Matching + Location-Empfehlung in DACH & Europa", "Facilitator matching + venue suggestions across Europe"),
        copy("Persönliche Begleitung durch das ORIVE-Team", "Dedicated support from the ORIVE team"),
      ],
    },
    {
      icon: HeartHandshake,
      tag: copy("Laufendes Benefit", "Ongoing benefit"),
      title: copy("ORIVE Mitarbeiter-Guthaben", "ORIVE Employee Credits"),
      price: copy("ab 25 €", "from €25"),
      sub: copy("pro Mitarbeiter / Monat", "per employee / month"),
      bullets: [
        copy("Einlösbar bei über 7.300 Facilitators in ganz Europa", "Redeemable with 7,300+ facilitators across Europe"),
        copy("Flexibel für Schlaf, Stressabbau, Bewegung & Regeneration", "Flexible for sleep, stress relief, movement & recovery"),
        copy("Sammelrechnung & einfache Verwaltung fürs HR-Team", "Consolidated invoicing & simple HR management"),
      ],
    },
  ];

  return (
    <Layout>
      {/* Hero */}
      <div className="relative w-full overflow-hidden border-b border-slate-200/90 bg-gradient-to-b from-[#EBF7F5] via-[#F3FAF8] to-[#F8FAFC] dark:border-white/10 dark:from-[#02182E] dark:via-[#01223F] dark:to-[#011B33] -mt-16 pt-16">
        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] px-4 py-1.5 text-xs font-bold text-white shadow-sm">
            <Building2 className="h-3.5 w-3.5" />
            {copy("ORIVE for Teams · Corporate Wellbeing", "ORIVE for Teams · Corporate Wellbeing")}
          </span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#01223F] dark:text-white sm:text-5xl lg:text-6xl">
            {copy("Gesunde, klare Teams – ", "Healthy, focused teams – ")}
            <span className="bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-transparent">
              {copy("ohne 08/15-Seminare.", "without generic workshops.")}
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-white/70 leading-relaxed">
            {copy(
              "Buche kuratierte Breathwork-, Eisbaden-, Yoga- und Sound-Sessions, Team-Offsites oder Mitarbeiter-Guthaben über Europas größtes Facilitator-Netzwerk – einfach auf Rechnung.",
              "Book curated breathwork, ice bathing, yoga and sound sessions, team offsites or employee credits through Europe's largest facilitator network – simply on invoice."
            )}
          </p>
          <a
            href="#anfrage"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#01223F] dark:bg-[#00CDAC] px-6 py-3 text-sm font-bold text-white dark:text-[#01223F] hover:opacity-90 transition-opacity"
          >
            {copy("Unverbindlich anfragen", "Request a proposal")}
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Packages */}
      <div className="bg-[#F8FAFC] dark:bg-[#011B33] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid md:grid-cols-3 gap-6">
            {packages.map((pkg) => {
              const Icon = pkg.icon;
              return (
                <div
                  key={pkg.title}
                  className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#021222] p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00CDAC]/15 text-[#00A88E]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#017F80] dark:text-[#00CDAC]">
                        {pkg.tag}
                      </span>
                    </div>
                    <h2 className="mt-4 text-xl font-bold text-[#01223F] dark:text-white">{pkg.title}</h2>
                    <div className="mt-2">
                      <span className="text-3xl font-extrabold text-[#01223F] dark:text-white">{pkg.price}</span>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pkg.sub}</p>
                    </div>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      {pkg.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#00A88E] mt-0.5 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <a
                    href="#anfrage"
                    onClick={() => setFormat(pkg.title)}
                    className="mt-7 inline-flex items-center justify-center gap-2 h-10 rounded-full border border-slate-200 dark:border-white/15 text-sm font-semibold text-[#01223F] dark:text-white hover:border-[#00CDAC] hover:text-[#017F80] dark:hover:text-[#00CDAC] transition-colors"
                  >
                    {copy("Dieses Format anfragen", "Inquire about this format")}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              );
            })}
          </div>

          {/* Inquiry Form */}
          <div
            id="anfrage"
            className="mt-16 mx-auto max-w-2xl rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#021222] p-7 sm:p-10 shadow-sm"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-[#01223F] dark:text-white">
              {copy("Team-Anfrage senden", "Send a team inquiry")}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {copy(
                "Du erhältst innerhalb von 24 Stunden 2–3 konkrete Facilitator- und Programmvorschläge inkl. Festpreisangebot.",
                "Receive 2–3 curated facilitator and program proposals with fixed pricing within 24 hours."
              )}
            </p>

            {refId ? (
              <div className="mt-6 rounded-2xl bg-[#EBF7F5] dark:bg-[#00CDAC]/10 border border-[#00CDAC]/30 p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#00A88E] shrink-0 mt-0.5" />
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
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Unternehmen *", "Company *")}
                    </label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme GmbH"
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Ansprechpartner", "Contact person")}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={copy("Max Mustermann", "Jane Doe")}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Geschäftliche E-Mail *", "Work email *")}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="team@unternehmen.de"
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Stadt / Region", "City / region")}
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={copy("z. B. Berlin, München, Remote", "e.g. Berlin, Munich, Remote")}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Format", "Format")}
                    </label>
                    <select
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#011B33] px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    >
                      <option value="Team-Session (90 Min.)">{copy("Team-Session (90 Min.)", "Team Session (90 min)")}</option>
                      <option value="Team-Offsite & Retreat">{copy("Team-Offsite & Retreat", "Team Offsite & Retreat")}</option>
                      <option value="ORIVE Mitarbeiter-Guthaben">{copy("ORIVE Mitarbeiter-Guthaben", "ORIVE Employee Credits")}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {copy("Teamgröße", "Team size")}
                    </label>
                    <select
                      value={teamSize}
                      onChange={(e) => setTeamSize(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#011B33] px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                    >
                      <option value="5–10">5–10</option>
                      <option value="10–25">10–25</option>
                      <option value="25–50">25–50</option>
                      <option value="50+">50+</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {copy("Wünsche, Zeitraum oder Thema (optional)", "Preferences, timeframe or topic (optional)")}
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={copy("z. B. Breathwork & Eisbaden für unser Q1-Offsite im März", "e.g. breathwork & ice bathing for our Q1 offsite in March")}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                  />
                </div>

                {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-white text-sm font-bold hover:brightness-105 disabled:opacity-50"
                >
                  {submitting ? copy("Wird gesendet …", "Sending …") : copy("Angebot anfragen", "Request proposal")}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
