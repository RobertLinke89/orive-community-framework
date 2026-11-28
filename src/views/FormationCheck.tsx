"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Mail,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

function getFunnelSessionKey(): string {
  if (typeof window === "undefined") return "ssr-session";
  let key = sessionStorage.getItem("orive_formation_sid");
  if (!key) {
    key = (crypto?.randomUUID ? crypto.randomUUID() : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
    sessionStorage.setItem("orive_formation_sid", key);
  }
  return key;
}

type CountryCode = "DE" | "AT" | "ES" | "PT" | "NL" | "CY";

interface NameCheckItem {
  id: string;
  title: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

interface NameCheckResult {
  name: string;
  country: CountryCode;
  status: "available" | "caution" | "blocked";
  checks: NameCheckItem[];
  recommendedLegalDisplay: string;
  officialLinks: Array<{ label: string; url: string }>;
  disclaimer: string;
}

const COUNTRY_OPTIONS: Array<{ code: CountryCode; label: string; live: boolean }> = [
  { code: "DE", label: "Deutschland (DE) · Live", live: true },
  { code: "AT", label: "Österreich (AT) · Bald", live: false },
  { code: "ES", label: "Spanien (ES) · Bald", live: false },
  { code: "PT", label: "Portugal (PT) · Bald", live: false },
  { code: "NL", label: "Niederlande (NL) · Bald", live: false },
  { code: "CY", label: "Zypern (CY) · Bald", live: false },
];

export default function FormationCheck() {
  const router = useRouter();
  const params = useSearchParams();

  const initialName = params.get("name") || "";
  const initialCountry = (["DE", "AT", "ES", "PT", "NL", "CY"].includes(params.get("country") || "")
    ? params.get("country")
    : "DE") as CountryCode;

  const [query, setQuery] = useState(initialName);
  const [country, setCountry] = useState<CountryCode>(initialCountry);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NameCheckResult | null>(null);
  const [saveEmail, setSaveEmail] = useState("");
  const [saveOptIn, setSaveOptIn] = useState(true);
  const [savingLead, setSavingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);

  const runCheck = useCallback(async (nameToCheck: string, targetCountry: CountryCode) => {
    const trimmed = nameToCheck.trim();
    if (trimmed.length < 2) {
      setError("Bitte gib mindestens 2 Zeichen für deine gewünschte Geschäftsbezeichnung ein.");
      return;
    }
    setLoading(true);
    setError(null);
    setLeadSaved(false);
    try {
      const res = await fetch("/api/formation/name-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, country: targetCountry }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Namensprüfung fehlgeschlagen.");
        setResult(null);
      } else {
        setResult(data);
        // Silent funnel tracking (Step 1: Name Check)
        fetch("/api/formation/funnel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_key: getFunnelSessionKey(),
            step: 1,
            country: targetCountry,
            proposed_name: trimmed,
            name_check_status: data.status,
          }),
        }).catch(() => {});
      }
    } catch {
      setError("Netzwerkfehler bei der Namensprüfung.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSaveResultEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || !saveEmail.trim().includes("@")) {
      toast.error("Bitte eine gültige E-Mail-Adresse eingeben.");
      return;
    }
    setSavingLead(true);
    try {
      const res = await fetch("/api/formation/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_key: getFunnelSessionKey(),
          step: 1,
          country: result.country,
          proposed_name: result.name,
          name_check_status: result.status,
          email: saveEmail.trim(),
          followup_opt_in: saveOptIn,
          send_summary_email: true,
        }),
      });
      if (!res.ok) {
        toast.error("Konnte nicht gespeichert werden.");
      } else {
        setLeadSaved(true);
        toast.success("Ergebnis wurde an deine E-Mail gesendet.");
      }
    } finally {
      setSavingLead(false);
    }
  };

  useEffect(() => {
    if (initialName.trim().length >= 2) {
      runCheck(initialName, initialCountry);
    }
  }, [initialName, initialCountry, runCheck]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setError("Bitte gib mindestens 2 Zeichen ein.");
      return;
    }
    router.replace(`/formation/check?name=${encodeURIComponent(trimmed)}&country=${country}`);
    runCheck(trimmed, country);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#F7F9FB] dark:bg-[#011424] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <Link
            href="/formation"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#01223F] dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Zurück zur Übersicht
          </Link>

          <div>
            <Badge variant="outline" className="mb-3 border-[#017F80]/30 text-[#017F80] dark:text-[#00CDAC]">
              Schritt 01 · Namens- & Zulässigkeitscheck
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#01223F] dark:text-white">
              Geschäftsbezeichnung vorab prüfen
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Wir prüfen in Echtzeit auf unzulässige Rechtsformzusätze, geschützte Heil-/Berufsbezeichnungen sowie
              Kollisionen in unserem europäischen Facilitator-Verzeichnis.
            </p>
          </div>

          {/* Live Check Input */}
          <Card>
            <CardContent className="p-5">
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="z. B. Somatic Breathwork Studio"
                    className="h-11"
                    aria-label="Gewünschte Geschäftsbezeichnung"
                  />
                </div>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CountryCode)}
                  className="h-11 rounded-md border border-input bg-background px-3 text-sm"
                  aria-label="Wohnsitzland"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-11 px-5 bg-[#01223F] hover:bg-[#017F80] text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Prüfe...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4 mr-2" />
                      Prüfen
                    </>
                  )}
                </Button>
              </form>
              {error && <p className="mt-2.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
            </CardContent>
          </Card>

          {/* Result Card */}
          {result && (
            <Card className="overflow-hidden">
              <CardHeader
                className={`border-b ${
                  result.status === "available"
                    ? "bg-emerald-50/70 dark:bg-emerald-950/20"
                    : result.status === "caution"
                      ? "bg-amber-50/70 dark:bg-amber-950/20"
                      : "bg-red-50/70 dark:bg-red-950/20"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {result.status === "available" && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {result.status === "caution" && (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    {result.status === "blocked" && (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <CardTitle className="text-lg">
                        {result.status === "available" && `„${result.name}“ — Vorprüfung bestanden`}
                        {result.status === "caution" && `„${result.name}“ — Mit Hinweisen prüfen`}
                        {result.status === "blocked" && `„${result.name}“ — In dieser Form nicht zulässig`}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Geprüft für Einzelunternehmen ({result.country}) · Echtzeit-Ergebnis
                      </CardDescription>
                    </div>
                  </div>
                  <Badge
                    variant={
                      result.status === "available"
                        ? "default"
                        : result.status === "caution"
                          ? "secondary"
                          : "destructive"
                    }
                  >
                    {result.status === "available"
                      ? "Bereit für Intake"
                      : result.status === "caution"
                        ? "Hinweise beachten"
                        : "Bitte anpassen"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* Individual Checks */}
                <div className="space-y-3">
                  {result.checks.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#02182B] flex items-start gap-3"
                    >
                      {item.status === "pass" && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      {item.status === "warn" && (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      {item.status === "fail" && <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                      <div className="text-sm">
                        <p className="font-medium text-[#01223F] dark:text-white">{item.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Legal Display Preview */}
                {result.status !== "blocked" && (
                  <div className="p-4 rounded-lg border border-[#017F80]/30 bg-[#017F80]/5">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#017F80] dark:text-[#00CDAC]">
                      Rechtssichere Schreibweise im Impressum & auf Rechnungen
                    </p>
                    <p className="mt-1 font-medium text-sm text-[#01223F] dark:text-white">
                      {result.recommendedLegalDisplay}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Bei einem Einzelunternehmen muss im Geschäftsverkehr immer dein bürgerlicher Vor- und Nachname
                      erkennbar sein; deine Geschäftsbezeichnung ergänzt diesen.
                    </p>
                  </div>
                )}

                {/* Official Counter-Check Links */}
                <div>
                  <p className="text-xs font-semibold text-[#01223F] dark:text-white mb-2">
                    Amtliche Marken- & Register-Gegenprüfung (empfohlen):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.officialLinks.map((lnk) => (
                      <a
                        key={lnk.label}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-white/10 text-xs hover:border-[#017F80] transition"
                      >
                        {lnk.label}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* Soft-Save Result via Email (Value First, DSGVO/UWG Opt-In) */}
                {result.status !== "blocked" && (
                  <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#02182B] space-y-2.5">
                    {leadSaved ? (
                      <div className="flex items-center gap-2 text-xs font-medium text-[#017F80] dark:text-[#00CDAC]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Prüfergebnis &amp; Direktlink wurden an {saveEmail} gesendet.</span>
                      </div>
                    ) : (
                      <form onSubmit={handleSaveResultEmail} className="space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Input
                            type="email"
                            value={saveEmail}
                            onChange={(e) => setSaveEmail(e.target.value)}
                            placeholder="Ergebnis & Weiterführungs-Link per E-Mail erhalten (optional)"
                            className="h-9 text-xs bg-white dark:bg-[#011424]"
                          />
                          <Button type="submit" size="sm" variant="outline" disabled={savingLead} className="h-9 shrink-0 text-xs">
                            <Mail className="w-3.5 h-3.5 mr-1.5" />
                            {savingLead ? "Sende…" : "Ergebnis sichern"}
                          </Button>
                        </div>
                        <label className="flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                          <Checkbox checked={saveOptIn} onCheckedChange={(v) => setSaveOptIn(Boolean(v))} />
                          <span>Einmalig erinnern, falls ich später weitermache (jederzeit widerrufbar)</span>
                        </label>
                      </form>
                    )}
                  </div>
                )}

                {/* Disclaimer */}
                <p className="text-[11px] text-slate-500 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{result.disclaimer}</span>
                </p>

                {/* Next Step CTA */}
                <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#017F80]" />
                    <span>Nächster Schritt: Strukturierter Intake & Stripe Checkout</span>
                  </div>
                  {result.status !== "blocked" ? (
                    <Button asChild className="bg-[#01223F] hover:bg-[#017F80] text-white">
                      <Link
                        href={`/formation/checkout?country=${result.country}&tier=professional&name=${encodeURIComponent(result.name)}`}
                      >
                        Mit diesem Namen fortfahren
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Link>
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => setQuery("")}>
                      Anderen Namen prüfen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}
