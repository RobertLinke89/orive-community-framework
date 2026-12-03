import { NextResponse } from "next/server";
import { findAlternativeFacilitators, type AlternativeFacilitator } from "@/lib/oriveUserContext";
import { notifySeekerMultiChannel, type NotificationChannel } from "@/lib/oriveMessaging";

export const dynamic = "force-dynamic";

function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTimeoutMessages(input: {
  checkId: string;
  facilitatorName: string;
  offerTitle: string;
  alternatives: AlternativeFacilitator[];
  lang: string;
}) {
  const isDe = (input.lang || "de").toLowerCase().startsWith("de");
  const subject = isDe
    ? `Schnelle Alternativen zu deiner Anfrage (${input.checkId})`
    : `Fast alternatives for your enquiry (${input.checkId})`;

  const altHtml = input.alternatives.length
    ? `<ul style="margin:14px 0 0;padding:0;list-style:none">${input.alternatives
        .map(
          (a) =>
            `<li style="margin:0 0 10px;padding:12px 14px;border:1px solid #E2E8F0;border-radius:12px">
              <a href="${esc(a.url)}" style="font-weight:700;color:#01223F;text-decoration:none">${esc(a.name)}</a>
              <div style="font-size:12px;color:#64748B;margin-top:2px">${esc([a.primary, a.city, a.country].filter(Boolean).join(" · "))}</div>
            </li>`
        )
        .join("")}</ul>`
    : "";

  const html = `<!DOCTYPE html><html lang="${isDe ? "de" : "en"}"><body style="margin:0;padding:24px;background:#F8FAFC;font-family:system-ui,sans-serif;color:#01223F;line-height:1.55">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:18px;padding:24px">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;color:#017F80">ORIVE · ${esc(input.checkId)}</p>
    <h1 style="margin:0 0 10px;font-size:20px">${isDe ? "Damit du nicht warten musst" : "So you don't have to wait"}</h1>
    <p style="font-size:14px"><strong>${esc(input.facilitatorName)}</strong> ${isDe ? "hat auf deine Anfrage zu" : "hasn't replied yet for"} <strong>${esc(input.offerTitle)}</strong>${isDe ? " bisher noch nicht geantwortet. Falls du schneller weiterkommen möchtest, passen diese Alternativen gut zu deinem Kontext:" : ". If you'd like a faster match, here are top alternatives based on your context:"}</p>
    ${altHtml}
  </div>
</body></html>`;

  const altText = input.alternatives
    .map((a, i) => `${i + 1}. ${a.name} (${[a.primary, a.city].filter(Boolean).join(", ")}) -> ${a.url}`)
    .join("\n");

  const text = [
    `ORIVE (${input.checkId})`,
    isDe
      ? `${input.facilitatorName} hat auf deine Anfrage zu "${input.offerTitle}" bisher noch nicht geantwortet. Hier sind passende Alternativen:`
      : `${input.facilitatorName} hasn't replied yet for "${input.offerTitle}". Here are matching alternatives:`,
    "",
    altText,
  ].join("\n");

  const shortChatMessage = isDe
    ? `<b>ORIVE Update (${esc(input.checkId)})</b>\n${esc(input.facilitatorName)} hat bisher noch nicht geantwortet. Damit du nicht warten musst, passen diese Alternativen zu deiner Anfrage:\n${input.alternatives.map((a) => `• ${esc(a.name)}: ${esc(a.url)}`).join("\n")}`
    : `<b>ORIVE Update (${esc(input.checkId)})</b>\n${esc(input.facilitatorName)} hasn't replied yet. Here are matching alternatives so you don't have to wait:\n${input.alternatives.map((a) => `• ${esc(a.name)}: ${esc(a.url)}`).join("\n")}`;

  return { subject, html, text, shortChatMessage };
}

async function handleFallback(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) {
    return NextResponse.json({ error: "db_not_configured" }, { status: 500 });
  }

  const reqUrl = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "");
  const baseUrl = process.env.PUBLIC_APP_URL || `${proto}://${host}`;
  const nowIso = new Date().toISOString();
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  const q = `${url}/rest/v1/directory_inquiries?status=eq.pending&decision=is.null&check_id=not.is.null&expires_at=lt.${encodeURIComponent(nowIso)}&limit=25`;
  const res = await fetch(q, { cache: "no-store", headers });
  if (!res.ok) {
    return NextResponse.json({ error: `db_query_${res.status}` }, { status: 502 });
  }

  const expiredRows = (await res.json()) as any[];
  let sentCount = 0;

  for (const row of expiredRows) {
    try {
      const alternatives = await findAlternativeFacilitators({
        excludeSlug: row.profile_slug,
        categories: Array.isArray(row.context_tags) ? row.context_tags : [],
        message: row.message || "",
        baseUrl,
        limit: 3,
      });

      const msgs = buildTimeoutMessages({
        checkId: row.check_id,
        facilitatorName: row.facilitator_name || row.profile_slug,
        offerTitle: row.offer_title || "Anfrage",
        alternatives,
        lang: row.lang || "de",
      });

      await notifySeekerMultiChannel({
        channel: (row.seeker_channel || "email") as NotificationChannel,
        seekerEmail: row.email,
        seekerContact: row.seeker_contact || null,
        subject: msgs.subject,
        html: msgs.html,
        text: msgs.text,
        shortChatMessage: msgs.shortChatMessage,
      });

      await fetch(`${url}/rest/v1/directory_inquiries?id=eq.${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        cache: "no-store",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({
          status: "expired_fallback_sent",
          alternatives_sent: alternatives.map((a) => ({ slug: a.slug, name: a.name, url: a.url })),
          responded_at: nowIso,
        }),
      });
      sentCount += 1;
    } catch (err) {
      console.error("[cron/inquiry-fallback] failed for", row.check_id, String((err as Error)?.message || err));
    }
  }

  return NextResponse.json({
    ok: true,
    processed: expiredRows.length,
    sent: sentCount,
    timestamp: nowIso,
  });
}

export async function GET(request: Request) {
  return handleFallback(request);
}

export async function POST(request: Request) {
  return handleFallback(request);
}
