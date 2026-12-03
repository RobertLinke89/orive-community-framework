import { NextResponse } from "next/server";
import { recordFacilitatorDecision, type InquiryDecision } from "@/lib/oriveInquiryFlow";
import { oriveTelegramStartUrl } from "@/lib/oriveMessaging";

export const dynamic = "force-dynamic";

function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtmlPage(input: {
  title: string;
  badge: string;
  body: string;
  accent?: string;
  tgUrl?: string | null;
}) {
  const accent = input.accent || "#00CDAC";
  const tgCta = input.tgUrl
    ? `<p style="margin:20px 0 0"><a href="${esc(input.tgUrl)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#01223F;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none">Künftige kostenlose Leads per Telegram erhalten →</a></p>`
    : "";

  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(input.title)} – ORIVE</title></head>
<body style="margin:0;padding:32px 16px;background:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;color:#01223F">
  <div style="max-width:520px;margin:40px auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:20px;padding:28px;box-shadow:0 8px 30px rgba(1,34,63,0.06)">
    <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${accent}1A;color:${accent};font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase">${esc(input.badge)}</span>
    <h1 style="margin:14px 0 10px;font-size:22px;line-height:1.25">${esc(input.title)}</h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#334155">${esc(input.body)}</p>
    ${tgCta}
    <p style="margin:24px 0 0;font-size:12px;color:#94A3B8">ORIVE · <a href="https://orive.co" style="color:#64748B">orive.co</a></p>
  </div>
</body></html>`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const baseUrl = `${proto}://${host}`;

  const token = url.searchParams.get("token") || "";
  const decision = (url.searchParams.get("decision") || "") as InquiryDecision;

  const res = await recordFacilitatorDecision({ token, decision, baseUrl });
  if (!res.ok) {
    const html = renderHtmlPage({
      title: "Link ungültig oder abgelaufen",
      badge: "ORIVE Hinweis",
      body: "Dieser Bestätigungslink ist nicht mehr gültig oder wurde bereits verarbeitet. Du kannst dem Seeker jederzeit direkt per E-Mail antworten.",
      accent: "#EF4444",
    });
    return new NextResponse(html, { status: res.status, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const tgUrl = res.checkId ? oriveTelegramStartUrl(`fac_${res.checkId}`) : null;

  if (res.decision === "available") {
    const html = renderHtmlPage({
      title: res.alreadyRecorded ? "Bereits bestätigt" : "Vielen Dank – Platz bestätigt!",
      badge: `ORIVE · ${res.checkId}`,
      body: `Deine Bestätigung für „${res.offerTitle}“ wurde gespeichert. Der Seeker wurde sofort über seinen gewählten Kanal benachrichtigt und kann sich direkt mit dir abstimmen.`,
      accent: "#00CDAC",
      tgUrl,
    });
    return new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  if (res.decision === "opt_out") {
    const html = renderHtmlPage({
      title: "Abmeldung gespeichert",
      badge: `ORIVE · ${res.checkId}`,
      body: "Du erhältst ab sofort keine weiteren Seeker-Anfragen mehr über ORIVE. Dem Seeker haben wir automatisch passende Alternativen vorgeschlagen.",
      accent: "#64748B",
    });
    return new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const html = renderHtmlPage({
    title: res.alreadyRecorded ? "Bereits als ausgebucht gemeldet" : "Als ausgebucht markiert",
    badge: `ORIVE · ${res.checkId}`,
    body: `Danke für die schnelle Rückmeldung zu „${res.offerTitle}“. Wir pausieren Anfragen dazu kurzfristig und haben dem Seeker automatisch passende Alternativen gesendet.`,
    accent: "#0284C7",
    tgUrl,
  });
  return new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
