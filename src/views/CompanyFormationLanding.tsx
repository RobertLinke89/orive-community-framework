"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  HelpCircle,
  KeyRound,
  Lock,
  Rocket,
  Scale,
  Search,
  Server,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useLanguage } from "@/hooks/useLanguage";

type CountryCode = "DE" | "AT" | "ES" | "PT" | "NL" | "CY";

function BrandMark({ src, className = "h-3.5 w-3.5" }: { src: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

const TRUST_BADGES = [
  {
    svg: "/partners/eidas.svg",
    labelDe: "eIDAS · IDnow KYC",
    labelEn: "eIDAS · IDnow KYC",
    tipDe: "Rechtssichere Identifizierung über IDnow. Ausweiskopien werden niemals in unserer Datenbank gespeichert.",
    tipEn: "Compliant identity verification via IDnow. ID scans are never stored in our database.",
  },
  {
    svg: "/partners/stripe.svg",
    labelDe: "Stripe PCI-DSS",
    labelEn: "Stripe PCI-DSS",
    tipDe: "Optionale Upgrades laufen ausschließlich über Stripe Checkout — keine Kreditkartendaten bei ORIVE.",
    tipEn: "Optional upgrades run exclusively via Stripe Checkout — no card data touches ORIVE.",
  },
  {
    svg: "/partners/europeanunion.svg",
    labelDe: "EU-Hosting · DSGVO",
    labelEn: "EU Hosting · GDPR",
    tipDe: "Alle Daten und dein privater Dokumentensafe liegen zugriffsgeschützt (RLS) auf EU-Servern.",
    tipEn: "All data and your private document vault are stored on EU servers with strict RLS.",
  },
  {
    icon: FileCheck2,
    labelDe: "Human-in-the-Loop",
    labelEn: "Human-in-the-Loop",
    tipDe: "Ab Professional prüft ein Mensch dein fertiges PDF-Paket vor Auslieferung auf Vollständigkeit.",
    tipEn: "From Professional upward, a human reviews your finished PDF pack before release.",
  },
  {
    icon: Scale,
    labelDe: "StBerG- & RDG-konform",
    labelEn: "StBerG & RDG Compliant",
    tipDe: "Klare Trennung: strukturierte Vorbereitung & geführtes Self-Filing statt unerlaubter Steuerberatung.",
    tipEn: "Clear legal boundary: structured preparation & guided self-filing, no legal grey zones.",
  },
];

const WHY_DIGITAL: Array<{ icon: LucideIcon; titleDe: string; titleEn: string; descDe: string; descEn: string }> = [
  {
    icon: Rocket,
    titleDe: "0 € Einstieg statt Fehlgründung",
    titleEn: "€0 Start instead of costly mistakes",
    descDe: "Kein Notar, kein Stammkapital. Du startest kostenlos mit deinem Einzelunternehmen statt zu früh eine teure GmbH zu gründen.",
    descEn: "No notary, no share capital. Start free as a sole proprietor instead of over-incorporating too early.",
  },
  {
    icon: Search,
    titleDe: "Weniger Fehler bei Amt & ELSTER",
    titleEn: "Fewer filing mistakes",
    descDe: "Geführte Erfassung inkl. Namenscheck, WZ-Code-Hinweis & Kleinunternehmer-Prüfung (§ 19 UStG) statt Formular-Rätsel.",
    descEn: "Guided intake with live name check, activity code hints & VAT threshold clarity instead of guesswork.",
  },
  {
    icon: FileCheck2,
    titleDe: "Deterministisch + Menschlich geprüft",
    titleEn: "Deterministic + Human-reviewed",
    descDe: "Deine PDFs werden 1:1 aus validierten Feldern erzeugt (0 % KI-Halluzination) und auf Wunsch von unserem Ops-Team geprüft.",
    descEn: "PDFs are generated 1:1 from validated fields (zero hallucination) and human-reviewed before release.",
  },
  {
    icon: ShieldCheck,
    titleDe: "Volle Planbarkeit & Audit-Log",
    titleEn: "Predictable & audit-logged",
    descDe: "Jeder Schritt ist live im Dashboard sichtbar und mit Zeitstempel sowie SHA-256-Prüfsumme revisionssicher dokumentiert.",
    descEn: "Every step is tracked live in your dashboard with timestamps and SHA-256 document checksums.",
  },
];

const PILLARS = [
  {
    num: "01",
    icon: Rocket,
    titleDe: "Starten (0 € Vorbereitung)",
    titleEn: "Start (€0 Preparation)",
    itemsDe: [
      { title: "Live-Namenscheck", body: "Sofortige Prüfung auf Rechtsformzusätze (§ 18 HGB), Heilberufs-Begriffe, 28.000+ ORIVE-Facilitators & .de/.com-Domains." },
      { title: "Geführter Assistent ohne Login-Wand", body: "In 5 klaren Schritten mit mitwachsendem Live-Dossier — direkt abschließbar ohne vorherige Registrierung." },
      { title: "Deterministisches DE-PDF-Paket", body: "Aus deinen validierten Angaben entsteht serverseitig dein strukturiertes Einreichungspaket für Gewerbeamt & ELSTER." },
    ],
    itemsEn: [
      { title: "Live Name Check", body: "Instant check for legal suffixes, regulated health titles, 28,000+ ORIVE facilitators & .de/.com domains." },
      { title: "Guided Assistant without Login Wall", body: "5 clear steps with a live dossier — complete directly without prior account creation." },
      { title: "Deterministic DE PDF Pack", body: "Server-side PDF generation directly from your validated fields for trade office & ELSTER." },
    ],
  },
  {
    num: "02",
    icon: ShieldCheck,
    titleDe: "Absichern (KYC, HITL & Dokumentensafe)",
    titleEn: "Comply (KYC, HITL & Private Vault)",
    itemsDe: [
      { title: "IDnow Identifizierung (KYC)", body: "Rechtssichere Online-Identifizierung in ca. 5 Minuten. Ausweisdaten bleiben geschützt bei IDnow." },
      { title: "Human-in-the-Loop Freigabe", body: "Unser internes Team prüft Angaben, WZ-Code & Vollständigkeit persönlich — bei Rückfragen meldest du dich direkt im Dashboard." },
      { title: "Privater EU-Dokumentensafe", body: "Alle PDFs liegen verschlüsselt im privaten Storage mit Row-Level Security und kurzlebigen 5-Minuten-Download-Links." },
    ],
    itemsEn: [
      { title: "IDnow Verification (KYC)", body: "Compliant online verification in ~5 minutes. ID scans remain safely with IDnow." },
      { title: "Human-in-the-Loop Approval", body: "Our internal ops team reviews completeness and activity codes before releasing your documents." },
      { title: "Private EU Document Vault", body: "All PDFs are stored encrypted with Row-Level Security and 5-minute signed download links." },
    ],
  },
  {
    num: "03",
    icon: TrendingUp,
    titleDe: "Wachsen (ORIVE Ökosystem)",
    titleEn: "Grow (ORIVE Ecosystem)",
    itemsDe: [
      { title: "ORIVE Facilitator-Profil", body: "Nahtlose Verknüpfung mit deinem Profil im europäischen ORIVE-Verzeichnis für Sessions, Workshops & Retreats." },
      { title: "Saubere Basis für Steuerberater & Bank", body: "Mit deinem strukturierten Dossier und Nachweis-Safe eröffnest du dein Geschäftskonto und übergibst sauber an Steuerberater." },
    ],
    itemsEn: [
      { title: "ORIVE Facilitator Profile", body: "Seamless link to your profile in the European ORIVE directory for sessions, workshops & retreats." },
      { title: "Clean Foundation for Bank & Tax Advisor", body: "Use your structured dossier and vault to open a business account or onboard a tax advisor effortlessly." },
    ],
  },
];

const DOCUMENT_BLOCKS = [
  {
    icon: Search,
    titleDe: "Namenscheck-Protokoll",
    titleEn: "Name Check Protocol",
    metaDe: "Rechtsform · Verzeichnis · .de/.com",
    metaEn: "Legal form · Directory · .de/.com",
    badge: "Check",
  },
  {
    icon: FileText,
    titleDe: "Validiertes Stammdaten-Dossier",
    titleEn: "Validated Master Data Dossier",
    metaDe: "Person · Anschrift · Tätigkeit · Beginn",
    metaEn: "Person · Address · Activity · Start",
    badge: "PDF",
  },
  {
    icon: FileCheck2,
    titleDe: "Gewerbeanmeldung Vorlage (GewA 1)",
    titleEn: "Trade Registration Draft (GewA 1)",
    metaDe: "Falls gewerblich (§ 14 GewO)",
    metaEn: "If trade activity applies",
    badge: "Vorlage",
  },
  {
    icon: Scale,
    titleDe: "ELSTER Ausfüllhilfe & Leitfaden",
    titleEn: "ELSTER Filing Guide",
    metaDe: "Steuerliche Erfassung · § 19 UStG",
    metaEn: "Tax registration · VAT option",
    badge: "Guide",
  },
  {
    icon: UserCheck,
    titleDe: "IDnow KYC-Nachweis",
    titleEn: "IDnow KYC Proof",
    metaDe: "Verifizierungs-ID · ab Professional",
    metaEn: "Verification ID · from Professional",
    badge: "KYC",
  },
  {
    icon: Lock,
    titleDe: "Unveränderliches Audit-Log",
    titleEn: "Immutable Audit Log",
    metaDe: "Zeitstempel · SHA-256 · Freigabe",
    metaEn: "Timestamps · SHA-256 · Approval",
    badge: "Nachweis",
  },
];

const STEPS: Array<{
  num: string;
  icon: LucideIcon;
  titleDe: string;
  titleEn: string;
  timeDe: string;
  timeEn: string;
  actorDe: string;
  actorEn: string;
  outputDe: string;
  outputEn: string;
  tipDe: string;
  tipEn: string;
}> = [
  {
    num: "01",
    icon: Search,
    titleDe: "Namenscheck",
    titleEn: "Name Check",
    timeDe: "Sofort",
    timeEn: "Instant",
    actorDe: "Du · Live-API",
    actorEn: "You · Live API",
    outputDe: "Rechtsform- & .de/.com-Ergebnis",
    outputEn: "Legal & .de/.com status",
    tipDe: "Live-Prüfung auf Rechtsformzusätze (§ 18 HGB), geschützte Heilberufs-Begriffe, 28.000+ ORIVE-Facilitators & .de/.com-Domains.",
    tipEn: "Live check for legal suffixes, regulated health titles, 28,000+ ORIVE facilitators & .de/.com domains.",
  },
  {
    num: "02",
    icon: CreditCard,
    titleDe: "Intake (0 €)",
    titleEn: "Intake (€0)",
    timeDe: "10 Min.",
    timeEn: "10 min",
    actorDe: "Geführter Assistent",
    actorEn: "Guided Assistant",
    outputDe: "Validiertes Live-Dossier + Magic-Link",
    outputEn: "Validated dossier + Magic Link",
    tipDe: "Geführte Datenerfassung ohne Login-Wand. Starter dauerhaft kostenlos (0 €), optionale HITL-Upgrades PCI-konform über Stripe.",
    tipEn: "Guided intake with zero login wall. Starter is €0 forever; optional HITL upgrades via Stripe.",
  },
  {
    num: "03",
    icon: UserCheck,
    titleDe: "IDnow KYC",
    titleEn: "IDnow KYC",
    timeDe: "5 Min.",
    timeEn: "5 min",
    actorDe: "Du + IDnow (eIDAS)",
    actorEn: "You + IDnow (eIDAS)",
    outputDe: "Verifizierungs-ID (keine Ausweiskopie bei ORIVE)",
    outputEn: "Verification ID (no ID scan stored at ORIVE)",
    tipDe: "Ab Professional: persönlicher IDnow-Link per E-Mail & im Dashboard zur rechtssicheren Online-Identifizierung.",
    tipEn: "From Professional: personal IDnow verification link via email & dashboard.",
  },
  {
    num: "04",
    icon: FileCheck2,
    titleDe: "PDF & Review",
    titleEn: "PDF & Review",
    timeDe: "1–2 Tage",
    timeEn: "1–2 days",
    actorDe: "Server + Mensch (HITL)",
    actorEn: "Server + Human (HITL)",
    outputDe: "SHA-256 PDF-Paket im privaten Safe",
    outputEn: "SHA-256 PDF pack in private vault",
    tipDe: "Deterministisches PDF-Paket aus deinen validierten Daten (0 % KI-Halluzination) + persönliche Human-in-the-Loop-Freigabe.",
    tipEn: "Deterministic PDF pack from validated fields (zero hallucination) + human-in-the-loop approval.",
  },
  {
    num: "05",
    icon: FileText,
    titleDe: "Einreichung",
    titleEn: "Submission",
    timeDe: "15 Min.",
    timeEn: "15 min",
    actorDe: "Du (Self-Filing)",
    actorEn: "You (Self-Filing)",
    outputDe: "Gewerbeamt & ELSTER Schritt-für-Schritt",
    outputEn: "Trade office & ELSTER step-by-step",
    tipDe: "Download im privaten EU-Dokumentensafe inkl. exakter Ausfüllhilfe für Gewerbeamt (GewA 1) & ELSTER — 100 % StBerG-konform.",
    tipEn: "Download from your private EU vault with exact filing guide for trade office & ELSTER.",
  },
];

const COUNTRIES: Array<{
  code: CountryCode;
  region: "dach" | "south" | "benelux";
  flag: string;
  image: string;
  nameDe: string;
  nameEn: string;
  form: string;
  live: boolean;
  durationDe: string;
  durationEn: string;
  officialFeeDe: string;
  officialFeeEn: string;
  taxHighlightDe: string;
  taxHighlightEn: string;
  advantagesDe: string[];
  advantagesEn: string[];
  tipDe: string;
  tipEn: string;
}> = [
  {
    code: "DE",
    region: "dach",
    flag: "🇩🇪",
    image: "/countries/germany.jpg",
    nameDe: "Deutschland",
    nameEn: "Germany",
    form: "Einzelunternehmen (Freiberufler / Gewerbe)",
    live: true,
    durationDe: "1–3 Tage",
    durationEn: "1–3 days",
    officialFeeDe: "0 € / 20–60 €",
    officialFeeEn: "€0 / €20–60",
    taxHighlightDe: "§ 19 UStG (0 % USt.)",
    taxHighlightEn: "§ 19 VAT exempt",
    advantagesDe: [
      "0 € Starter-Paket & sofortiger Online-Start ohne Login",
      "Kein Notar, kein Stammkapital, kein Handelsregister",
      "Klare Trennung Freiberufler (§ 18 EStG) vs. Gewerbe",
    ],
    advantagesEn: [
      "€0 Starter pack & instant online start without login wall",
      "No notary, no share capital, no commercial register",
      "Clear Freelancer vs. Trade classification guidance",
    ],
    tipDe: "Live: Benötigt DE-Wohnsitz & Steuer-ID. Freiberufler zahlen 0 € Amtsgebühr.",
    tipEn: "Live: Requires German residence & Tax ID. Freelancers pay €0 government fees.",
  },
  {
    code: "AT",
    region: "dach",
    flag: "🇦🇹",
    image: "/countries/austria.jpg",
    nameDe: "Österreich",
    nameEn: "Austria",
    form: "Einzelunternehmen (EPU)",
    live: false,
    durationDe: "2–5 Tage",
    durationEn: "2–5 days",
    officialFeeDe: "0 € (NeuFöG)",
    officialFeeEn: "€0 (NeuFöG)",
    taxHighlightDe: "Kleinunternehmer & Pauschale",
    taxHighlightEn: "Small-biz VAT exempt",
    advantagesDe: [
      "Vollständig digital über ID Austria & GISA anmeldbar",
      "NeuFöG-Befreiung spart amtliche Gründungsgebühren",
      "Einfache Einnahmen-Ausgaben-Rechnung ohne Bilanzpflicht",
    ],
    advantagesEn: [
      "Fully digital filing via ID Austria & GISA",
      "NeuFöG waives official startup registration fees",
      "Simple cash-basis accounting without balance sheet",
    ],
    tipDe: "In Vorbereitung: GISA/USP & FinanzOnline (ID Austria).",
    tipEn: "Coming soon: GISA/USP & FinanzOnline (ID Austria).",
  },
  {
    code: "ES",
    region: "south",
    flag: "🇪🇸",
    image: "/countries/spain.jpg",
    nameDe: "Spanien",
    nameEn: "Spain",
    form: "Autónomo",
    live: false,
    durationDe: "2–4 Tage",
    durationEn: "2–4 days",
    officialFeeDe: "0 € Anmeldung",
    officialFeeEn: "€0 filing",
    taxHighlightDe: "Tarifa Plana (~80 €/M.)",
    taxHighlightEn: "Tarifa Plana (~€80/mo)",
    advantagesDe: [
      "Stark reduzierte Sozialabgaben (Tarifa Plana) im 1. Jahr",
      "Komplette Remote-Abwicklung über Partner-Gestoría",
      "Ideal für Retreat- & Workshop-Anbieter in Südeuropa",
    ],
    advantagesEn: [
      "Heavily reduced social security (Tarifa Plana) in year 1",
      "Full remote setup via licensed partner Gestoría",
      "Ideal for retreat & workshop facilitators in Southern Europe",
    ],
    tipDe: "In Vorbereitung: Über Partner-Gestoría (benötigt NIE).",
    tipEn: "Coming soon: Via local partner Gestoría (requires NIE).",
  },
  {
    code: "PT",
    region: "south",
    flag: "🇵🇹",
    image: "/countries/portugal.jpg",
    nameDe: "Portugal",
    nameEn: "Portugal",
    form: "Trabalhador Independente / ENI",
    live: false,
    durationDe: "1–3 Tage",
    durationEn: "1–3 days",
    officialFeeDe: "0 € Anmeldung",
    officialFeeEn: "€0 filing",
    taxHighlightDe: "12 Mon. 0 € Sozialabg.",
    taxHighlightEn: "12 mo €0 social sec.",
    advantagesDe: [
      "12 Monate Befreiung von der Segurança Social für Neugründer",
      "Digitale Rechnungen direkt über Recibos Verdes",
      "Vereinfachtes Steuerregime (Coeficiente) für Dienstleister",
    ],
    advantagesEn: [
      "12-month social security exemption for first-time founders",
      "Simple digital invoicing via Recibos Verdes",
      "Simplified tax coefficient regime for service providers",
    ],
    tipDe: "In Vorbereitung: Über Partner-Contabilista (benötigt NIF).",
    tipEn: "Coming soon: Via partner Contabilista (requires NIF).",
  },
  {
    code: "NL",
    region: "benelux",
    flag: "🇳🇱",
    image: "/countries/netherlands.jpg",
    nameDe: "Niederlande",
    nameEn: "Netherlands",
    form: "Eenmanszaak",
    live: false,
    durationDe: "3–7 Tage",
    durationEn: "3–7 days",
    officialFeeDe: "ca. 80 € (KVK)",
    officialFeeEn: "~€80 (KVK)",
    taxHighlightDe: "Startersaftrek & KOR",
    taxHighlightEn: "Startup deductions & KOR",
    advantagesDe: [
      "Ein KVK-Termin erledigt automatisch auch die Steueranmeldung",
      "Attraktive Gründer-Steuerfreibeträge (Startersaftrek)",
      "Hohe internationale B2B-Akzeptanz & klare Online-Prozesse",
    ],
    advantagesEn: [
      "One KVK appointment automatically registers tax & VAT",
      "Generous founder tax deductions (Startersaftrek)",
      "Strong international B2B trust & streamlined digital ops",
    ],
    tipDe: "In Vorbereitung: KVK-Terminvorbereitung (BSN & persönlicher Termin Pflicht).",
    tipEn: "Coming soon: KVK appointment prep (BSN & in-person visit required).",
  },
  {
    code: "CY",
    region: "south",
    flag: "🇨🇾",
    image: "/countries/cyprus.jpg",
    nameDe: "Zypern",
    nameEn: "Cyprus",
    form: "Sole Trader",
    live: false,
    durationDe: "3–5 Tage",
    durationEn: "3–5 days",
    officialFeeDe: "0 € / ~40–100 €",
    officialFeeEn: "€0 / ~€40–100",
    taxHighlightDe: "0 % ESt. bis 19.500 €",
    taxHighlightEn: "0% tax up to €19,500",
    advantagesDe: [
      "Hoher Einkommensteuer-Grundfreibetrag von 19.500 €",
      "Sehr niedrige laufende Buchhaltungs- & Verwaltungskosten",
      "Attraktiv für ortsunabhängige Online-Facilitators mit Wohnsitz",
    ],
    advantagesEn: [
      "High €19,500 tax-free personal income allowance",
      "Very low ongoing accounting and admin overhead",
      "Great fit for remote online facilitators residing in Cyprus",
    ],
    tipDe: "In Vorbereitung: Über lokalen Accountant (benötigt MEU1 & TIC).",
    tipEn: "Coming soon: Via local accountant (requires MEU1 & TIC).",
  },
];

const PACKAGES = [
  {
    id: "basic",
    name: "Starter",
    price: 0,
    timeDe: "Kostenlos · Sofort",
    timeEn: "Free · Instant",
    highlight: false,
    featuresDe: ["Live-Namenscheck & Intake", "DE-Gründungspaket (PDF)", "ELSTER & Gewerbeamt-Guide", "ORIVE Facilitator-Profil"],
    featuresEn: ["Live name check & intake", "DE filing pack (PDF)", "ELSTER & trade office guide", "ORIVE facilitator profile"],
  },
  {
    id: "professional",
    name: "Professional",
    price: 79,
    timeDe: "1–2 Tage",
    timeEn: "1–2 days",
    highlight: true,
    featuresDe: ["Alles aus Starter", "IDnow Identifizierung (KYC)", "Menschliche Prüfung (HITL)", "WZ-Code & § 18/§ 14 Check"],
    featuresEn: ["Everything in Starter", "IDnow verification (KYC)", "Human review (HITL)", "Activity code & status check"],
  },
  {
    id: "premium",
    name: "Concierge",
    price: 199,
    timeDe: "24–48 Std.",
    timeEn: "24–48h",
    highlight: false,
    featuresDe: ["Alles aus Professional", "Prioritäts-Review (24–48h)", "Begleitung bis Steuernummer", "Steuerberater-Übergabepaket"],
    featuresEn: ["Everything in Professional", "Priority review (24–48h)", "Support until tax ID", "Tax advisor handoff dossier"],
  },
];

const FAQS = [
  {
    qDe: "Warum Einzelunternehmen statt GmbH oder Auslandsfirma?",
    qEn: "Why Sole Proprietorship instead of GmbH?",
    aDe: "Kein Notar, kein Stammkapital, minimale laufende Kosten — ideal für startende Facilitators. Ein Einzelunternehmen ist rechtlich immer an deinen tatsächlichen Wohnsitz gebunden.",
    aEn: "No notary, no share capital, minimal ongoing costs — ideal for starting facilitators. Always tied to your country of residence.",
  },
  {
    qDe: "Wo werden meine Dokumente erstellt und gespeichert?",
    qEn: "Where are my documents generated and stored?",
    aDe: "Deine PDFs werden serverseitig auf EU-Servern deterministisch aus deinen Angaben erzeugt und in einem privaten Storage-Bucket mit Row-Level Security (RLS) und SHA-256-Prüfsumme abgelegt. Downloads laufen über 5-Minuten-Signed-URLs.",
    aEn: "Your PDFs are generated deterministically on EU servers and stored in a private RLS-protected bucket with SHA-256 checksums and 5-minute signed download links.",
  },
  {
    qDe: "Reicht ORIVE direkt beim Finanzamt ein?",
    qEn: "Does ORIVE file directly with the tax office?",
    aDe: "Nein — und genau das macht den Prozess rechtssicher (§ 3 StBerG). Du erhältst dein geprüftes Ausfüllpaket und reichst es anhand unserer exakten Anleitung selbst in ELSTER ein.",
    aEn: "No — keeping the process fully compliant with German tax law. You receive your checked filing pack and submit it in ELSTER using our step-by-step guide.",
  },
  {
    qDe: "Fallen zusätzliche Amtsgebühren an?",
    qEn: "Are there additional government fees?",
    aDe: "ELSTER ist kostenfrei. Nur bei gewerblicher Tätigkeit erhebt deine Gemeinde einmalig ca. 20–60 € direkt für die Gewerbeanmeldung.",
    aEn: "ELSTER is free. Only trade registrations incur a one-time municipal fee (~€20–€60 paid directly to the city).",
  },
];

export default function CompanyFormationLanding() {
  const router = useRouter();
  const { language } = useLanguage();
  const isDe = language !== "en";
  const t = (de: string, en: string) => (isDe ? de : en);
  const [proposedName, setProposedName] = useState("");
  const [openPillar, setOpenPillar] = useState<string>("01");
  const [countryRegion, setCountryRegion] = useState<"all" | "dach" | "south" | "benelux">("all");
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [stepsPaused, setStepsPaused] = useState<boolean>(false);

  const visibleCountries =
    countryRegion === "all" ? COUNTRIES : COUNTRIES.filter((c) => c.region === countryRegion);

  useEffect(() => {
    if (stepsPaused) return;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % STEPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [stepsPaused]);

  const currentStep = STEPS[activeStepIdx] || STEPS[0];

  const handleNameCheckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (proposedName.trim()) qs.set("name", proposedName.trim());
    qs.set("country", "DE");
    router.push(`/formation/check?${qs.toString()}`);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#011424] text-[#01223F] dark:text-white">
        {/* 1. HERO — Calm, high-trust, Name Check as entry point + high-res Pexels editorial backdrop */}
        <section className="relative isolate overflow-hidden border-b border-slate-200/70 dark:border-white/10">
          {/* High-res Pexels background photo with dual-mode editorial scrim */}
          <div className="pointer-events-none absolute inset-0 -z-10 select-none" aria-hidden="true">
            <picture>
              <source srcSet="/formation-hero.webp" type="image/webp" />
              <img
                src="/formation-hero.jpg"
                alt=""
                className="h-full w-full object-cover object-center scale-[1.02] opacity-25 dark:opacity-30"
              />
            </picture>
            {/* Light mode crisp architectural veil / Dark mode deep navy editorial veil */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/85 via-white/75 to-white dark:from-[#011424]/85 dark:via-[#011424]/75 dark:to-[#011424]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,205,172,0.10),transparent_60%)]" />
          </div>

          <div className="relative max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200/90 dark:border-white/15 bg-white/80 dark:bg-[#011424]/70 backdrop-blur-md text-xs font-medium text-slate-700 dark:text-slate-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#017F80] dark:text-[#00CDAC]" />
              {t("ORIVE Formation · Einzelunternehmen (DE) · Kostenlos starten (0 €)", "ORIVE Formation · Sole Proprietorship (DE) · Start Free (€0)")}
            </div>

            <h1 className="mt-6 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] max-w-2xl mx-auto">
              {t("Kostenlos gründen. Rechtssicher vorbereitet.", "Start for €0. Legally prepared.")}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              {t(
                "0 € im Starter-Paket — kein Login vorab, kein Notar, kein Stammkapital. Starte mit dem Live-Namenscheck.",
                "€0 in Starter — no login wall, no notary, no share capital. Start with the live name check."
              )}
            </p>

            {/* Primary Entry: Live Name Check Bar */}
            <form
              onSubmit={handleNameCheckSubmit}
              className="mt-8 p-1.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#02182B] shadow-sm flex flex-col sm:flex-row gap-2 max-w-xl mx-auto"
            >
              <Input
                value={proposedName}
                onChange={(e) => setProposedName(e.target.value)}
                placeholder={t("Wunschname (z. B. Somatic Flow Studio)", "Proposed name (e.g. Somatic Flow Studio)")}
                className="h-11 border-0 shadow-none focus-visible:ring-0 text-sm px-4"
                aria-label={t("Wunschname", "Proposed name")}
              />
              <Button
                type="submit"
                className="h-11 px-5 rounded-xl bg-[#01223F] hover:bg-[#017F80] dark:bg-white dark:text-[#01223F] dark:hover:bg-[#00CDAC] text-white font-medium shrink-0"
              >
                <Search className="w-4 h-4 mr-2" />
                {t("Namen prüfen", "Check Name")}
              </Button>
            </form>

            <div className="mt-4 flex items-center justify-center gap-5 text-xs text-slate-500">
              <Link href="/formation/checkout?country=DE&tier=basic" className="hover:text-[#01223F] dark:hover:text-white inline-flex items-center gap-1">
                {t("Direkt kostenlos starten (0 €)", "Start directly for €0")}
                <ArrowRight className="w-3 h-3" />
              </Link>
              <span className="text-slate-300 dark:text-white/20">·</span>
              <Link href="/formation/dashboard" className="hover:text-[#01223F] dark:hover:text-white">
                {t("Mein Dashboard", "My Dashboard")}
              </Link>
            </div>

            {/* Verified Trust Badges with Tooltips */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
              {TRUST_BADGES.map((badge) => {
                const Icon = badge.icon;
                return (
                  <Tooltip key={badge.labelDe}>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 cursor-help">
                        {badge.svg ? (
                          <BrandMark src={badge.svg} className="h-3.5 w-3.5 text-[#017F80] dark:text-[#00CDAC]" />
                        ) : Icon ? (
                          <Icon className="w-3.5 h-3.5 text-[#017F80] dark:text-[#00CDAC]" />
                        ) : null}
                        {t(badge.labelDe, badge.labelEn)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">{t(badge.tipDe, badge.tipEn)}</TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. WHY DIGITAL FORMATION — Clear value without clutter */}
        <section className="py-16 border-b border-slate-200/70 dark:border-white/10 bg-[#F7F9FB]/60 dark:bg-[#02182B]/40">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="max-w-xl mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                {t("Warum digital über ORIVE?", "Why go digital with ORIVE?")}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                {t("Der sauberste Weg in die Selbstständigkeit.", "The cleanest way to start solo.")}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {WHY_DIGITAL.map((item) => (
                <div
                  key={item.titleDe}
                  className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#011424]"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#017F80]/10 text-[#017F80] dark:text-[#00CDAC] flex items-center justify-center mb-3.5">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold">{t(item.titleDe, item.titleEn)}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t(item.descDe, item.descEn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. EDITORIAL DARK SECTION: Starten. Absichern. Wachsen. (from previous design, 100% honest) */}
        <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#011424]">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[58%] select-none" aria-hidden="true">
            <picture>
              <source srcSet="/formation-section-bg.webp" type="image/webp" />
              <img
                src="/formation-section-bg.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-[60%_16%] opacity-75"
              />
            </picture>
            <div className="absolute inset-y-0 left-0 w-[55%] bg-[linear-gradient(90deg,#011424_0%,rgba(1,20,36,0.92)_42%,rgba(1,20,36,0.4)_75%,transparent_100%)]" />
          </div>

          <div className="relative max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00CDAC]">
                {t("Was genau gemacht wird", "What happens behind the scenes")}
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                {t("Starten. Absichern. Wachsen.", "Start. Comply. Grow.")}
              </h2>

              <ol className="mt-8 border-t border-white/15">
                {PILLARS.map((pillar) => {
                  const isOpen = openPillar === pillar.num;
                  const items = isDe ? pillar.itemsDe : pillar.itemsEn;
                  return (
                    <li key={pillar.num} className={`border-b border-white/15 transition-colors ${isOpen ? "bg-white/[0.04]" : ""}`}>
                      <button
                        type="button"
                        onClick={() => setOpenPillar(pillar.num)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-4 text-left py-4 px-2"
                      >
                        <span className="font-mono text-xs text-[#00CDAC] w-6">{pillar.num}</span>
                        <span className="flex-1 text-sm sm:text-base font-semibold text-white">
                          {t(pillar.titleDe, pillar.titleEn)}
                        </span>
                        <pillar.icon className={`w-4 h-4 ${isOpen ? "text-[#00CDAC]" : "text-white/40"}`} />
                      </button>
                      {isOpen && (
                        <div className="pb-5 pl-10 pr-3 space-y-3 border-l border-[#00CDAC]/40 ml-3">
                          {items.map((it) => (
                            <div key={it.title}>
                              <div className="text-xs font-semibold text-white">{it.title}</div>
                              <p className="text-xs text-white/70 leading-relaxed mt-0.5">{it.body}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* 4. DOCUMENT VAULT & ARCHITECTURE: Where documents are created & stored */}
        <section className="py-16 border-b border-slate-200/70 dark:border-white/10">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                {t("Datensicherheit & Dokumenten-Architektur", "Security & Document Vault")}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                {t("Wo deine Unterlagen erstellt werden & sicher liegen.", "Where your documents are built & stored.")}
              </h2>
            </div>

            {/* 3 Infrastructure Transparency Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  icon: Server,
                  titleDe: "Serverseitige Erstellung (EU)",
                  titleEn: "Server-side Generation (EU)",
                  descDe: "Deine PDFs werden deterministisch aus deinen validierten Eingaben erzeugt — ohne fehleranfällige Browser-Bots oder KI-Texte in Pflichtfeldern.",
                  descEn: "PDFs are generated deterministically on EU servers from your validated fields — zero browser bots or AI hallucinations.",
                },
                {
                  icon: Database,
                  titleDe: "Privater Dokumentensafe (RLS)",
                  titleEn: "Private Document Vault (RLS)",
                  descDe: "Gespeichert in einem nicht-öffentlichen EU-Bucket mit Row-Level Security, SHA-256-Prüfsumme und zeitlich begrenzten 5-Minuten-Links.",
                  descEn: "Stored in a private EU bucket with Row-Level Security, SHA-256 checksums, and 5-minute signed links.",
                },
                {
                  icon: KeyRound,
                  titleDe: "Getrennte Identität & Zahlung",
                  titleEn: "Separated Identity & Payment",
                  descDe: "Ausweisdokumente verbleiben ausschließlich bei IDnow; Zahlungsdaten bei Stripe (PCI-DSS). Du greifst per Magic-Link auf dein Dashboard zu.",
                  descEn: "ID documents stay with IDnow; payments with Stripe (PCI-DSS). You access your dashboard via Magic Link.",
                },
              ].map((card) => (
                <div
                  key={card.titleDe}
                  className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#F7F9FB]/70 dark:bg-[#02182B]/60"
                >
                  <card.icon className="w-5 h-5 text-[#017F80] dark:text-[#00CDAC] mb-3" />
                  <h3 className="text-sm font-semibold">{t(card.titleDe, card.titleEn)}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t(card.descDe, card.descEn)}
                  </p>
                </div>
              ))}
            </div>

            {/* 6 Concrete Document Building Blocks + Live Sample PDF Preview CTA */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {t("Dokumenten-Bausteine in deinem Safe", "Document building blocks in your vault")}
                </h3>
                <a
                  href="/api/formation/sample-pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#017F80]/40 bg-[#017F80]/5 hover:bg-[#017F80]/10 text-[#017F80] dark:text-[#00CDAC] text-xs font-medium transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t("Echtes Muster-PDF ansehen", "View real sample PDF")}
                  <ArrowRight className="w-3 h-3" />
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {DOCUMENT_BLOCKS.map((doc) => (
                  <div
                    key={doc.titleDe}
                    className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#011424]"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#017F80]/10 text-[#017F80] dark:text-[#00CDAC] flex items-center justify-center shrink-0">
                      <doc.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{t(doc.titleDe, doc.titleEn)}</div>
                      <div className="text-[11px] text-slate-500 truncate">{t(doc.metaDe, doc.metaEn)}</div>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                      {doc.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. WORLD-CLASS ANIMATED 5-STEP INTERACTIVE PROCESS TRACK */}
        <section
          className="py-20 border-b border-slate-200/70 dark:border-white/10 bg-gradient-to-b from-[#F7F9FB] via-white to-[#F7F9FB]/70 dark:from-[#02182B] dark:via-[#011424] dark:to-[#02182B] overflow-hidden"
          onMouseEnter={() => setStepsPaused(true)}
          onMouseLeave={() => setStepsPaused(false)}
        >
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                  {t("Interaktiver Ablauf", "Interactive Workflow")}
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                  {t("In 5 Schritten startklar", "Ready in 5 steps")}
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00CDAC] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#017F80]" />
                </span>
                <span>{t("Schritt anklicken für Details", "Click any step for details")}</span>
              </div>
            </div>

            {/* Connected Progress Track + Animated Cards */}
            <div className="relative">
              {/* Horizontal connecting track (desktop) */}
              <div className="hidden sm:block absolute top-11 left-[10%] right-[10%] h-[2px] bg-slate-200/90 dark:bg-white/10 rounded-full overflow-hidden pointer-events-none">
                <motion.div
                  className="h-full bg-gradient-to-r from-[#017F80] via-[#00CDAC] to-[#017F80] rounded-full"
                  initial={false}
                  animate={{ width: `${(activeStepIdx / (STEPS.length - 1)) * 100}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 22 }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5 relative z-10">
                {STEPS.map((s, idx) => {
                  const isActive = idx === activeStepIdx;
                  const isCompleted = idx < activeStepIdx;
                  const Icon = s.icon;
                  return (
                    <motion.button
                      key={s.num}
                      type="button"
                      onClick={() => setActiveStepIdx(idx)}
                      onFocus={() => setActiveStepIdx(idx)}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.985 }}
                      className={`group relative text-left p-5 rounded-2xl border transition-all duration-300 overflow-hidden ${
                        isActive
                          ? "border-[#017F80] bg-white dark:bg-[#021C30] shadow-[0_18px_40px_-16px_rgba(1,127,128,0.28)] dark:shadow-[0_18px_40px_-16px_rgba(0,205,172,0.22)]"
                          : isCompleted
                            ? "border-[#017F80]/30 bg-white/90 dark:bg-[#011424]/90 hover:border-[#017F80]/60"
                            : "border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-[#011424]/60 hover:border-slate-300 dark:hover:border-white/25"
                      }`}
                    >
                      {/* Subtle radial glow when active */}
                      {isActive && (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute -top-12 -right-12 w-28 h-28 rounded-full bg-[#00CDAC]/15 blur-2xl"
                        />
                      )}

                      <div className="flex items-center justify-between">
                        <motion.div
                          animate={isActive ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                          transition={{ duration: 0.45 }}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-300 ${
                            isActive
                              ? "bg-[#01223F] text-[#00CDAC] dark:bg-[#00CDAC] dark:text-[#01223F] shadow-sm"
                              : isCompleted
                                ? "bg-[#017F80]/15 text-[#017F80] dark:text-[#00CDAC]"
                                : "bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-[#017F80]"
                          }`}
                        >
                          {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                        </motion.div>

                        <span
                          className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                            isActive
                              ? "bg-[#017F80]/10 text-[#017F80] dark:bg-[#00CDAC]/15 dark:text-[#00CDAC]"
                              : "text-slate-400"
                          }`}
                        >
                          {s.num}
                        </span>
                      </div>

                      <div className="mt-5">
                        <div className="text-[11px] text-slate-400 font-medium">{t(s.timeDe, s.timeEn)}</div>
                        <div
                          className={`text-sm font-semibold mt-0.5 transition-colors ${
                            isActive ? "text-[#01223F] dark:text-white" : "text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {t(s.titleDe, s.titleEn)}
                        </div>
                      </div>

                      {/* Animated bottom progress bar for auto-advance */}
                      <div className="mt-4 h-[2px] w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                        {isActive && (
                          <motion.div
                            key={`prog-${activeStepIdx}-${stepsPaused}`}
                            className="h-full bg-gradient-to-r from-[#017F80] to-[#00CDAC]"
                            initial={{ width: "0%" }}
                            animate={{ width: stepsPaused ? "100%" : "100%" }}
                            transition={{ duration: stepsPaused ? 0.25 : 4.5, ease: "linear" }}
                          />
                        )}
                        {isCompleted && <div className="h-full w-full bg-[#017F80]/50" />}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Smooth Animated Live Detail Stage */}
            <div className="mt-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.num}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#011424]/90 backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#017F80] dark:text-[#00CDAC]">
                        {t("Schritt", "Step")} {currentStep.num}
                      </span>
                      <span className="text-slate-300 dark:text-white/20">·</span>
                      <span className="text-sm font-semibold text-[#01223F] dark:text-white">
                        {t(currentStep.titleDe, currentStep.titleEn)}
                      </span>
                      <Badge variant="outline" className="text-[10px] font-normal">
                        {t(currentStep.actorDe, currentStep.actorEn)}
                      </Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t(currentStep.tipDe, currentStep.tipEn)}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#017F80]/10 text-[#017F80] dark:bg-[#00CDAC]/10 dark:text-[#00CDAC] text-[11px] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {t(currentStep.outputDe, currentStep.outputEn)}
                    </span>
                    <Link
                      href="/formation/checkout?country=DE&tier=basic"
                      className="text-xs font-medium text-[#01223F] dark:text-white hover:text-[#017F80] inline-flex items-center gap-1 transition-colors"
                    >
                      {t("Jetzt kostenlos starten", "Start free now")}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* 6. VISUAL COUNTRY COMPARISON GRID (Large cards with structured comparison metrics & advantages) */}
        <section className="py-20 border-b border-slate-200/70 dark:border-white/10">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
                  {t("Ländervergleich · Einzelunternehmen", "Country Comparison · Sole Proprietorship")}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                    {t("Wohnsitzländer im direkten Vergleich", "Compare Residence Countries")}
                  </h2>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-slate-400 hover:text-[#017F80]">
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      {t(
                        "Ein Einzelunternehmen hängt rechtlich immer an deinem tatsächlichen Wohnsitz. Vergleiche Dauer, Amtskosten und lokale Steuervorteile.",
                        "A sole proprietorship is always legally tied to your actual residence. Compare timelines, official fees, and local tax advantages."
                      )}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>

              {/* Clean Region Filter */}
              <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#02182B] self-start md:self-auto">
                {[
                  { id: "all", label: t("Alle (6)", "All (6)") },
                  { id: "dach", label: "DACH" },
                  { id: "south", label: t("Südeuropa", "Southern EU") },
                  { id: "benelux", label: "Benelux" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCountryRegion(f.id as any)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                      countryRegion === f.id
                        ? "bg-white dark:bg-[#011424] text-[#01223F] dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-[#01223F] dark:hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleCountries.map((c, idx) => (
                <motion.div
                  key={c.code}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className={`group rounded-2xl border overflow-hidden flex flex-col justify-between bg-white dark:bg-[#011424] transition-shadow ${
                    c.live
                      ? "border-[#017F80] ring-1 ring-[#017F80]/20 shadow-[0_14px_34px_-16px_rgba(1,127,128,0.25)]"
                      : "border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25 hover:shadow-md"
                  }`}
                >
                  <div>
                    {/* Large Visual Header */}
                    <div className="relative h-32 w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <img
                        src={c.image}
                        alt={t(c.nameDe, c.nameEn)}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#011424]/85 via-[#011424]/25 to-transparent" />
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${
                            c.live
                              ? "bg-[#00CDAC] text-[#01223F]"
                              : "bg-black/60 backdrop-blur-sm text-white/90"
                          }`}
                        >
                          {c.live ? t("Live · 0 € Starter", "Live · €0 Starter") : t("In Vorbereitung", "Coming Soon")}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <div className="flex items-center gap-2 text-base font-semibold">
                          <span>{c.flag}</span>
                          <span>{t(c.nameDe, c.nameEn)}</span>
                        </div>
                        <div className="text-[11px] text-white/80 truncate">{c.form}</div>
                      </div>
                    </div>

                    {/* Structured 3-Metric Comparison Strip (identical layout across all 6 cards for instant comparison) */}
                    <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-white/10 border-b border-slate-200/80 dark:border-white/10 bg-[#F7F9FB]/80 dark:bg-[#02182B]/70 text-center">
                      <div className="py-2.5 px-2">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">{t("Dauer", "Time")}</div>
                        <div className="text-[11px] font-semibold mt-0.5 truncate">{t(c.durationDe, c.durationEn)}</div>
                      </div>
                      <div className="py-2.5 px-2">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">{t("Amt", "Gov. Fee")}</div>
                        <div className="text-[11px] font-semibold mt-0.5 truncate">{t(c.officialFeeDe, c.officialFeeEn)}</div>
                      </div>
                      <div className="py-2.5 px-2">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">{t("Vorteil", "Benefit")}</div>
                        <div className="text-[11px] font-semibold text-[#017F80] dark:text-[#00CDAC] mt-0.5 truncate">
                          {t(c.taxHighlightDe, c.taxHighlightEn)}
                        </div>
                      </div>
                    </div>

                    {/* Country-Specific Advantages */}
                    <div className="p-5">
                      <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                        {(isDe ? c.advantagesDe : c.advantagesEn).map((adv) => (
                          <li key={adv} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#017F80] dark:text-[#00CDAC] shrink-0 mt-0.5" />
                            <span className="leading-snug">{adv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Card Footer CTA */}
                  <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#017F80] cursor-help">
                          <HelpCircle className="w-3.5 h-3.5" />
                          {t("Voraussetzung", "Requirement")}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-xs">{t(c.tipDe, c.tipEn)}</TooltipContent>
                    </Tooltip>

                    <Button
                      asChild
                      size="sm"
                      variant={c.live ? "default" : "outline"}
                      className={`h-8 text-xs rounded-lg ${
                        c.live ? "bg-[#01223F] hover:bg-[#017F80] text-white" : ""
                      }`}
                    >
                      <Link href={c.live ? `/formation/checkout?country=${c.code}&tier=basic` : "/waitlist"}>
                        {c.live ? t("Kostenlos starten", "Start Free") : t("Warteliste", "Waitlist")}
                        <ArrowRight className="w-3 h-3 ml-1.5" />
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 6b. ORIVE ECOSYSTEM BUNDLE: Gründen -> Sichtbar werden -> Bezahlt werden */}
        <section className="py-12 border-b border-slate-200/70 dark:border-white/10 bg-[#01223F] text-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00CDAC]">
                  {t("Alles aus einem Guss", "Built for Facilitators")}
                </p>
                <h3 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight">
                  {t("Gründen → Sichtbar werden → Bezahlt werden.", "Incorporate → Get Discovered → Get Paid.")}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { n: "01", label: t("0 € Gründungspaket", "€0 Filing Pack"), sub: t("Namenscheck & DE-PDF", "Name check & DE PDF") },
                  { n: "02", label: t("ORIVE Profil", "ORIVE Profile"), sub: t("28.000+ Verzeichnis", "28,000+ directory") },
                  { n: "03", label: t("Buchungen", "Bookings"), sub: t("Stripe Auszahlungen", "Stripe payouts") },
                ].map((b) => (
                  <div key={b.n} className="px-4 py-3 rounded-xl bg-white/[0.06] border border-white/10">
                    <div className="font-mono text-[10px] text-[#00CDAC]">{b.n}</div>
                    <div className="font-semibold mt-0.5">{b.label}</div>
                    <div className="text-[11px] text-white/65">{b.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. CLEAN QONTO-STYLE PRICING (0 € / 79 € / 199 €) */}
        <section className="py-16 border-b border-slate-200/70 dark:border-white/10 bg-[#F7F9FB]/60 dark:bg-[#02182B]/40">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  {t("Pakete (DE)", "Packages (DE)")}
                </h2>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="text-slate-400 hover:text-[#017F80]">
                      <HelpCircle className="w-4 h-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">
                    {t(
                      "Starter ist dauerhaft 0 €. Keine individuelle Rechts-/Steuerberatung (§ 3 StBerG/RDG). Etwaige Gemeindegebühren bei Gewerbe (ca. 20–60 €) direkt ans Amt.",
                      "Starter is €0 forever. No individual legal/tax advice. Optional municipal trade fee (~€20–€60) paid directly to the city."
                    )}
                  </TooltipContent>
                </Tooltip>
              </div>
              <span className="text-xs text-slate-500">{t("0 € Einstieg · kein Abo", "€0 start · no subscription")}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between border bg-white dark:bg-[#011424] ${
                    pkg.highlight ? "border-[#017F80] ring-1 ring-[#017F80]/20" : "border-slate-200/80 dark:border-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-base font-semibold">{pkg.name}</span>
                      {pkg.highlight ? (
                        <Badge className="bg-[#017F80] text-white text-[10px]">{t("Beliebt", "Popular")}</Badge>
                      ) : (
                        <span className="text-[11px] text-slate-400">{t(pkg.timeDe, pkg.timeEn)}</span>
                      )}
                    </div>
                    <div className="mt-4 text-3xl font-semibold tracking-tight">
                      €{pkg.price}
                      {pkg.price === 0 && (
                        <span className="ml-2 text-xs font-normal text-[#017F80] dark:text-[#00CDAC]">
                          {t("kostenlos", "free")}
                        </span>
                      )}
                    </div>
                    <ul className="mt-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {(isDe ? pkg.featuresDe : pkg.featuresEn).map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#017F80] dark:text-[#00CDAC] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    asChild
                    variant={pkg.highlight ? "default" : "outline"}
                    className={`w-full mt-6 h-10 rounded-xl text-xs font-semibold ${
                      pkg.highlight ? "bg-[#01223F] hover:bg-[#017F80] text-white" : ""
                    }`}
                  >
                    <Link href={`/formation/checkout?country=DE&tier=${pkg.id}`}>
                      {pkg.price === 0 ? t("Kostenlos starten", "Start for €0") : t("Auswählen", "Select")}
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. COMPACT FAQ */}
        <section className="py-16">
          <div className="max-w-2xl mx-auto px-5 sm:px-8">
            <h2 className="text-xl font-semibold tracking-tight mb-6">FAQ</h2>
            <Accordion type="single" collapsible>
              {FAQS.map((item, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger className="text-left text-sm font-medium">
                    {t(item.qDe, item.qEn)}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t(item.aDe, item.aEn)}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </div>
    </Layout>
  );
}
