"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Megaphone,
  QrCode,
  Rocket,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

type PowerupSku = "dezk_pro" | "boost" | "qr_kit" | "profile_setup" | "retreat_launch";

interface SelectedOrder {
  itemId: PowerupSku;
  title: string;
  priceLabel: string;
  contacts?: number;
}

export function FacilitatorMonetizationSection() {
  const { copy } = useLanguage();
  const [contacts, setContacts] = useState(100);
  const [selected, setSelected] = useState<SelectedOrder | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ orderId: string; title: string } | null>(null);
  const [bannerRef, setBannerRef] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("order") === "success" && sp.get("ref")) {
      setBannerRef(sp.get("ref"));
    }
  }, []);

  const boostEur = ((contacts * 39) / 100).toFixed(2).replace(".", ",");
  const estLow = Math.max(2, Math.round(contacts * 0.04));
  const estHigh = Math.max(5, Math.round(contacts * 0.09));

  const openModal = (order: SelectedOrder) => {
    setSelected(order);
    setError(null);
    setConfirmed(null);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/powerups/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: selected.itemId,
          contacts: selected.contacts,
          name,
          email,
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
      if (data.mode === "stripe" && data.url) {
        window.location.href = data.url;
        return;
      }
      setConfirmed({ orderId: data.orderId, title: selected.title });
    } catch {
      setError(copy("Verbindungsfehler – bitte versuche es erneut.", "Connection error – please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="preise"
      className="py-20 sm:py-28 bg-white dark:bg-[#021222] border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        {bannerRef && (
          <div className="mb-10 rounded-2xl border border-[#00CDAC]/40 bg-[#EBF7F5] dark:bg-[#00CDAC]/10 p-4 flex items-center gap-3 text-sm text-[#01223F] dark:text-white">
            <CheckCircle2 className="w-5 h-5 text-[#00A88E] shrink-0" />
            <span>
              {copy(
                `Vielen Dank! Deine Bestellung (${bannerRef}) ist eingegangen. Wir melden uns kurzfristig per E-Mail.`,
                `Thank you! Your order (${bannerRef}) has been received. We will reach out shortly via email.`
              )}
            </span>
          </div>
        )}

        {/* Heading */}
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#017F80] dark:text-[#00CDAC] mb-3">
            {copy("Preise & PowerUps", "Pricing & PowerUps")}
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#01223F] dark:text-white leading-[1.08]">
            {copy("Ab 0 €. Nach Nutzung.", "From €0. Pay as you grow.")}
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {copy(
              "Starte mit 0 % Provision – 100 % deines Umsatzes bleiben bei dir. Upgrade erst, wenn deine Buchungen wachsen, oder buche gezielte Reichweite & PowerUps nach Bedarf.",
              "Start with 0% commission – 100% of your revenue stays with you. Upgrade only when your bookings grow, or book targeted reach & PowerUps whenever you need them."
            )}
          </p>
        </div>

        {/* 1. Core Plans: Starter vs dezk Pro */}
        <div className="mt-12 grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#011B33] p-8 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-slate-200/80 dark:bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                {copy("Kostenfrei starten", "Start free")}
              </span>
              <h3 className="mt-4 text-2xl font-bold text-[#01223F] dark:text-white">
                {copy("Starter", "Starter")}
              </h3>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#01223F] dark:text-white">0 €</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {copy("bis 10 Buchungen / Monat · 0 % Provision", "up to 10 bookings / month · 0% commission")}
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                {[
                  copy("Die ersten 10 Buchungen pro Monat dauerhaft gratis", "First 10 bookings per month permanently free"),
                  copy("0 % Provision – 100 % deines Satzes bleiben bei dir", "0% commission – 100% of your rate stays with you"),
                  copy("Öffentliches Profil im europäischen Verzeichnis", "Public profile in the European directory"),
                  copy("Direkte Stripe-Auszahlung auf dein Konto", "Direct Stripe payout to your bank account"),
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#00A88E] mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/auth?mode=facilitator"
              className="mt-8 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full border border-slate-300 dark:border-white/20 text-[#01223F] dark:text-white text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              {copy("Kostenlos starten", "Start free")}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="rounded-3xl border-2 border-[#00CDAC] bg-gradient-to-b from-[#EBF7F5]/70 to-white dark:from-[#012847] dark:to-[#011B33] p-8 flex flex-col justify-between shadow-lg shadow-[#00CDAC]/10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                <Sparkles className="w-3 h-3" />
                {copy("Für aktive Anbieter", "For active providers")}
              </span>
              <h3 className="mt-4 text-2xl font-bold text-[#01223F] dark:text-white">
                ORIVE dezk Pro
              </h3>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#01223F] dark:text-white">29 €</span>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  {copy("/ Monat · inkl. MwSt. · monatlich kündbar", "/ month · incl. VAT · cancel anytime")}
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                {[
                  copy("Unbegrenzte Buchungen – weiterhin 0 % Provision", "Unlimited bookings – still 0% commission"),
                  copy("Wartelisten & automatische Platz-Benachrichtigungen", "Waitlists & automatic spot notifications"),
                  copy("Individuelle Intake- & Vorgesprächs-Formulare", "Custom intake & pre-session forms"),
                  copy("Wiederkehrer-Erinnerungen & bevorzugtes Ranking", "Repeat-guest reminders & priority listing"),
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#00A88E] mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() =>
                openModal({
                  itemId: "dezk_pro",
                  title: "ORIVE dezk Pro",
                  priceLabel: copy("29 € / Monat (inkl. MwSt.)", "€29 / month (incl. VAT)"),
                })
              }
              className="mt-8 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-white text-sm font-bold hover:brightness-105 transition-all"
            >
              {copy("dezk Pro buchen", "Subscribe to dezk Pro")}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Interactive Reach Boost Calculator */}
        <div className="mt-10 rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#011B33] p-8 sm:p-10">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#017F80] dark:text-[#00CDAC]">
                <Megaphone className="w-4 h-4" />
                {copy("Regionale Kampagnen", "Regional campaigns")}
              </div>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#01223F] dark:text-white">
                {copy("Freie Plätze füllen – ab 0,39 € pro Kontakt", "Fill open spots – from €0.39 per contact")}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy(
                  "Erreiche aktiv interessierte Suchende in deiner Stadt und Kategorie – ideal für Workshops, Eisbaden, Breathwork-Abende oder letzte Retreat-Plätze. Kein Abo, nur bei Bedarf.",
                  "Reach interested seekers in your city and category – ideal for workshops, ice bathing, breathwork evenings or last retreat spots. No subscription, pay only when needed."
                )}
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-sm font-semibold text-[#01223F] dark:text-white mb-2">
                  <span>{copy("Erreichte Interessenten", "Interested seekers reached")}</span>
                  <span className="text-[#017F80] dark:text-[#00CDAC]">{contacts} {copy("Kontakte", "contacts")}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={1000}
                  step={50}
                  value={contacts}
                  onChange={(e) => setContacts(Number(e.target.value))}
                  className="w-full accent-[#00CDAC] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>50</span>
                  <span>250</span>
                  <span>500</span>
                  <span>1.000</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#021222] border border-slate-200/80 dark:border-white/10 p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">{copy("Einmalige Kosten", "One-time cost")}</span>
                <span className="text-3xl font-extrabold text-[#01223F] dark:text-white">{boostEur} €</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {copy("inkl. 19 % MwSt. · 0,39 € pro Kontakt", "incl. 19% VAT · €0.39 per contact")}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">{copy("Geschätzte Anfragen", "Estimated inquiries")}</span>
                <span className="font-bold text-[#017F80] dark:text-[#00CDAC]">{estLow}–{estHigh}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  openModal({
                    itemId: "boost",
                    contacts,
                    title: copy(`Reichweiten-Boost (${contacts} Kontakte)`, `Reach Boost (${contacts} contacts)`),
                    priceLabel: `${boostEur} € (${copy("einmalig, inkl. MwSt.", "one-time, incl. VAT")})`,
                  })
                }
                className="mt-6 w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-[#01223F] dark:bg-[#00CDAC] text-white dark:text-[#01223F] text-sm font-bold hover:opacity-90 transition-opacity"
              >
                {copy("Boost jetzt buchen", "Book boost now")}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3. One-Time PowerUps */}
        <div className="mt-12">
          <h3 className="text-xl sm:text-2xl font-bold text-[#01223F] dark:text-white">
            {copy("Einmalige PowerUps – direkt startklar", "One-time PowerUps – ready to launch")}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {copy(
              "Kein Abo. Einmalig bezahlt inkl. 19 % MwSt., umgesetzt von unserem ORIVE-Team.",
              "No subscription. One-time payment incl. 19% VAT, delivered by our ORIVE team."
            )}
          </p>

          <div className="mt-6 grid md:grid-cols-3 gap-6">
            {[
              {
                id: "qr_kit" as PowerupSku,
                icon: QrCode,
                badge: copy("Studio & Offline", "Studio & Offline"),
                title: copy("Studio-QR-Kit (10 Stück)", "Studio QR Kit (10 pcs)"),
                price: "39 €",
                desc: copy(
                  "10 QR-Aufkleber & Tischaufsteller für dein Studio. Gäste scannen vor Ort und buchen ihren nächsten Termin direkt auf ORIVE.",
                  "10 QR stickers & table stands for your studio. Guests scan on-site and book their next session directly on ORIVE."
                ),
              },
              {
                id: "profile_setup" as PowerupSku,
                icon: Wrench,
                badge: copy("Beliebt · Done-for-you", "Popular · Done-for-you"),
                title: copy("Profil- & Angebots-Setup", "Profile & Offerings Setup"),
                price: "399 €",
                desc: copy(
                  "Wir übernehmen alles: Profil-Texte, Bildoptimierung, Stripe-Anbindung und 3 buchbare Angebote – schlüsselfertig in 48 Stunden.",
                  "We handle everything: profile copy, image optimization, Stripe payout setup and 3 bookable offerings – turnkey in 48 hours."
                ),
              },
              {
                id: "retreat_launch" as PowerupSku,
                icon: Rocket,
                badge: copy("Retreats & Workshops", "Retreats & Workshops"),
                title: copy("Retreat-Launch-Paket", "Retreat Launch Package"),
                price: "499 €",
                desc: copy(
                  "Dedizierte Retreat-Seite auf ORIVE, Ratenzahlung, Warteliste und ein gezielter Start-Push an interessierte Suchende.",
                  "Dedicated retreat page on ORIVE, installment checkout, waitlist and a targeted launch push to interested seekers."
                ),
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#011B33] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00CDAC]/15 text-[#00A88E]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#017F80] dark:text-[#00CDAC]">
                        {p.badge}
                      </span>
                    </div>
                    <h4 className="mt-4 text-lg font-bold text-[#01223F] dark:text-white">{p.title}</h4>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold text-[#01223F] dark:text-white">{p.price}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {copy("einmalig, inkl. MwSt.", "one-time, incl. VAT")}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{p.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openModal({
                        itemId: p.id,
                        title: p.title,
                        priceLabel: `${p.price} (${copy("einmalig, inkl. MwSt.", "one-time, incl. VAT")})`,
                      })
                    }
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-sm font-semibold text-[#01223F] dark:text-white hover:border-[#00CDAC] hover:text-[#017F80] dark:hover:text-[#00CDAC] transition-colors"
                  >
                    {copy("Jetzt buchen", "Book now")}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Checkout / Order Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => !submitting && setSelected(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#011B33] border border-slate-200 dark:border-white/15 p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#017F80] dark:text-[#00CDAC]">
                  {selected.priceLabel}
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#01223F] dark:text-white">{selected.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmed ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl bg-[#EBF7F5] dark:bg-[#00CDAC]/10 border border-[#00CDAC]/30 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#00A88E] shrink-0 mt-0.5" />
                  <div className="text-sm text-[#01223F] dark:text-white">
                    <p className="font-semibold">
                      {copy("Bestellung eingegangen!", "Order received!")}
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {copy(
                        `Referenz: ${confirmed.orderId}. Wir senden dir in Kürze den Zahlungslink / die Rechnung und starten direkt mit der Umsetzung.`,
                        `Reference: ${confirmed.orderId}. We will send you the payment link / invoice shortly and get started right away.`
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="w-full h-11 rounded-full bg-[#01223F] dark:bg-[#00CDAC] text-white dark:text-[#01223F] text-sm font-bold"
                >
                  {copy("Schließen", "Close")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {copy("Dein Name", "Your name")}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={copy("z. B. Lena Weber", "e.g. Lena Weber")}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {copy("E-Mail-Adresse", "Email address")}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@studio.de"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {copy("Stadt / Region (optional)", "City / region (optional)")}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={copy("z. B. Hamburg, Berlin, Wien", "e.g. Hamburg, Berlin, Vienna")}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {copy("Website / Profil-Link oder Hinweis (optional)", "Website / profile link or note (optional)")}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={copy("z. B. Link zu deinem Angebot oder Wunschtermin", "e.g. link to your offer or preferred date")}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-sm text-[#01223F] dark:text-white focus:outline-none focus:border-[#00CDAC]"
                  />
                </div>

                {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-white text-sm font-bold hover:brightness-105 disabled:opacity-50"
                >
                  {submitting
                    ? copy("Wird verarbeitet …", "Processing …")
                    : copy("Weiter zur Zahlung / Bestellung", "Continue to payment / order")}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
