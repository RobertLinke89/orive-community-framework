"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowUp, PanelLeft, Plus, Sparkles, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuth } from "@/hooks/useAuth";
import { PublicNavbar } from "@/components/PublicNavbar";
import { getAnonClientHeaders, getAnonClientToken } from "@/lib/anonClientToken";
import { ChatCreditsAuthDialog } from "@/components/ChatCreditsAuthDialog";
import {
  ChatDiscoveryPanel,
  type DiscoveryOffering,
} from "@/components/ChatDiscoveryPanel";
import { FREE_MONTHLY_CREDITS } from "@/lib/chatCreditEngine";
import { DirectorySearchResults, type DirectoryCard, type DirectoryPayload } from "@/components/DirectorySearchResults";
import { TikkoAvatar, type TikkoState } from "@/components/TikkoAvatar";
import { ChatQuickInquiryModal } from "@/components/ChatQuickInquiryModal";
import { cn } from "@/lib/utils";

type ChatTurn = {
  id?: string;
  role: "user" | "assistant";
  text: string;
  offerings?: DiscoveryOffering[];
  directory?: DirectoryPayload | null;
  whatsapp?: string | null;
  topic?: string | null;
  animate?: boolean;
};

function StreamingReplyText({ text, animate }: { text: string; animate?: boolean }) {
  const [shownWords, setShownWords] = useState(animate ? 0 : 9999);
  const words = useMemo(() => text.split(/(\s+)/), [text]);

  useEffect(() => {
    if (!animate) {
      setShownWords(9999);
      return;
    }
    setShownWords(2);
    const id = setInterval(() => {
      setShownWords((prev) => {
        if (prev >= words.length) {
          clearInterval(id);
          return prev;
        }
        return prev + 3;
      });
    }, 24);
    return () => clearInterval(id);
  }, [animate, words.length]);

  if (!animate || shownWords >= words.length) {
    return <p className="whitespace-pre-line">{text}</p>;
  }
  return (
    <p className="whitespace-pre-line">
      {words.slice(0, shownWords).join("")}
      <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-[#00CDAC] align-middle" />
    </p>
  );
}

type CreditBalance = {
  remaining: number | null;
  freeRemaining: number;
  prepaid: number;
  lifetime: boolean;
};

type SessionSummary = {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
};

const CHIPS_DE = ["Breathwork in Hamburg", "Eisbaden am Wochenende", "Sound Healing in Berlin", "Ich fühle mich überfordert"];
const CHIPS_EN = ["Breathwork in Hamburg", "Ice bathing this weekend", "Sound healing in Berlin", "I feel overwhelmed"];
const FOLLOWUP_CHIPS_DE = ["Welcher hat die meisten Angebote?", "Was passt gut für Anfänger?", "Lieber etwas Ruhigeres"];
const FOLLOWUP_CHIPS_EN = ["Who has the most offers?", "Which suits beginners best?", "Something calmer please"];

const RITUAL_CARDS = [
  {
    id: "Breathwork",
    labelDe: "Breathwork",
    labelEn: "Breathwork",
    image: "/shop/hero-breathwork.jpg",
    span: "col-span-3 row-span-2 min-h-[200px] sm:min-h-[220px]",
  },
  {
    id: "Yoga",
    labelDe: "Yoga",
    labelEn: "Yoga",
    image: "/shop/hero-yoga.jpg",
    span: "col-span-3 row-span-2 min-h-[200px] sm:min-h-[220px]",
  },
  {
    id: "Meditation",
    labelDe: "Meditation",
    labelEn: "Meditation",
    image: "/shop/hero-meditation.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "Sound Healing",
    labelDe: "Sound Healing",
    labelEn: "Sound Healing",
    image: "/shop/hero-sound.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "Cold Therapy",
    labelDe: "Kältetherapie",
    labelEn: "Cold Therapy",
    image: "/blog/ice-bath-protocols.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "Life Coaching",
    labelDe: "Coaching",
    labelEn: "Coaching",
    image: "/blog/blog-executive.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "BodyWork",
    labelDe: "Bodywork",
    labelEn: "Bodywork",
    image: "/shop/hero-bodywork.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "Mindfulness",
    labelDe: "Achtsamkeit",
    labelEn: "Mindfulness",
    image: "/blog/blog-forest-bathing.jpg",
    span: "col-span-2 min-h-[120px]",
  },
  {
    id: "Spiritual Growth",
    labelDe: "Spiritualität",
    labelEn: "Spiritual",
    image: "/blog/blog-shamanic-drum.jpg",
    span: "col-span-3 min-h-[130px]",
  },
  {
    id: "Somatic Therapy",
    labelDe: "Somatik",
    labelEn: "Somatics",
    image: "/blog/blog-somatic-movement.jpg",
    span: "col-span-3 min-h-[130px]",
  },
  {
    id: "Cacao & Ceremony",
    labelDe: "Zeremonien",
    labelEn: "Ceremony",
    image: "/facilitators/motif-cacao.jpg",
    span: "col-span-3 min-h-[130px]",
  },
  {
    id: "Retreats",
    labelDe: "Retreats",
    labelEn: "Retreats",
    image: "/facilitators/motif-format-retreat.jpg",
    span: "col-span-3 min-h-[130px]",
  },
] as const;

function newSessionId() {
  return crypto.randomUUID();
}

export default function OriveChat() {
  const { language, copy } = useLanguage();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const isDe = language === "de";
  const chips = isDe ? CHIPS_DE : CHIPS_EN;
  const router = useRouter();
  const params = useParams<{ sessionId?: string }>();
  const routeSessionId = typeof params?.sessionId === "string" ? params.sessionId : null;
  const showSidebar = !authLoading && isAuthenticated;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!showSidebar) setSidebarOpen(false);
  }, [showSidebar]);

  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [thinkingStage, setThinkingStage] = useState(0);
  const [tikkoMood, setTikkoMood] = useState<TikkoState>("idle");
  const [inquiryCard, setInquiryCard] = useState<DirectoryCard | null>(null);
  const [feedbackByTurn, setFeedbackByTurn] = useState<Record<number, "up" | "down">>({});
  const [greeting, setGreeting] = useState<string>("");

  useEffect(() => {
    if (!pending) {
      setThinkingStage(0);
      return;
    }
    setThinkingStage(0);
    const t1 = setTimeout(() => setThinkingStage(1), 850);
    const t2 = setTimeout(() => setThinkingStage(2), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pending]);

  async function sendFeedback(turnIndex: number, rating: "up" | "down") {
    if (feedbackByTurn[turnIndex]) return;
    setFeedbackByTurn((prev) => ({ ...prev, [turnIndex]: rating }));
    if (rating === "up") {
      setTikkoMood("happy");
      setTimeout(() => setTikkoMood("idle"), 1400);
    }
    const turn = turns[turnIndex];
    const prevUser = [...turns.slice(0, turnIndex)].reverse().find((t) => t.role === "user");
    const slugs = (turn?.directory?.cards || []).slice(0, 6).map((c) => c.slug);
    const categories = (turn?.directory?.cards || []).slice(0, 6).map((c) => c.category);
    try {
      await fetch("/api/sofia/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: prevUser?.text || "",
          rating,
          slugs,
          categories,
        }),
      });
    } catch {
      // non-critical
    }
  }
  useEffect(() => {
    const h = new Date().getHours();
    if (isDe) {
      setGreeting(h < 11 ? "Guten Morgen" : h < 17 ? "Guten Tag" : "Guten Abend");
    } else {
      setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    }
  }, [isDe]);
  const liveTikkoState: TikkoState = pending
    ? "thinking"
    : tikkoMood === "happy"
      ? "happy"
      : input.trim()
        ? "listening"
        : "idle";
  const followupChips = isDe ? FOLLOWUP_CHIPS_DE : FOLLOWUP_CHIPS_EN;
  const [checkoutPending, setCheckoutPending] = useState<string | null>(null);
  const [needsCredits, setNeedsCredits] = useState(false);
  const [creditsDialogOpen, setCreditsDialogOpen] = useState(false);
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [bootstrappedQuery, setBootstrappedQuery] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);

  useEffect(() => {
    if (needsCredits) setCreditsDialogOpen(true);
  }, [needsCredits]);

  const refreshBalance = useCallback(async () => {
    getAnonClientToken();
    try {
      const res = await fetch("/api/chat/credits", { headers: getAnonClientHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      setBalance({
        remaining: data.remaining,
        freeRemaining: data.freeRemaining,
        prepaid: data.prepaid,
        lifetime: Boolean(data.lifetime),
      });
      if (data.lifetime || (typeof data.remaining === "number" && data.remaining > 0)) {
        setNeedsCredits(false);
        setCreditsDialogOpen(false);
      } else if (typeof data.remaining === "number" && data.remaining <= 0 && !data.lifetime) {
        setNeedsCredits(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    getAnonClientToken();
    try {
      const res = await fetch("/api/chat/sessions", { headers: getAnonClientHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch {
      // ignore
    }
  }, []);

  const loadSession = useCallback(async (id: string) => {
    getAnonClientToken();
    try {
      const res = await fetch(`/api/chat/sessions/${encodeURIComponent(id)}`, {
        headers: getAnonClientHeaders(),
      });
      if (res.status === 404) {
        setSessionId(id);
        setTurns([]);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setSessionId(id);
      setTurns(
        Array.isArray(data.session?.messages)
          ? data.session.messages.map((item: ChatTurn & { id: string }) => ({
              id: item.id,
              role: item.role,
              text: item.text,
              offerings: item.offerings,
              directory: item.directory || null,
              whatsapp: item.whatsapp,
            }))
          : []
      );
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshBalance();
    void refreshSessions();
  }, [refreshBalance, refreshSessions]);

  useEffect(() => {
    if (routeSessionId) {
      void loadSession(routeSessionId);
      return;
    }
    setSessionId(null);
    setTurns([]);
  }, [routeSessionId, loadSession]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, pending]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const search = new URLSearchParams(window.location.search);
    const credits = search.get("credits");
    const stripeSession = search.get("session_id");
    if (credits === "ok" && stripeSession) {
      void (async () => {
        try {
          await fetch("/api/chat/credits/confirm", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...getAnonClientHeaders(),
            },
            body: JSON.stringify({
              sessionId: stripeSession,
              visitorKey: getAnonClientToken(),
            }),
          });
          await refreshBalance();
          setNeedsCredits(false);
          setTurns((prev) => [
            ...prev,
            {
              role: "assistant",
              text: copy(
                "Credits sind freigeschaltet. Frag weiter nach Stadt und Praxis.",
                "Credits are unlocked. Keep asking with a city and practice."
              ),
            },
          ]);
        } finally {
          const url = new URL(window.location.href);
          url.searchParams.delete("credits");
          url.searchParams.delete("session_id");
          window.history.replaceState({}, "", url.pathname + url.search);
        }
      })();
    }
  }, [copy, refreshBalance]);

  async function ensureSession(): Promise<string> {
    if (sessionId) return sessionId;
    const id = newSessionId();
    await fetch("/api/chat/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAnonClientHeaders(),
      },
      body: JSON.stringify({
        id,
        visitorKey: getAnonClientToken(),
        title: isDe ? "Neuer Chat" : "New chat",
      }),
    });
    setSessionId(id);
    return id;
  }

  async function persistTurn(id: string, next: ChatTurn[]) {
    await fetch(`/api/chat/sessions/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAnonClientHeaders(),
      },
      body: JSON.stringify({
        visitorKey: getAnonClientToken(),
        messages: next.map((item) => ({
          role: item.role,
          text: item.text,
          offerings: item.offerings,
          directory: item.directory || undefined,
          whatsapp: item.whatsapp,
        })),
      }),
    });
    void refreshSessions();
  }

  async function buyPlan(plan: "flex" | "power" | "lifetime") {
    setCheckoutPending(plan);
    try {
      const res = await fetch("/api/chat/credits/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAnonClientHeaders(),
        },
        body: JSON.stringify({
          plan,
          visitorKey: getAnonClientToken(),
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.simulated && data.balance) {
        setBalance({
          remaining: data.balance.remaining,
          freeRemaining: data.balance.freeRemaining,
          prepaid: data.balance.prepaid,
          lifetime: Boolean(data.balance.lifetime),
        });
        setNeedsCredits(false);
      }
    } finally {
      setCheckoutPending(null);
    }
  }

  async function sendMessage(raw: string) {
    const message = raw.trim();
    if (!message || pending || pendingRef.current) return;
    if (needsCredits) {
      setCreditsDialogOpen(true);
      return;
    }
    getAnonClientToken();
    setInput("");
    setPending(true);
    pendingRef.current = true;
    const priorTurns = turns;
    const userTurn: ChatTurn = { role: "user", text: message };
    setTurns((prev) => [...prev, userTurn]);

    // Build recent history + last shown cards so Tikko can answer follow-up questions cleanly
    const historyPayload = priorTurns.slice(-6).map((t) => ({
      role: t.role,
      text: t.text.slice(0, 300),
    }));
    const lastCardTurn = [...priorTurns]
      .reverse()
      .find(
        (t) =>
          t.role === "assistant" &&
          ((t.directory?.cards && t.directory.cards.length > 0) ||
            (t.offerings && t.offerings.length > 0))
      );
    const lastShownPayload = lastCardTurn?.directory?.cards?.length
      ? lastCardTurn.directory.cards.slice(0, 6).map((c, idx) => ({
          nr: idx + 1,
          id: c.slug,
          name: c.name,
          city: c.city,
          country: c.country,
          category: c.category,
          offerTitle: c.offer?.title || null,
          price:
            c.offer?.price != null
              ? `${c.offer.price} ${c.offer.currency || "EUR"}`
              : null,
          offerCount: c.offerCount,
          distanceKm: c.distanceKm,
        }))
      : lastCardTurn?.offerings?.length
        ? lastCardTurn.offerings.slice(0, 6).map((o, idx) => ({
            nr: idx + 1,
            id: o.id,
            name: o.title,
            city: o.location || null,
            price: o.price || null,
          }))
        : [];

    try {
      const id = await ensureSession();
      const res = await fetch("/api/sofia/concierge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAnonClientHeaders(),
        },
        body: JSON.stringify({
          message,
          language: isDe ? "de" : "en",
          visitorKey: getAnonClientToken(),
          history: historyPayload,
          lastShown: lastShownPayload,
        }),
      });
      const data = await res.json();
      if (data.balance) {
        setBalance({
          remaining: data.balance.remaining,
          freeRemaining: data.balance.freeRemaining,
          prepaid: data.balance.prepaid,
          lifetime: Boolean(data.balance.lifetime),
        });
      }

      let assistant: ChatTurn;
      if (res.status === 402 || data.needsCredits) {
        setNeedsCredits(true);
        setCreditsDialogOpen(true);
        assistant = {
          role: "assistant",
          text:
            data.reply ||
            copy(
              "Deine Gratis-Credits sind aufgebraucht. Lade Prepaid nach, um weiterzusuchen.",
              "Your free credits are used up. Top up prepaid credits to keep searching."
            ),
        };
      } else {
        assistant = {
          role: "assistant",
          text: data.reply || copy("Keine Antwort.", "No reply."),
          offerings: data.directory ? [] : Array.isArray(data.offerings) ? data.offerings : [],
          directory: data.directory || null,
          whatsapp: data.whatsapp || null,
          animate: true,
        };
      }
      setTurns((prev) => [...prev, assistant]);
      setTikkoMood("happy");
      setTimeout(() => setTikkoMood("idle"), 1600);
      await persistTurn(id, [userTurn, assistant]);
      if (!routeSessionId) {
        router.replace(`/chat/${id}`);
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: copy("Tikko ist gerade nicht erreichbar.", "Tikko is unavailable right now."),
        },
      ]);
    } finally {
      setPending(false);
      pendingRef.current = false;
    }
  }

  useEffect(() => {
    if (bootstrappedQuery || routeSessionId) return;
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    if (!q) return;
    setBootstrappedQuery(true);
    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    window.history.replaceState({}, "", url.pathname + url.search);
    void sendMessage(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for hero handoff
  }, [bootstrappedQuery, routeSessionId]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  function startNewChat() {
    setSessionId(null);
    setTurns([]);
    setNeedsCredits(false);
    setSidebarOpen(false);
    router.push("/chat");
  }

  async function removeSession(id: string) {
    await fetch(`/api/chat/sessions/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: getAnonClientHeaders(),
    });
    await refreshSessions();
    if (sessionId === id) startNewChat();
  }

  const balanceLabel = copy("Suche kostenfrei", "Free search");

  const empty = turns.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex bg-[#F8FAFC] text-[#01223F] transition-colors dark:bg-[#01182E] dark:text-white">
      {/* Subtle editorial ambient glow (no space photo) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgba(0,205,172,0.09),transparent_68%)] dark:bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgba(0,205,172,0.12),transparent_68%)]"
      />

      {/* Overlay Sidebar Drawer — collapsed by default, opens smoothly on 1 click */}
      {showSidebar ? (
        <>
          <aside
            className={cn(
              "fixed inset-y-0 left-0 z-50 flex w-[288px] flex-col border-r border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out dark:border-white/10 dark:bg-[#011F3A]/95",
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <div className="flex h-14 items-center justify-between border-b border-slate-200/70 px-4 dark:border-white/10">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-white/45">
                {copy("Verlauf", "History")}
              </span>
              <button
                type="button"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#01223F] dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                onClick={() => setSidebarOpen(false)}
                aria-label={copy("Schließen", "Close")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3">
              <button
                type="button"
                onClick={startNewChat}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#01223F] transition hover:border-[#00CDAC]/60 hover:bg-[#00CDAC]/10 dark:border-white/12 dark:bg-white/[0.05] dark:text-white dark:hover:border-[#00CDAC]/50 dark:hover:bg-white/10"
              >
                <Plus className="h-4 w-4 text-[#00CDAC]" />
                {copy("Neuer Chat", "New chat")}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2.5 pb-3">
              {sessions.length === 0 ? (
                <p className="px-2 py-4 text-xs text-slate-400 dark:text-white/40">
                  {copy("Noch keine Unterhaltungen.", "No conversations yet.")}
                </p>
              ) : (
                <ul className="space-y-1">
                  {sessions.map((item) => (
                    <li key={item.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarOpen(false);
                          router.push(`/chat/${item.id}`);
                        }}
                        className={cn(
                          "w-full rounded-xl px-3 py-2.5 pr-8 text-left text-sm transition",
                          sessionId === item.id
                            ? "bg-[#00CDAC]/12 text-[#017F80] dark:bg-[#00CDAC]/15 dark:text-[#5EEAD4]"
                            : "text-slate-700 hover:bg-slate-100 dark:text-white/75 dark:hover:bg-white/[0.06]"
                        )}
                      >
                        <span className="block truncate font-medium">{item.title}</span>
                        {item.preview ? (
                          <span className="mt-0.5 block truncate text-[11px] text-slate-400 dark:text-white/40">
                            {item.preview}
                          </span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeSession(item.id)}
                        className="absolute right-2 top-2.5 hidden rounded-md p-1 text-slate-400 hover:text-rose-500 group-hover:block"
                        aria-label={copy("Löschen", "Delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-200/70 p-3 text-xs dark:border-white/10">
              <div className="flex items-center justify-between px-2 py-1 text-[11px] text-slate-500 dark:text-white/50">
                <span>{balanceLabel}</span>
                <Link
                  href="/dezk"
                  className="font-semibold text-[#017F80] hover:underline dark:text-[#00CDAC]"
                >
                  dezk →
                </Link>
              </div>
            </div>
          </aside>

          {sidebarOpen ? (
            <button
              type="button"
              className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px]"
              aria-label={copy("Schließen", "Close")}
              onClick={() => setSidebarOpen(false)}
            />
          ) : null}
        </>
      ) : null}

      {/* Main Column */}
      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Single clean, unified header — no double logo, no double toolbar */}
        {showSidebar ? (
          <header className="relative flex h-14 shrink-0 items-center border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-md dark:border-white/10 dark:bg-[#01182E]/80 sm:px-6">
            <div className="z-10 flex items-center gap-1.5">
              <button
                type="button"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#01223F] dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
                onClick={() => setSidebarOpen((open) => !open)}
                aria-label={copy("Verlauf öffnen", "Open history")}
              >
                <PanelLeft className="h-5 w-5" />
              </button>
              {!empty ? (
                <button
                  type="button"
                  onClick={startNewChat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#00CDAC] hover:text-[#017F80] dark:border-white/15 dark:bg-white/[0.06] dark:text-white/80 dark:hover:text-[#00CDAC]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy("Neuer Chat", "New chat")}</span>
                </button>
              ) : null}
            </div>

            <Link
              href="/"
              className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2"
              aria-label="ORIVE"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/orive-logo-wings.png" alt="ORIVE" className="h-3.5 w-auto sm:h-4" />
            </Link>

            <div className="z-10 ml-auto flex items-center gap-2">
              <Link
                href="/"
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#01223F] dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
              >
                {copy("Entdecken", "Discover")}
              </Link>
              <Link
                href="/dezk"
                className="hidden rounded-full px-3 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-[#01223F] dark:text-white/45 dark:hover:bg-white/10 dark:hover:text-white sm:inline-flex"
              >
                dezk
              </Link>
            </div>
          </header>
        ) : (
          <PublicNavbar fixed={false} />
        )}

        {/* Scrollable Editorial Chat Area */}
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto px-4 sm:px-6",
            empty ? "py-6" : "py-8"
          )}
        >
          <div className="mx-auto flex min-h-full max-w-3xl flex-col">
            {empty ? (
              <>
                {/* Welcome Centerstage */}
                <div className="flex flex-1 flex-col items-center justify-center pb-10 pt-8 sm:pt-14">
                  <TikkoAvatar size={64} state={liveTikkoState} className="mb-5" />
                  <h1 className="text-center text-2xl font-bold tracking-tight text-[#01223F] dark:text-white sm:text-3xl">
                    {greeting ? `${greeting} — ` : ""}
                    {copy("ich bin ", "I'm ")}
                    <span className="bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-transparent">
                      Tikko.
                    </span>
                  </h1>
                  <p className="mt-2.5 max-w-lg text-center text-sm leading-relaxed text-slate-500 dark:text-white/60 sm:text-[15px]">
                    {copy(
                      "Sag mir, wie du dich fühlst oder wonach du suchst — ich finde passende Facilitators, Sessions & Retreats in deiner Nähe.",
                      "Tell me how you feel or what you're looking for — I'll find matching facilitators, sessions & retreats near you."
                    )}
                  </p>

                  {/* Elevated Editorial Prompt Composer */}
                  <form
                    onSubmit={onSubmit}
                    className="mt-8 flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_12px_36px_-12px_rgba(1,34,63,0.12)] transition focus-within:border-[#00CDAC] focus-within:ring-4 focus-within:ring-[#00CDAC]/12 dark:border-white/15 dark:bg-[#021C35] dark:shadow-[0_18px_48px_-16px_rgba(0,0,0,0.55)]"
                  >
                    <input
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      placeholder={copy(
                        "z. B. Ich schlafe schlecht in Hamburg · Yoga in München …",
                        "e.g. Trouble sleeping in Hamburg · Yoga in Munich …"
                      )}
                      disabled={pending}
                      className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-[#01223F] outline-none placeholder:text-slate-400 disabled:opacity-50 dark:text-white dark:placeholder:text-white/35 sm:text-[15px]"
                    />
                    <button
                      type="submit"
                      disabled={pending || !input.trim()}
                      aria-label={copy("Senden", "Send")}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00CDAC] to-[#02AAB0] text-white shadow-sm transition hover:brightness-105 disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                  </form>

                  {/* Starter Prompt Pills */}
                  <div className="mt-4 flex flex-wrap justify-center gap-2 px-1">
                    {chips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={pending}
                        onClick={() => void sendMessage(chip)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-[#00CDAC]/60 hover:text-[#017F80] disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.05] dark:text-white/75 dark:hover:border-[#00CDAC]/50 dark:hover:text-white"
                      >
                        <Sparkles className="h-3 w-3 text-[#00CDAC]" />
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calm 4-Card Editorial Practice Strip */}
                <div className="pb-6">
                  <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-white/35">
                    {copy("Oder direkt nach Praxis starten", "Or start by practice")}
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { id: "Breathwork", label: "Breathwork", image: "/facilitators/motif-breath.jpg?v=real1" },
                      { id: "Ice Bathing", label: copy("Eisbaden", "Ice Bathing"), image: "/facilitators/motif-cold.jpg?v=real1" },
                      { id: "Sound Healing", label: "Sound Healing", image: "/facilitators/motif-sound.jpg?v=real1" },
                      { id: "Retreats", label: "Retreats", image: "/facilitators/motif-format-retreat.jpg?v=real1" },
                    ].map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        disabled={pending}
                        onClick={() => void sendMessage(card.label)}
                        className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/80 text-left shadow-xs transition hover:border-[#00CDAC]/60 disabled:opacity-40 dark:border-white/10"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.image}
                          alt={card.label}
                          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div
                          aria-hidden
                          className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent"
                        />
                        <span className="absolute inset-x-0 bottom-0 px-3 pb-2.5 text-xs font-semibold tracking-wide text-white">
                          {card.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-5 text-center">
                    <Link
                      href="/datenschutz"
                      className="text-[11px] text-slate-400 transition hover:text-slate-600 dark:text-white/35 dark:hover:text-white/60"
                    >
                      {copy("Datenschutz", "Data privacy")}
                    </Link>
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-7 pb-6">
                {turns.map((turn, index) => {
                  const isLast = index === turns.length - 1;
                  const hasCards = Boolean(turn.directory?.cards?.length || turn.offerings?.length);
                  if (turn.role === "user") {
                    return (
                      <div key={turn.id || `user-${index}`} className="flex justify-end">
                        <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#01223F] px-4 py-2.5 text-sm font-medium leading-relaxed text-white shadow-xs dark:bg-[#00CDAC] dark:text-[#011B33]">
                          <p className="whitespace-pre-line">{turn.text}</p>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={turn.id || `assistant-${index}`} className="flex items-start gap-3.5">
                      <TikkoAvatar
                        size={32}
                        state={isLast && tikkoMood === "happy" ? "happy" : "idle"}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="mb-1 text-[11px] font-semibold tracking-wide text-[#017F80] dark:text-[#5EEAD4]">
                          Tikko
                        </p>
                        <div className="text-[15px] leading-relaxed text-[#01223F] dark:text-white/90">
                          <StreamingReplyText text={turn.text} animate={Boolean(turn.animate && isLast)} />
                        </div>

                        {turn.directory ? (
                          <DirectorySearchResults
                            data={turn.directory}
                            de={isDe}
                            onInquire={(card) => setInquiryCard(card)}
                          />
                        ) : null}

                        {turn.offerings?.length ? (
                          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                            {turn.offerings.slice(0, 4).map((hit) => (
                              <li key={hit.id}>
                                <Link
                                  href={hit.href}
                                  className="block rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition hover:border-[#00CDAC]/60 dark:border-white/10 dark:bg-[#021C35]"
                                >
                                  <span className="block text-sm font-semibold text-[#01223F] dark:text-white">
                                    {hit.title}
                                  </span>
                                  <span className="mt-1 block text-xs text-slate-500 dark:text-white/55">
                                    {[hit.when, hit.location, hit.price].filter(Boolean).join(" · ")}
                                    {hit.partner ? " · Partner" : ""}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        {turn.whatsapp ? (
                          <a
                            href={turn.whatsapp}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#017F80] hover:underline dark:text-[#5EEAD4]"
                          >
                            {copy("Weiter auf WhatsApp →", "Continue on WhatsApp →")}
                          </a>
                        ) : null}

                        {/* Follow-up chips + 👍/👎 feedback */}
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {isLast && hasCards && !pending
                              ? followupChips.map((chip) => (
                                  <button
                                    key={chip}
                                    type="button"
                                    onClick={() => void sendMessage(chip)}
                                    className="rounded-full border border-[#00CDAC]/35 bg-[#00CDAC]/[0.07] px-3 py-1 text-[11px] font-medium text-[#017F80] transition hover:border-[#00CDAC] hover:bg-[#00CDAC]/15 dark:text-[#5EEAD4]"
                                  >
                                    {chip}
                                  </button>
                                ))
                              : null}
                          </div>

                          <div className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-white/40">
                            {feedbackByTurn[index] ? (
                              <span className="font-medium text-[#017F80] dark:text-[#5EEAD4]">
                                {copy("Danke fürs Feedback!", "Thanks for your feedback!")}
                              </span>
                            ) : (
                              <>
                                <span className="mr-0.5 hidden sm:inline">{copy("Hilfreich?", "Helpful?")}</span>
                                <button
                                  type="button"
                                  onClick={() => void sendFeedback(index, "up")}
                                  aria-label={copy("Hilfreich", "Helpful")}
                                  className="rounded-full p-1 transition hover:bg-slate-100 hover:text-[#017F80] dark:hover:bg-white/10 dark:hover:text-[#00CDAC]"
                                >
                                  <ThumbsUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void sendFeedback(index, "down")}
                                  aria-label={copy("Nicht hilfreich", "Not helpful")}
                                  className="rounded-full p-1 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-white/10 dark:hover:text-rose-400"
                                >
                                  <ThumbsDown className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {pending ? (
                  <div className="flex items-start gap-3.5">
                    <TikkoAvatar size={32} state="thinking" className="mt-0.5" />
                    <div className="pt-1">
                      <p className="mb-1 text-[11px] font-semibold tracking-wide text-[#017F80] dark:text-[#5EEAD4]">
                        Tikko
                      </p>
                      <div className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-white/65">
                        <span>
                          {thinkingStage === 0
                            ? copy("Durchsuche 27.354 Facilitators …", "Searching 27,354 facilitators …")
                            : thinkingStage === 1
                              ? copy("Prüfe Passung, Wetter & Angebote …", "Checking fit, weather & offers …")
                              : copy("Stelle deine persönliche Auswahl zusammen …", "Curating your personal picks …")}
                        </span>
                        <span className="inline-flex gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00CDAC] [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00CDAC] [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00CDAC] [animation-delay:300ms]" />
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </div>

        {/* Floating Bottom Editorial Composer Dock */}
        {!empty ? (
          <div className="shrink-0 border-t border-slate-200/70 bg-white/85 px-4 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#01182E]/85 sm:px-6">
            <div className="mx-auto max-w-3xl">
              <form
                onSubmit={onSubmit}
                className="flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-xs transition focus-within:border-[#00CDAC] focus-within:ring-4 focus-within:ring-[#00CDAC]/12 dark:border-white/15 dark:bg-[#021C35]"
              >
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={copy(
                    "Rückfrage stellen oder weiter filtern …",
                    "Ask a follow-up or refine your search …"
                  )}
                  disabled={pending}
                  className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-[#01223F] outline-none placeholder:text-slate-400 disabled:opacity-50 dark:text-white dark:placeholder:text-white/35"
                />
                <button
                  type="submit"
                  disabled={pending || !input.trim()}
                  aria-label={copy("Senden", "Send")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00CDAC] to-[#02AAB0] text-white shadow-sm transition hover:brightness-105 disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>

      <ChatQuickInquiryModal
        card={inquiryCard}
        onClose={() => setInquiryCard(null)}
        isDe={isDe}
      />

      <ChatCreditsAuthDialog
        open={creditsDialogOpen}
        onOpenChange={setCreditsDialogOpen}
        checkoutPending={checkoutPending}
        onBuyPlan={(plan) => void buyPlan(plan)}
      />
    </div>
  );
}
