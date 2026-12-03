"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Send, X } from "lucide-react";
import type { DirectoryCard } from "@/components/DirectorySearchResults";
import { fixText } from "@/lib/textFix";

export function ChatQuickInquiryModal({
  card,
  onClose,
  isDe,
}: {
  card: DirectoryCard | null;
  onClose: () => void;
  isDe: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [openedAt, setOpenedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!card) return;
    setOpenedAt(Date.now());
    setSent(false);
    setError(null);
    setMessage(
      card.offer?.title
        ? isDe
          ? `Hallo ${fixText(card.name)}, ich interessiere mich für „${fixText(card.offer.title)}“ und würde mich über freie Termine freuen.`
          : `Hi ${fixText(card.name)}, I'm interested in “${fixText(card.offer.title)}” and would love to hear about available dates.`
        : isDe
          ? `Hallo ${fixText(card.name)}, ich habe dein Profil über ORIVE entdeckt und interessiere mich für eine Session.`
          : `Hi ${fixText(card.name)}, I found your profile on ORIVE and would love to inquire about a session.`
    );
  }, [card, isDe]);

  if (!card) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!card) return;
    setSubmitting(true);
    setError(null);
    try {
      // Ensure anti-spam minimum 3s elapsed cleanly
      const elapsed = Date.now() - openedAt;
      if (elapsed < 3100) {
        await new Promise((r) => setTimeout(r, 3100 - elapsed));
      }
      const fd = new FormData();
      fd.set("slug", card.slug);
      fd.set("ts", String(openedAt));
      fd.set("name", name.trim());
      fd.set("email", email.trim());
      fd.set("message", message.trim());
      fd.set("offer", card.offerCount > 0 ? "0" : "general");
      fd.set("website_url", "");

      const res = await fetch("/api/directory/inquiry", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(
          res.status === 429
            ? isDe
              ? "Zu viele Anfragen in kurzer Zeit – bitte warte einen Moment."
              : "Too many requests – please wait a moment."
            : isDe
              ? "Bitte prüfe Name, E-Mail und Nachricht."
              : "Please check your name, email, and message."
        );
        return;
      }
      setSent(true);
    } catch {
      setError(isDe ? "Verbindungsfehler – bitte erneut versuchen." : "Connection error – please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-white/15 bg-[#011F3A] p-6 text-white shadow-2xl sm:rounded-3xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00CDAC]">
              <Send className="h-3 w-3" />
              {isDe ? "Direkte Anfrage über ORIVE" : "Direct inquiry via ORIVE"}
            </p>
            <h3 className="mt-1 text-lg font-bold text-white">{fixText(card.name)}</h3>
            {card.city ? (
              <p className="text-xs text-white/55">
                {[card.category, card.city].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? "Schließen" : "Close"}
            className="rounded-full p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-[#00CDAC]/35 bg-[#00CDAC]/10 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00CDAC]" />
              <div className="text-sm">
                <p className="font-bold text-white">
                  {isDe ? "Anfrage gesendet!" : "Inquiry sent!"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  {isDe
                    ? `Deine Nachricht wurde an ${fixText(card.name)} weitergeleitet. Antworten gehen direkt an deine E-Mail-Adresse.`
                    : `Your message has been sent to ${fixText(card.name)}. Replies will go directly to your email.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-10 w-full rounded-full bg-[#00CDAC] text-sm font-bold text-[#011B33] transition hover:brightness-110"
            >
              {isDe ? "Zurück zum Chat" : "Back to chat"}
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                {isDe ? "Dein Name *" : "Your name *"}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isDe ? "z. B. Anna" : "e.g. Anna"}
                className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00CDAC]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                {isDe ? "Deine E-Mail *" : "Your email *"}
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00CDAC]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                {isDe ? "Nachricht *" : "Message *"}
              </label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00CDAC]"
              />
            </div>
            {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] text-sm font-bold text-[#011B33] transition hover:brightness-105 disabled:opacity-50"
            >
              {submitting
                ? isDe
                  ? "Wird gesendet …"
                  : "Sending …"
                : isDe
                  ? "Anfrage jetzt senden"
                  : "Send inquiry now"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
