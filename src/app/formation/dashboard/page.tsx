"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Layout } from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  Clock,
  Download,
  AlertTriangle,
  ShieldCheck,
  FileText,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_LABELS: Record<string, { label: string; tone: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Entwurf", tone: "secondary" },
  payment_pending: { label: "Zahlung ausstehend", tone: "secondary" },
  paid: { label: "Bezahlt — KYC wird vorbereitet", tone: "default" },
  kyc_pending: { label: "IDnow-Identifizierung offen", tone: "default" },
  kyc_verified: { label: "Identität verifiziert", tone: "default" },
  ai_precheck_done: { label: "Vorprüfung abgeschlossen", tone: "default" },
  docs_generated: { label: "Dokumente generiert", tone: "default" },
  hitl_review: { label: "In menschlicher Prüfung (HITL)", tone: "default" },
  action_required: { label: "Rückfrage — Bitte ergänzen", tone: "destructive" },
  ready_for_self_filing: { label: "Geprüftes Paket bereit", tone: "default" },
  submitted_to_partner: { label: "An Partner übergeben", tone: "default" },
  registered: { label: "Registriert", tone: "default" },
  completed: { label: "Abgeschlossen", tone: "default" },
  rejected: { label: "Abgelehnt", tone: "destructive" },
  refunded: { label: "Erstattet", tone: "outline" },
};

const STEPPER_STAGES = [
  { key: "paid", label: "Bezahlt" },
  { key: "kyc", label: "IDnow KYC" },
  { key: "prep", label: "Vorprüfung & PDF" },
  { key: "hitl", label: "Menschliche Prüfung" },
  { key: "ready", label: "Paket bereit" },
  { key: "done", label: "Abgeschlossen" },
] as const;

function getStageIndex(status: string): number {
  switch (status) {
    case "draft":
    case "payment_pending":
      return -1;
    case "paid":
      return 0;
    case "kyc_pending":
      return 1;
    case "kyc_verified":
    case "ai_precheck_done":
    case "docs_generated":
      return 2;
    case "hitl_review":
    case "action_required":
      return 3;
    case "approved_for_submission":
    case "ready_for_self_filing":
    case "submitted_to_partner":
      return 4;
    case "registered":
    case "completed":
      return 5;
    default:
      return 0;
  }
}

function getNextActionHint(status: string): { title: string; body: string } {
  switch (status) {
    case "payment_pending":
      return {
        title: "Zahlungsbestätigung ausstehend",
        body: "Sobald Stripe deine Zahlung bestätigt hat, erstellen wir automatisch deinen IDnow-Identifizierungslink.",
      };
    case "paid":
      return {
        title: "IDnow-Sitzung wird vorbereitet",
        body: "Dein Zahlungseingang ist verbucht. In wenigen Augenblicken erscheint hier dein persönlicher IDnow-Link.",
      };
    case "kyc_pending":
      return {
        title: "Jetzt dran: Identifizierung via IDnow (ca. 5 Min.)",
        body: "Starte die Identifizierung über den Button unten. Direkt im Anschluss laufen Vorprüfung und PDF-Erstellung automatisch an.",
      };
    case "kyc_verified":
    case "ai_precheck_done":
    case "docs_generated":
    case "hitl_review":
      return {
        title: "ORIVE prüft deine Unterlagen (1–2 Werktage)",
        body: "Deine Identität ist bestätigt. Unser Team prüft dein erstelltes Paket im Human-in-the-Loop-Review auf Vollständigkeit. Du musst aktuell nichts tun.",
      };
    case "action_required":
      return {
        title: "Deine Mithilfe benötigt",
        body: "Bitte prüfe den konkreten Hinweis unten und speichere die Korrektur — danach erstellen wir dein Paket kostenlos neu.",
      };
    case "ready_for_self_filing":
      return {
        title: "Geprüftes Paket steht im Dokumentensafe bereit",
        body: "Lade dein PDF-Paket unten herunter und folge der Schritt-für-Schritt-Anleitung für Gewerbeamt (falls gewerblich) & ELSTER.",
      };
    default:
      return {
        title: "Status aktuell",
        body: "Alle dokumentierten Schritte findest du im Audit-Log weiter unten.",
      };
  }
}

export default function FormationDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cases, setCases] = useState<any[]>([]);
  const [correctionText, setCorrectionText] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadCases = useCallback(async (accessToken: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/formation/cases", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gründungsfälle konnten nicht geladen werden.");
      } else {
        setCases(data.cases || []);
      }
    } catch {
      toast.error("Netzwerkfehler beim Laden des Dashboards.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const accessToken = data.session?.access_token ?? null;
      setToken(accessToken);
      if (accessToken) {
        loadCases(accessToken);
      } else {
        setLoading(false);
      }
    });
  }, [loadCases]);

  const handleSaveCorrection = async (caseId: string) => {
    if (!token) return;
    const activity_description = (correctionText[caseId] || "").trim();
    if (activity_description.length < 15) {
      toast.error("Bitte gib mindestens 15 Zeichen an.");
      return;
    }
    setSavingId(caseId);
    try {
      const res = await fetch("/api/formation/cases", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ case_id: caseId, activity_description }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Speichern fehlgeschlagen.");
      } else {
        toast.success("Korrektur gespeichert.");
        await loadCases(token);
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 dark:bg-[#071322] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[#01223F] dark:text-white">
                Dein Gründungs-Dashboard
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Echtzeit-Status, IDnow-Identifizierung und dein privater Dokumentensafe.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {token && (
                <Button variant="outline" size="sm" onClick={() => loadCases(token)}>
                  <RefreshCw className="w-4 h-4 mr-1.5" />
                  Aktualisieren
                </Button>
              )}
              <Button asChild size="sm" className="bg-[#01223F] hover:bg-[#017F80] text-white">
                <Link href="/formation/checkout">Neue Gründung starten</Link>
              </Button>
            </div>
          </div>

          {!loading && !token && (
            <Card>
              <CardContent className="p-8 text-center space-y-4">
                <ShieldCheck className="w-10 h-10 mx-auto text-[#017F80]" />
                {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("magic_link_sent") === "1" ? (
                  <>
                    <h2 className="text-lg font-semibold text-[#01223F] dark:text-white">
                      Dein Gründungsfall wurde angelegt!
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                      Wir haben dir soeben einen sicheren <strong>1-Klick-Magic-Link</strong> an deine E-Mail-Adresse geschickt.
                      Klicke auf den Link in deinem Postfach, um direkt auf dein Dashboard und dein PDF-Paket zuzugreifen.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Bitte melde dich an, um deine Gründungsfälle und privaten Dokumente einzusehen.
                    </p>
                    <Button asChild>
                      <Link href="/auth?redirect=/formation/dashboard">Zum Login</Link>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {loading && (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">Lade Gründungsdaten...</CardContent>
            </Card>
          )}

          {!loading && token && cases.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center space-y-4">
                <FileText className="w-10 h-10 mx-auto text-slate-400" />
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Du hast noch keinen Gründungsfall angelegt.
                </p>
                <Button asChild>
                  <Link href="/formation/checkout">Einzelunternehmen (DE) starten</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {cases.map((c) => {
            const st = STATUS_LABELS[c.status] || { label: c.status, tone: "secondary" as const };
            return (
              <Card key={c.id} className="overflow-hidden">
                <CardHeader className="border-b bg-white dark:bg-[#011424]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">
                        Einzelunternehmen ({c.country}) — {c.intake?.trade_name || `${c.intake?.legal_first_name || ""} ${c.intake?.legal_last_name || ""}`}
                      </CardTitle>
                      <CardDescription className="text-xs font-mono mt-1">
                        Case-ID: {c.id} · Paket: {c.tier} · €{(c.amount_cents / 100).toFixed(2)}
                      </CardDescription>
                    </div>
                    <Badge variant={st.tone}>{st.label}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
                  {/* Visual 6-stage predictability stepper */}
                  {(() => {
                    const activeIdx = getStageIndex(c.status);
                    const hint = getNextActionHint(c.status);
                    return (
                      <div className="space-y-4">
                        <ol className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                          {STEPPER_STAGES.map((stage, idx) => {
                            const isDone = idx < activeIdx || (idx === 5 && activeIdx === 5);
                            const isCurrent = idx === activeIdx && idx !== 5;
                            const isAlert = isCurrent && c.status === "action_required";
                            return (
                              <li
                                key={stage.key}
                                className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 ${
                                  isAlert
                                    ? "border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200"
                                    : isCurrent
                                      ? "border-[#017F80] bg-[#017F80]/10 text-[#01223F] dark:text-white"
                                      : isDone
                                        ? "border-[#017F80]/30 bg-[#017F80]/5 text-[#017F80] dark:text-[#00CDAC]"
                                        : "border-slate-200/80 dark:border-white/10 text-slate-400"
                                }`}
                              >
                                <span className="font-mono text-[10px]">{idx + 1}.</span>
                                <span className="truncate">{stage.label}</span>
                              </li>
                            );
                          })}
                        </ol>

                        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#02182B] border border-slate-200/80 dark:border-white/10">
                          <p className="text-xs font-semibold text-[#01223F] dark:text-white">{hint.title}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{hint.body}</p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* IDnow Action */}
                  {c.status === "kyc_pending" && c.idnow_ident_id && (
                    <div className="p-4 rounded-lg border border-[#017F80]/30 bg-[#017F80]/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-sm">
                        <p className="font-medium text-[#01223F] dark:text-white">
                          Nächster Schritt: Identifizierung über IDnow
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Ident-ID: <span className="font-mono">{c.idnow_ident_id}</span>
                        </p>
                      </div>
                      <Button asChild size="sm">
                        <a
                          href={`https://go.idnow.de/identifications/${c.idnow_ident_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          IDnow starten
                          <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                        </a>
                      </Button>
                    </div>
                  )}

                  {/* Action Required / HITL Feedback */}
                  {c.status === "action_required" && (
                    <div className="p-4 rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/20 space-y-3">
                      <div className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Rückfrage aus der Prüfung</p>
                          <p className="text-xs mt-0.5">{c.hitl_notes || "Bitte ergänze deine Tätigkeitsbeschreibung."}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`fix-${c.id}`} className="text-xs">
                          Aktualisierte Tätigkeitsbeschreibung
                        </Label>
                        <Textarea
                          id={`fix-${c.id}`}
                          rows={3}
                          defaultValue={c.intake?.activity_description || ""}
                          onChange={(e) => setCorrectionText({ ...correctionText, [c.id]: e.target.value })}
                        />
                        <Button
                          size="sm"
                          disabled={savingId === c.id}
                          onClick={() => handleSaveCorrection(c.id)}
                        >
                          {savingId === c.id ? "Speichere..." : "Korrektur speichern"}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Approved Documents */}
                  <div>
                    <h3 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#017F80]" />
                      Freigegebene Dokumente (Dokumentensafe)
                    </h3>
                    {c.documents && c.documents.length > 0 ? (
                      <div className="space-y-2">
                        {c.documents.map((doc: any) => (
                          <div
                            key={doc.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-md border bg-white dark:bg-[#011424]"
                          >
                            <div>
                              <p className="text-sm font-medium">{doc.doc_type} (v{doc.version})</p>
                              <p className="text-[11px] font-mono text-slate-500">
                                SHA-256: {String(doc.sha256_checksum || "").slice(0, 16)}…
                              </p>
                            </div>
                            {doc.download_url && (
                              <Button asChild size="sm" variant="outline">
                                <a href={doc.download_url} target="_blank" rel="noopener noreferrer">
                                  <Download className="w-3.5 h-3.5 mr-1.5" />
                                  PDF herunterladen
                                </a>
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Dokumente werden hier nach erfolgreicher IDnow-Prüfung und menschlicher Freigabe bereitgestellt.
                      </p>
                    )}
                  </div>

                  {/* Audit Timeline */}
                  {c.audit_log && c.audit_log.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold mb-2">Verlauf (Audit-Log)</h3>
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                        {c.audit_log.slice(0, 8).map((ev: any) => (
                          <li key={ev.id} className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#017F80] shrink-0" />
                            <span className="font-mono text-[11px] text-slate-400">
                              {new Date(ev.created_at).toLocaleString("de-DE")}
                            </span>
                            <span className="font-medium">{ev.event_type}</span>
                            {ev.to_status && <span className="text-slate-400">→ {ev.to_status}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
