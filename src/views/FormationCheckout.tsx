"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Layout } from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MessageSquare,
  FileText,
  Search,
  XCircle,
  Pencil,
  HelpCircle,
  Globe2,
  User,
  Briefcase,
  UserCheck,
  FileCheck2,
} from "lucide-react";
import { toast } from "sonner";

function getFunnelSessionKey(): string {
  if (typeof window === "undefined") return "ssr-session";
  let key = sessionStorage.getItem("orive_formation_sid");
  if (!key) {
    key = crypto?.randomUUID ? crypto.randomUUID() : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("orive_formation_sid", key);
  }
  return key;
}

function trackFunnelStep(payload: Record<string, unknown>) {
  fetch("/api/formation/funnel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_key: getFunnelSessionKey(), ...payload }),
  }).catch(() => {});
}

type CountryCode = "DE" | "AT" | "ES" | "PT" | "NL" | "CY";
type TierCode = "basic" | "professional" | "premium";
type ViewMode = "chat" | "form";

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
}

const COUNTRIES: Array<{ code: CountryCode; flag: string; name: string; live: boolean }> = [
  { code: "DE", flag: "🇩🇪", name: "Deutschland", live: true },
  { code: "AT", flag: "🇦🇹", name: "Österreich", live: false },
  { code: "ES", flag: "🇪🇸", name: "Spanien", live: false },
  { code: "PT", flag: "🇵🇹", name: "Portugal", live: false },
  { code: "NL", flag: "🇳🇱", name: "Niederlande", live: false },
  { code: "CY", flag: "🇨🇾", name: "Zypern", live: false },
];

const TIERS: Array<{ id: TierCode; name: string; priceEur: number; badge?: string; tip: string; features: string[] }> = [
  {
    id: "basic",
    name: "Starter",
    priceEur: 0,
    badge: "Kostenlos",
    tip: "Dauerhaft 0 € — sofortige Erstellung deines DE-Gründungspakets ohne Login-Hürde.",
    features: ["Live-Namenscheck & Intake", "DE-Gründungspaket (PDF)", "ELSTER & Gewerbeamt-Guide", "ORIVE Facilitator-Profil"],
  },
  {
    id: "professional",
    name: "Professional",
    priceEur: 79,
    badge: "Beliebt",
    tip: "Bearbeitungszeit ca. 1–2 Werktage inkl. menschlicher HITL-Prüfung.",
    features: ["Alles aus Starter", "IDnow Identifizierung (KYC)", "Menschliche Prüfung (HITL)", "WZ-Code & § 18/§ 14 Check"],
  },
  {
    id: "premium",
    name: "Concierge",
    priceEur: 199,
    tip: "Priorisierte Bearbeitung (24–48 Std.).",
    features: ["Alles aus Professional", "Prioritäts-Review (24–48h)", "Begleitung bis Steuernummer", "Steuerberater-Übergabepaket"],
  },
];

const ACTIVITY_TEMPLATES = [
  { label: "Breathwork & Meditation", text: "Durchführung von Breathwork- und Meditations-Workshops sowie 1:1 Begleitung für Privatpersonen und Gruppen." },
  { label: "Coaching & Retreats", text: "Ganzheitliches Coaching, Achtsamkeits-Sessions und Wochenend-Retreats (online und vor Ort)." },
  { label: "Yoga & Somatik", text: "Somatische Körperarbeit, Yoga-Unterricht und Kurse zur Stressprävention." },
];

const STEP_META = [
  { num: 1, label: "Name", icon: Search },
  { num: 2, label: "Land & Paket", icon: Globe2 },
  { num: 3, label: "Person", icon: User },
  { num: 4, label: "Tätigkeit", icon: Briefcase },
  { num: 5, label: "Abschluss", icon: Lock },
] as const;

export default function FormationCheckout() {
  const router = useRouter();
  const params = useSearchParams();

  const initialTier = (["basic", "professional", "premium"].includes(params.get("tier") || "")
    ? params.get("tier")
    : "basic") as TierCode;
  const initialName = params.get("name") || "";

  const [viewMode, setViewMode] = useState<ViewMode>("chat");
  const [activeStep, setActiveStep] = useState<number>(1);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [country, setCountry] = useState<CountryCode>("DE");
  const [tier, setTier] = useState<TierCode>(initialTier);
  const [submitting, setSubmitting] = useState(false);

  const [nameChecking, setNameChecking] = useState(false);
  const [nameResult, setNameResult] = useState<NameCheckResult | null>(null);
  const [nameSkipped, setNameSkipped] = useState(false);
  const [followupOptIn, setFollowupOptIn] = useState(true);

  const [form, setForm] = useState({
    legal_first_name: "",
    legal_last_name: "",
    birth_date: "",
    nationality: "Deutsch",
    email: "",
    phone: "",
    street_address: "",
    postal_code: "",
    city: "",
    trade_name: initialName,
    activity_description: "",
    planned_start_date: new Date().toISOString().slice(0, 10),
    estimated_annual_revenue_eur: "22000",
    kleinunternehmer_opt_in: true,
    is_side_business: false,
    tax_id: "",
    municipality: "",
    accept_agb: false,
    accept_privacy: false,
    accept_no_tax_advice: false,
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const s = data.session;
      setSessionToken(s?.access_token ?? null);
      if (s?.user?.email) {
        setForm((prev) => ({ ...prev, email: prev.email || s.user.email || "" }));
      }
      setAuthChecked(true);
    });
  }, []);

  const runLiveNameCheck = useCallback(async (nameVal: string, targetCountry: CountryCode) => {
    const trimmed = nameVal.trim();
    if (trimmed.length < 2) {
      toast.error("Mindestens 2 Zeichen eingeben.");
      return;
    }
    setNameChecking(true);
    setNameSkipped(false);
    try {
      const res = await fetch("/api/formation/name-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, country: targetCountry }),
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || "Namensprüfung fehlgeschlagen.");
      else {
        setNameResult(data);
        trackFunnelStep({ step: 1, country: targetCountry, proposed_name: trimmed, name_check_status: data.status });
      }
    } catch {
      toast.error("Netzwerkfehler.");
    } finally {
      setNameChecking(false);
    }
  }, []);

  useEffect(() => {
    if (initialName.trim().length >= 2) {
      runLiveNameCheck(initialName, "DE");
    }
  }, [initialName, runLiveNameCheck]);

  const selectedTier = TIERS.find((t) => t.id === tier) || TIERS[1];
  const selectedCountry = COUNTRIES.find((c) => c.code === country) || COUNTRIES[0];

  const step1Complete = nameSkipped || Boolean(nameResult && nameResult.status !== "blocked");
  const step2Complete = selectedCountry.live;
  const step3Complete = Boolean(
    form.legal_first_name.trim() &&
      form.legal_last_name.trim() &&
      form.birth_date &&
      form.nationality.trim() &&
      form.email.trim() &&
      form.street_address.trim() &&
      form.postal_code.trim() &&
      form.city.trim()
  );
  const step4Complete = form.activity_description.trim().length >= 15 && Boolean(form.planned_start_date);
  const step5Complete = form.accept_agb && form.accept_privacy && form.accept_no_tax_advice;

  const stepDoneMap: Record<number, boolean> = {
    1: step1Complete,
    2: step2Complete,
    3: step3Complete,
    4: step4Complete,
    5: step5Complete,
  };
  const completedCount = Object.values(stepDoneMap).filter(Boolean).length;

  useEffect(() => {
    if (activeStep >= 2) {
      trackFunnelStep({
        step: activeStep,
        country,
        tier,
        proposed_name: form.trade_name || undefined,
        email: form.email && form.email.includes("@") ? form.email : undefined,
        first_name: form.legal_first_name || undefined,
        followup_opt_in: form.email && form.email.includes("@") ? followupOptIn : undefined,
      });
    }
  }, [activeStep, country, tier, followupOptIn]);

  const startStripeCheckout = async () => {
    if (!selectedCountry.live) {
      toast.error("Aktuell ist Deutschland (DE) als Live-Flow verfügbar.");
      return;
    }
    if (!step3Complete) {
      toast.error("Bitte Person & Anschrift vervollständigen.");
      setActiveStep(3);
      return;
    }
    if (!step4Complete) {
      toast.error("Bitte Tätigkeit beschreiben (mind. 15 Zeichen).");
      setActiveStep(4);
      return;
    }
    if (!step5Complete) {
      toast.error("Bitte rechtliche Hinweise bestätigen.");
      setActiveStep(5);
      return;
    }

    setSubmitting(true);
    trackFunnelStep({
      step: 6,
      country,
      tier,
      proposed_name: form.trade_name || undefined,
      email: form.email || undefined,
      first_name: form.legal_first_name || undefined,
      followup_opt_in: followupOptIn,
    });
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

      const res = await fetch("/api/formation/checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({
          country,
          tier,
          ...form,
          estimated_annual_revenue_eur: Number(form.estimated_annual_revenue_eur || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Abschluss fehlgeschlagen.");
        setSubmitting(false);
        return;
      }
      if (data.freeStarter && data.redirectUrl) {
        toast.success("Kostenloser Gründungsfall angelegt! Magic-Link wurde per E-Mail gesendet.");
        router.push(data.redirectUrl);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setSubmitting(false);
    } catch (err: any) {
      toast.error(err?.message || "Netzwerkfehler.");
      setSubmitting(false);
    }
  };

  const StepPrompt = ({ title, tip }: { title: string; tip: string }) => (
    <div className="flex items-center justify-between gap-2 mb-4">
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-[#01223F] text-[#00CDAC] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
        </div>
        <h2 className="text-sm font-semibold text-[#01223F] dark:text-white">{title}</h2>
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" className="text-slate-400 hover:text-[#017F80]">
            <HelpCircle className="w-4 h-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">{tip}</TooltipContent>
      </Tooltip>
    </div>
  );

  const CollapsedStep = ({ num, title, summary, onEdit }: { num: string; title: string; summary: string; onEdit: () => void }) => (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#011424]">
      <div className="flex items-center gap-2.5 min-w-0">
        <CheckCircle2 className="w-4 h-4 text-[#017F80] dark:text-[#00CDAC] shrink-0" />
        <span className="text-[11px] font-mono text-slate-400 shrink-0">{num}</span>
        <span className="text-xs text-slate-500 shrink-0">{title}:</span>
        <span className="text-xs font-medium text-[#01223F] dark:text-white truncate">{summary}</span>
      </div>
      <button type="button" onClick={onEdit} className="text-slate-400 hover:text-[#01223F] dark:hover:text-white p-1" aria-label="Ändern">
        <Pencil className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <Layout>
      <div className="min-h-screen bg-[#F7F9FB] dark:bg-[#071322] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Minimalist Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#01223F] dark:text-white">
                Einzelunternehmen gründen
              </h1>
              <Badge variant="outline" className="text-[11px] border-[#017F80]/30 text-[#017F80] dark:text-[#00CDAC]">
                DE Live
              </Badge>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#011424] p-1">
              <button
                type="button"
                onClick={() => setViewMode("chat")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition ${
                  viewMode === "chat" ? "bg-[#01223F] text-white" : "text-slate-500 hover:text-[#01223F]"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Assistent
              </button>
              <button
                type="button"
                onClick={() => setViewMode("form")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition ${
                  viewMode === "form" ? "bg-[#01223F] text-white" : "text-slate-500 hover:text-[#01223F]"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Formular
              </button>
            </div>
          </div>

          {/* Compact Icon Stepper */}
          {viewMode === "chat" && (
            <div className="grid grid-cols-5 gap-2">
              {STEP_META.map((s) => {
                const Icon = s.icon;
                const isActive = activeStep === s.num;
                const isDone = stepDoneMap[s.num] && activeStep > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setActiveStep(s.num)}
                    className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition ${
                      isActive
                        ? "border-[#017F80] bg-white dark:bg-[#011424] text-[#01223F] dark:text-white shadow-sm"
                        : isDone
                          ? "border-[#017F80]/30 bg-[#017F80]/5 text-[#017F80] dark:text-[#00CDAC]"
                          : "border-slate-200/70 dark:border-white/10 bg-white/60 dark:bg-[#011424]/50 text-slate-400"
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Icon className="w-3.5 h-3.5 shrink-0" />}
                    <span className="hidden sm:inline truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Guest Checkout enabled — no blocking login wall */}

          {/* Main Split: Left = Focused Step, Right = Minimalist Live Dossier */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-3">
              {viewMode === "chat" ? (
                <>
                  {/* STEP 1: Name Check */}
                  {activeStep > 1 && step1Complete ? (
                    <CollapsedStep
                      num="01"
                      title="Name"
                      summary={nameSkipped ? "Eigener Name" : nameResult?.name || form.trade_name}
                      onEdit={() => setActiveStep(1)}
                    />
                  ) : (
                    <Card className="border-slate-200/90 dark:border-white/10 shadow-sm">
                      <CardContent className="p-5 sm:p-6">
                        <StepPrompt
                          title="Geschäftsbezeichnung prüfen"
                          tip="Live-Check auf Rechtsformzusätze (§ 18 HGB), Heilberufs-Begriffe, ORIVE-Verzeichnis & .de/.com-Domains. Optional bei Einzelunternehmen."
                        />
                        <div className="flex gap-2">
                          <Input
                            value={form.trade_name}
                            onChange={(e) => {
                              setForm({ ...form, trade_name: e.target.value });
                              setNameSkipped(false);
                            }}
                            placeholder="z. B. Somatic Flow Studio"
                            className="h-11"
                          />
                          <Button
                            type="button"
                            disabled={nameChecking}
                            onClick={() => runLiveNameCheck(form.trade_name, country)}
                            className="h-11 px-4 bg-[#01223F] hover:bg-[#017F80] text-white shrink-0"
                          >
                            {nameChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                          </Button>
                        </div>

                        {nameResult && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {nameResult.checks.map((chk) => (
                              <Tooltip key={chk.id}>
                                <TooltipTrigger asChild>
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border cursor-help ${
                                      chk.status === "pass"
                                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                        : chk.status === "warn"
                                          ? "border-amber-200 bg-amber-50/70 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                                          : "border-red-200 bg-red-50/70 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                                    }`}
                                  >
                                    {chk.status === "pass" && <CheckCircle2 className="w-3.5 h-3.5" />}
                                    {chk.status === "warn" && <AlertTriangle className="w-3.5 h-3.5" />}
                                    {chk.status === "fail" && <XCircle className="w-3.5 h-3.5" />}
                                    {chk.title.split("(")[0].trim()}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs text-xs">{chk.detail}</TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        )}

                        <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setForm({ ...form, trade_name: "" });
                              setNameResult(null);
                              setNameSkipped(true);
                              setActiveStep(2);
                            }}
                            className="text-xs text-slate-400 hover:text-[#01223F] dark:hover:text-white"
                          >
                            Überspringen (nur eigener Name)
                          </button>
                          <Button
                            type="button"
                            disabled={!nameResult || nameResult.status === "blocked"}
                            onClick={() => setActiveStep(2)}
                            size="sm"
                            className="bg-[#01223F] hover:bg-[#017F80] text-white"
                          >
                            Weiter
                            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* STEP 2: Country & Package */}
                  {activeStep > 2 ? (
                    <CollapsedStep
                      num="02"
                      title="Land & Paket"
                      summary={`${selectedCountry.flag} ${selectedCountry.code} · ${selectedTier.name} (€${selectedTier.priceEur})`}
                      onEdit={() => setActiveStep(2)}
                    />
                  ) : activeStep === 2 ? (
                    <Card className="border-slate-200/90 dark:border-white/10 shadow-sm">
                      <CardContent className="p-5 sm:p-6 space-y-5">
                        <StepPrompt
                          title="Wohnsitz & Paket wählen"
                          tip="Einzelunternehmen sind immer an deinen tatsächlichen Wohnsitz gebunden. Aktuell ist DE live."
                        />

                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                          {COUNTRIES.map((c) => (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => setCountry(c.code)}
                              className={`p-2.5 rounded-xl border text-center transition ${
                                country === c.code
                                  ? "border-[#017F80] bg-[#017F80]/5"
                                  : "border-slate-200/80 dark:border-white/10"
                              } ${!c.live ? "opacity-60" : ""}`}
                            >
                              <div className="text-lg">{c.flag}</div>
                              <div className="text-xs font-semibold mt-1">{c.code}</div>
                              <div className="text-[10px] text-slate-400">{c.live ? "Live" : "Bald"}</div>
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {TIERS.map((t) => (
                            <Tooltip key={t.id}>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => setTier(t.id)}
                                  className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                                    tier === t.id
                                      ? "border-[#017F80] bg-[#017F80]/5 ring-1 ring-[#017F80]/20"
                                      : "border-slate-200/80 dark:border-white/10 hover:border-slate-300"
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-semibold">{t.name}</span>
                                      {t.badge && <Badge className="bg-[#017F80] text-white text-[9px] px-1.5 py-0">Top</Badge>}
                                    </div>
                                    <div className="text-lg font-semibold mt-1">€{t.priceEur}</div>
                                    <ul className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                      {t.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-1.5">
                                          <CheckCircle2 className="w-3 h-3 text-[#017F80] dark:text-[#00CDAC] shrink-0 mt-0.5" />
                                          <span className="leading-tight">{feat}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </button>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs text-xs">{t.tip}</TooltipContent>
                            </Tooltip>
                          ))}
                        </div>

                        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-white/10">
                          <Button
                            type="button"
                            disabled={!selectedCountry.live}
                            onClick={() => setActiveStep(3)}
                            size="sm"
                            className="bg-[#01223F] hover:bg-[#017F80] text-white"
                          >
                            Weiter
                            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ) : null}

                  {/* STEP 3: Person & Address */}
                  {activeStep > 3 && step3Complete ? (
                    <CollapsedStep
                      num="03"
                      title="Person"
                      summary={`${form.legal_first_name} ${form.legal_last_name} · ${form.postal_code} ${form.city}`}
                      onEdit={() => setActiveStep(3)}
                    />
                  ) : activeStep === 3 ? (
                    <Card className="border-slate-200/90 dark:border-white/10 shadow-sm">
                      <CardContent className="p-5 sm:p-6">
                        <StepPrompt
                          title="Person & Anschrift"
                          tip="Wird 1:1 für dein DE-Gründungspaket und die IDnow-Identifizierung genutzt."
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input placeholder="Vorname *" value={form.legal_first_name} onChange={(e) => setForm({ ...form, legal_first_name: e.target.value })} />
                          <Input placeholder="Nachname *" value={form.legal_last_name} onChange={(e) => setForm({ ...form, legal_last_name: e.target.value })} />
                          <Input type="date" aria-label="Geburtsdatum" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                          <Input placeholder="Staatsangehörigkeit *" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
                          <Input type="email" placeholder="E-Mail *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                          <Input placeholder="Telefon (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                          <Input className="sm:col-span-2" placeholder="Straße & Hausnummer *" value={form.street_address} onChange={(e) => setForm({ ...form, street_address: e.target.value })} />
                          <Input placeholder="PLZ *" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
                          <Input placeholder="Ort *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                        </div>
                        <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                          <Checkbox checked={followupOptIn} onCheckedChange={(v) => setFollowupOptIn(Boolean(v))} />
                          <span>Bei Unterbrechung einmalig per E-Mail an meinen gespeicherten Stand erinnern (jederzeit widerrufbar)</span>
                        </label>
                        <div className="mt-4 flex justify-end pt-4 border-t border-slate-100 dark:border-white/10">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              if (!step3Complete) {
                                toast.error("Bitte alle Pflichtfelder (*) ausfüllen.");
                                return;
                              }
                              setActiveStep(4);
                            }}
                            className="bg-[#01223F] hover:bg-[#017F80] text-white"
                          >
                            Weiter
                            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ) : null}

                  {/* STEP 4: Activity & Tax */}
                  {activeStep > 4 && step4Complete ? (
                    <CollapsedStep
                      num="04"
                      title="Tätigkeit"
                      summary={`${form.activity_description.slice(0, 48)}… · ${form.kleinunternehmer_opt_in ? "§ 19 UStG" : "Regel"}`}
                      onEdit={() => setActiveStep(4)}
                    />
                  ) : activeStep === 4 ? (
                    <Card className="border-slate-200/90 dark:border-white/10 shadow-sm">
                      <CardContent className="p-5 sm:p-6 space-y-4">
                        <StepPrompt
                          title="Tätigkeit & Steuer-Option"
                          tip="Hilft bei der Einordnung Freiberufler (§ 18 EStG) vs. Gewerbe (§ 14 GewO) und dem WZ-2008 Code."
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {ACTIVITY_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.label}
                              type="button"
                              onClick={() => setForm({ ...form, activity_description: tpl.text })}
                              className="text-[11px] px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#02182B] hover:border-[#017F80] text-slate-600 dark:text-slate-300"
                            >
                              + {tpl.label}
                            </button>
                          ))}
                        </div>
                        <Textarea
                          rows={3}
                          placeholder="Beschreibe deine Facilitator-Tätigkeit in 1–2 Sätzen *"
                          value={form.activity_description}
                          onChange={(e) => setForm({ ...form, activity_description: e.target.value })}
                        />
                        {/* Smart contextual upgrade hint when mixed/borderline activity detected on free Starter tier */}
                        {tier === "basic" &&
                          /(retreat|produkt|shop|verkauf|online|kurs|therap|heil|handel|gastro)/i.test(form.activity_description) && (
                            <div className="p-3.5 rounded-xl border border-[#017F80]/30 bg-[#017F80]/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                              <div className="text-[#01223F] dark:text-slate-200">
                                <span className="font-semibold text-[#017F80] dark:text-[#00CDAC]">Grenzbereich erkannt: </span>
                                Kombinationen aus Retreats, Kursen oder Verkauf berühren oft Freiberufler (§ 18 EStG) vs. Gewerbe (§ 14 GewO).
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setTier("professional");
                                  toast.success("Auf Professional (€79 inkl. HITL-Prüfung) gewechselt.");
                                }}
                                className="h-8 text-[11px] border-[#017F80] text-[#017F80] hover:bg-[#017F80] hover:text-white shrink-0"
                              >
                                HITL-Prüfung hinzufügen (€79)
                              </Button>
                            </div>
                          )}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <Label className="text-[11px] text-slate-400">Beginn *</Label>
                            <Input type="date" value={form.planned_start_date} onChange={(e) => setForm({ ...form, planned_start_date: e.target.value })} />
                          </div>
                          <div>
                            <Label className="text-[11px] text-slate-400">Umsatz/Jahr (€)</Label>
                            <Input type="number" min={0} value={form.estimated_annual_revenue_eur} onChange={(e) => setForm({ ...form, estimated_annual_revenue_eur: e.target.value })} />
                          </div>
                          <div>
                            <Label className="text-[11px] text-slate-400">Steuer-ID (optional)</Label>
                            <Input placeholder="11-stellig" value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
                          <div className="flex items-center gap-2">
                            <Checkbox checked={form.kleinunternehmer_opt_in} onCheckedChange={(v) => setForm({ ...form, kleinunternehmer_opt_in: Boolean(v) })} />
                            <span>§ 19 UStG (Kleinunternehmer)</span>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button type="button" className="text-slate-400 hover:text-[#017F80]">
                                  <HelpCircle className="w-3.5 h-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs text-xs">
                                Keine Umsatzsteuer auf Rechnungen &amp; keine laufenden USt-Voranmeldungen unterhalb der gesetzlichen Grenze.
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <Checkbox checked={form.is_side_business} onCheckedChange={(v) => setForm({ ...form, is_side_business: Boolean(v) })} />
                            <span>Nebenerwerb</span>
                          </label>
                        </div>

                        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-white/10">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              if (!step4Complete) {
                                toast.error("Mindestens 15 Zeichen zur Tätigkeit angeben.");
                                return;
                              }
                              setActiveStep(5);
                            }}
                            className="bg-[#01223F] hover:bg-[#017F80] text-white"
                          >
                            Weiter
                            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ) : null}

                  {/* STEP 5: Legal & Stripe */}
                  {activeStep === 5 && (
                    <Card className="border-slate-200/90 dark:border-white/10 shadow-sm">
                      <CardContent className="p-5 sm:p-6 space-y-4">
                        <StepPrompt
                          title="Rechtliche Freigabe & Stripe"
                          tip="Nach Bestätigung wirst du PCI-konform zu Stripe Checkout weitergeleitet."
                        />
                        <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <Checkbox checked={form.accept_no_tax_advice} onCheckedChange={(v) => setForm({ ...form, accept_no_tax_advice: Boolean(v) })} />
                            <span>ORIVE erbringt keine individuelle Rechts- oder Steuerberatung (§ 3 StBerG / RDG).</span>
                          </label>
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <Checkbox checked={form.accept_agb} onCheckedChange={(v) => setForm({ ...form, accept_agb: Boolean(v) })} />
                            <span>Ich akzeptiere die AGB.</span>
                          </label>
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <Checkbox checked={form.accept_privacy} onCheckedChange={(v) => setForm({ ...form, accept_privacy: Boolean(v) })} />
                            <span>Ich stimme der Datenschutzerklärung &amp; IDnow-Identifizierung zu.</span>
                          </label>
                        </div>

                        <Button
                          type="button"
                          onClick={startStripeCheckout}
                          disabled={submitting || !step5Complete || !selectedCountry.live}
                          className="w-full h-11 bg-[#01223F] hover:bg-[#017F80] text-white font-semibold"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : selectedTier.priceEur === 0 ? (
                            <>
                              <ShieldCheck className="w-4 h-4 mr-2" />
                              Kostenlos abschließen (€0)
                              <ArrowRight className="w-3.5 h-3.5 ml-2" />
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 mr-2" />
                              Via Stripe bezahlen (€{selectedTier.priceEur})
                              <ArrowRight className="w-3.5 h-3.5 ml-2" />
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                /* COMPACT CLASSIC FORM */
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    startStripeCheckout();
                  }}
                  className="space-y-4"
                >
                  <Card>
                    <CardContent className="p-5 space-y-4">
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {COUNTRIES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => setCountry(c.code)}
                            className={`p-2 rounded-lg border text-center text-xs ${country === c.code ? "border-[#017F80] bg-[#017F80]/5" : "border-slate-200"}`}
                          >
                            {c.flag} {c.code}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {TIERS.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setTier(t.id)}
                            className={`p-3 rounded-lg border text-left text-xs ${tier === t.id ? "border-[#017F80] bg-[#017F80]/5" : "border-slate-200 dark:border-white/10"}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold">{t.name}</span>
                              <span className="font-semibold">€{t.priceEur}</span>
                            </div>
                            <ul className="mt-2 space-y-1 text-[11px] text-slate-500">
                              {t.features.map((feat) => (
                                <li key={feat}>✓ {feat}</li>
                              ))}
                            </ul>
                          </button>
                        ))}
                      </div>
                      <Separator />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input required placeholder="Vorname *" value={form.legal_first_name} onChange={(e) => setForm({ ...form, legal_first_name: e.target.value })} />
                        <Input required placeholder="Nachname *" value={form.legal_last_name} onChange={(e) => setForm({ ...form, legal_last_name: e.target.value })} />
                        <Input required type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                        <Input required placeholder="Staatsangehörigkeit *" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
                        <Input required type="email" placeholder="E-Mail *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        <Input placeholder="Geschäftsbezeichnung (optional)" value={form.trade_name} onChange={(e) => setForm({ ...form, trade_name: e.target.value })} />
                        <Input required className="sm:col-span-2" placeholder="Straße & Hausnummer *" value={form.street_address} onChange={(e) => setForm({ ...form, street_address: e.target.value })} />
                        <Input required placeholder="PLZ *" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
                        <Input required placeholder="Ort *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                      </div>
                      <Textarea required rows={3} placeholder="Tätigkeitsbeschreibung *" value={form.activity_description} onChange={(e) => setForm({ ...form, activity_description: e.target.value })} />
                      <div className="space-y-2 text-xs">
                        <label className="flex items-center gap-2"><Checkbox checked={form.accept_no_tax_advice} onCheckedChange={(v) => setForm({ ...form, accept_no_tax_advice: Boolean(v) })} /> Kein Ersatz für Rechts-/Steuerberatung (§ 3 StBerG / RDG).</label>
                        <label className="flex items-center gap-2"><Checkbox checked={form.accept_agb} onCheckedChange={(v) => setForm({ ...form, accept_agb: Boolean(v) })} /> AGB akzeptieren.</label>
                        <label className="flex items-center gap-2"><Checkbox checked={form.accept_privacy} onCheckedChange={(v) => setForm({ ...form, accept_privacy: Boolean(v) })} /> Datenschutz &amp; IDnow zustimmen.</label>
                      </div>
                      <Button type="submit" disabled={submitting || !selectedCountry.live} className="w-full h-11 bg-[#01223F] hover:bg-[#017F80] text-white">
                        {submitting ? "Weiter..." : `Via Stripe bezahlen (€${selectedTier.priceEur})`}
                      </Button>
                    </CardContent>
                  </Card>
                </form>
              )}
            </div>

            {/* RIGHT: MINIMALIST LIVE DOSSIER */}
            <div className="lg:col-span-4">
              <Card className="sticky top-6 border-slate-200/80 dark:border-white/10">
                <CardContent className="p-5 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-[#01223F] dark:text-white">Dossier</span>
                    <span className="font-mono text-[#017F80] dark:text-[#00CDAC]">{completedCount}/5</span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div className="h-full bg-[#017F80] transition-all" style={{ width: `${(completedCount / 5) * 100}%` }} />
                  </div>

                  <dl className="space-y-2">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Name</dt>
                      <dd className="font-medium truncate max-w-[160px]">{form.trade_name.trim() || (nameSkipped ? "Eigener Name" : "–")}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Land</dt>
                      <dd className="font-medium">{selectedCountry.flag} {selectedCountry.code}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Paket</dt>
                      <dd className="font-medium">{selectedTier.name}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Gründer</dt>
                      <dd className="font-medium truncate max-w-[160px]">{form.legal_first_name || form.legal_last_name ? `${form.legal_first_name} ${form.legal_last_name}`.trim() : "–"}</dd>
                    </div>
                  </dl>

                  <Separator />

                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">Einmalig</span>
                    <span className="text-lg font-semibold text-[#01223F] dark:text-white">€{selectedTier.priceEur}</span>
                  </div>

                  {/* Minimalist Icon Badges with Tooltips for post-checkout steps */}
                  <div className="flex items-center justify-between gap-1.5 pt-2">
                    {[
                      { icon: Lock, label: "Stripe", tip: "PCI-konforme Zahlung & Beleg direkt über Stripe." },
                      { icon: UserCheck, label: "IDnow", tip: "Automatischer KYC-Link per E-Mail & im Dashboard (ca. 5 Min.)." },
                      { icon: FileCheck2, label: "HITL", tip: "Menschliche Prüfung & Freigabe im privaten Dokumentensafe (1–2 Werktage)." },
                    ].map((b) => (
                      <Tooltip key={b.label}>
                        <TooltipTrigger asChild>
                          <span className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300 cursor-help">
                            <b.icon className="w-3 h-3 text-[#017F80] dark:text-[#00CDAC]" />
                            {b.label}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs text-xs">{b.tip}</TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
