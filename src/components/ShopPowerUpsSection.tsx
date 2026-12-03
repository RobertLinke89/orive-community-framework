"use client";

import { useState, useEffect } from "react";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import type { PowerupShopSku } from "@/lib/shopDisplay";

export interface PowerUpOrderSelection {
  itemId: PowerupShopSku;
  title: string;
  priceLabel: string;
}

export function PowerUpOrderBanner() {
  const { copy } = useLanguage();
  const [bannerRef, setBannerRef] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("order") === "success" && sp.get("ref")) {
      setBannerRef(sp.get("ref"));
    }
  }, []);

  if (!bannerRef) return null;

  return (
    <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-[#00CDAC]/40 bg-[#EBF7F5] px-5 py-4 text-sm text-[#01223F] dark:bg-[#00CDAC]/10 dark:text-white">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#00A88E]" />
        <span>
          {copy(
            `Vielen Dank! Deine Bestellung (${bannerRef}) ist eingegangen. Unser Team meldet sich innerhalb von 24 Stunden.`,
            `Thank you! Your order (${bannerRef}) is confirmed. Our team will reach out within 24 hours.`
          )}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setBannerRef(null)}
        className="text-slate-500 hover:text-slate-800 dark:text-white/60"
        aria-label="Close"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function PowerUpCheckoutModal({
  selected,
  onClose,
}: {
  selected: PowerUpOrderSelection | null;
  onClose: () => void;
}) {
  const { copy } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ orderId: string; title: string } | null>(null);

  useEffect(() => {
    if (selected) {
      setError(null);
      setConfirmed(null);
    }
  }, [selected]);

  if (!selected) return null;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/powerups/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: selected.itemId,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#011B33] sm:p-8"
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
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-[#00CDAC]/30 bg-[#EBF7F5] p-4 dark:bg-[#00CDAC]/10">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00A88E]" />
              <div className="text-sm text-[#01223F] dark:text-white">
                <p className="font-semibold">{copy("Bestellung eingegangen!", "Order received!")}</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {copy(
                    `Referenz ${confirmed.orderId}. Wir senden dir in Kürze alle Details per E-Mail.`,
                    `Reference ${confirmed.orderId}. We'll send you all details by email shortly.`
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-11 w-full rounded-full bg-[#00CDAC] text-sm font-bold text-white transition hover:bg-[#02AAB0]"
            >
              {copy("Schließen", "Close")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {copy("Dein Name *", "Your name *")}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy("z. B. Lena Weber", "e.g. Lena Weber")}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {copy("E-Mail-Adresse *", "Email address *")}
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.de"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {copy("Stadt / Region", "City / region")}
              </label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={copy("z. B. Berlin, Hamburg, Zürich", "e.g. Berlin, Hamburg, Zurich")}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {copy("Notiz / Wunsch (optional)", "Notes (optional)")}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#00CDAC] dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            {error ? <p className="text-xs font-medium text-red-500">{error}</p> : null}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-sm font-bold text-white transition hover:brightness-105 disabled:opacity-50"
            >
              {submitting
                ? copy("Wird weitergeleitet …", "Redirecting …")
                : copy("Weiter zur Zahlung", "Proceed to payment")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
