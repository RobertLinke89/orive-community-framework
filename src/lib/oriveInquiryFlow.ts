import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import {
  findAlternativeFacilitators,
  type AlternativeFacilitator,
} from "@/lib/oriveUserContext";
import {
  notifySeekerMultiChannel,
  oriveTelegramStartUrl,
  sendTelegramDirect,
  type NotificationChannel,
} from "@/lib/oriveMessaging";

export type InquiryDecision = "available" | "unavailable" | "opt_out";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UNAVAILABLE_CACHE_MS = 30 * 60 * 1000;
const VALID_DECISIONS = new Set<InquiryDecision>(["available", "unavailable", "opt_out"]);

function signingSecret(): string {
  return process.env.ORIVE_SIGNING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CRON_SECRET || "orive-inquiry-dev";
}

function supabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, key };
}

function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function newOriveCheckId(): string {
  return `ORV-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export interface InquiryTokenPayload {
  checkId: string;
  facilitatorId: string;
  profileSlug: string;
  offerTitle: string;
  exp: number;
}

export function signInquiryToken(payload: Omit<InquiryTokenPayload, "exp">, ttlMs = TOKEN_TTL_MS): string {
  const full: InquiryTokenPayload = { ...payload, exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = createHmac("sha256", signingSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyInquiryToken(token: string, nowMs = Date.now()): InquiryTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = createHmac("sha256", signingSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as InquiryTokenPayload;
    if (!data?.checkId || !data?.facilitatorId) return null;
    if (data.exp && Number(data.exp) < nowMs) return null;
    return data;
  } catch {
    return null;
  }
}

export interface FacilitatorPrefs {
  facilitator_id: string;
  email: string | null;
  telegram_chat_id: string | null;
  whatsapp_phone: string | null;
  opted_out: boolean;
  unavailable_offers: Record<string, { checkId: string; at: string }>;
  leads_received: number;
  leads_confirmed: number;
}

export async function getFacilitatorPrefs(facilitatorId: string): Promise<FacilitatorPrefs | null> {
  const { url, key } = supabaseConfig();
  if (!url || !key || !facilitatorId) return null;
  try {
    const r = await fetch(
      `${url}/rest/v1/facilitator_inquiry_prefs?facilitator_id=eq.${encodeURIComponent(facilitatorId)}&limit=1`,
      { cache: "no-store", headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as FacilitatorPrefs[];
    return rows[0] || null;
  } catch {
    return null;
  }
}

export async function upsertFacilitatorPrefs(patch: Partial<FacilitatorPrefs> & { facilitator_id: string }): Promise<void> {
  const { url, key } = supabaseConfig();
  if (!url || !key) return;
  try {
    await fetch(`${url}/rest/v1/facilitator_inquiry_prefs`, {
      method: "POST",
      cache: "no-store",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
    });
  } catch (err) {
    console.warn("[oriveInquiryFlow] upsertFacilitatorPrefs failed:", String((err as Error)?.message || err));
  }
}

export function isOfferCachedUnavailable(prefs: FacilitatorPrefs | null, offerKey: string, nowMs = Date.now()): boolean {
  const entry = prefs?.unavailable_offers?.[offerKey];
  if (!entry?.at) return false;
  const ts = Date.parse(entry.at);
  return Boolean(ts && nowMs - ts <= UNAVAILABLE_CACHE_MS);
}

export function buildFacilitatorActionEmail(input: {
  baseUrl: string;
  checkId: string;
  token: string;
  facilitatorName: string;
  offerTitle: string;
  profileUrl: string;
  seekerName: string;
  seekerEmail: string;
  seekerChannel: NotificationChannel;
  message: string;
  preferredDate: string | null;
  contextSummary: string;
  contextTags: string[];
  leadsReceived: number;
  lang: string;
}): { subject: string; html: string; text: string } {
  const isDe = (input.lang || "de").toLowerCase().startsWith("de");
  const base = input.baseUrl.replace(/\/$/, "");
  const availableUrl = `${base}/api/inquiry/respond?token=${encodeURIComponent(input.token)}&decision=available`;
  const unavailableUrl = `${base}/api/inquiry/respond?token=${encodeURIComponent(input.token)}&decision=unavailable`;
  const optOutUrl = `${base}/api/inquiry/respond?token=${encodeURIComponent(input.token)}&decision=opt_out`;
  const tgUrl = oriveTelegramStartUrl(`fac_${input.checkId}`);

  const subject = isDe
    ? `Kostenlose Seeker-Anfrage (${input.checkId}): ${input.offerTitle} – 1 Klick zum Bestätigen`
    : `Free Seeker Enquiry (${input.checkId}): ${input.offerTitle} – 1 click to confirm`;

  const dateLine = input.preferredDate
    ? (isDe ? `Wunschtermin: ${input.preferredDate}` : `Preferred date: ${input.preferredDate}`)
    : (isDe ? "Wunschtermin: flexibel" : "Preferred date: flexible");

  const leadBadge = isDe
    ? `Kostenlose Anfrage #${Math.max(1, input.leadsReceived)} über ORIVE · 0 % Provision`
    : `Free enquiry #${Math.max(1, input.leadsReceived)} via ORIVE · 0% commission`;

  const tagsHtml = input.contextTags.length
    ? `<div style="margin:10px 0 0">${input.contextTags
        .map(
          (tag) =>
            `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border-radius:999px;background:#E6FAF7;color:#015F63;font-size:12px;font-weight:600">${esc(tag)}</span>`
        )
        .join("")}</div>`
    : "";

  const tgBlock = tgUrl
    ? `<p style="margin:18px 0 0;padding:12px 14px;border-radius:12px;background:#F1F5F9;font-size:13px;color:#334155">
        ${isDe ? "Schneller reagieren?" : "Want faster alerts?"}
        <a href="${esc(tgUrl)}" style="color:#017F80;font-weight:700;text-decoration:underline">${isDe ? "Anfragen direkt per Telegram erhalten →" : "Receive leads directly on Telegram →"}</a>
      </p>`
    : "";

  const html = `<!DOCTYPE html><html lang="${isDe ? "de" : "en"}"><body style="margin:0;padding:24px;background:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;color:#01223F;line-height:1.55">
  <div style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:18px;padding:24px">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#017F80">${esc(leadBadge)}</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.25">${isDe ? "Neue Anfrage für" : "New enquiry for"} ${esc(input.facilitatorName)}</h1>
    <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:14px 16px;margin:14px 0">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#64748B">${isDe ? "Seeker-Kontext" : "Seeker context"}</div>
      <div style="margin-top:4px;font-size:14px;font-weight:600;color:#01223F">${esc(input.contextSummary)}</div>
      ${tagsHtml}
    </div>
    <p style="margin:12px 0;font-size:14px">
      <strong>${isDe ? "Angebot" : "Offer"}:</strong> ${esc(input.offerTitle)}<br/>
      <strong>${isDe ? "Seeker" : "Seeker"}:</strong> ${esc(input.seekerName)} (${esc(input.seekerEmail)})<br/>
      <strong>${esc(dateLine)}</strong>
    </p>
    <div style="margin:14px 0;padding:12px 14px;border-left:3px solid #00CDAC;background:#F8FAFC;font-size:14px">
      ${esc(input.message).replace(/\n/g, "<br/>")}
    </div>
    <p style="margin:18px 0 10px;font-size:13px;font-weight:700;color:#01223F">${isDe ? "Mit 1 Klick antworten (Seeker erhält sofort Bestätigung):" : "Reply in 1 click (Seeker is notified immediately):"}</p>
    <div style="margin:0 0 14px">
      <a href="${esc(availableUrl)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:999px;background:#00CDAC;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none">${isDe ? "✓ Passt / Platz frei" : "✓ Available / Spot open"}</a>
      <a href="${esc(unavailableUrl)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:999px;background:#FFFFFF;border:1px solid #CBD5E1;color:#01223F;font-weight:600;font-size:14px;text-decoration:none">${isDe ? "✕ Gerade ausgebucht" : "✕ Currently full"}</a>
    </div>
    ${tgBlock}
    <p style="margin:18px 0 0;font-size:12px;color:#64748B">
      ${isDe ? "Du kannst auch direkt auf diese E-Mail antworten (Reply-To = Seeker)." : "You can also reply directly to this email (Reply-To = Seeker)."}
      · <a href="${esc(input.profileUrl)}" style="color:#64748B">${isDe ? "Profil" : "Profile"}</a>
      · <a href="${esc(optOutUrl)}" style="color:#64748B">${isDe ? "Keine weiteren Anfragen" : "Opt out"}</a>
    </p>
  </div>
</body></html>`;

  const text = [
    leadBadge,
    `${isDe ? "Anfrage" : "Enquiry"} ${input.checkId}: ${input.offerTitle}`,
    `${isDe ? "Kontext" : "Context"}: ${input.contextSummary}`,
    `Seeker: ${input.seekerName} <${input.seekerEmail}>`,
    dateLine,
    "",
    input.message,
    "",
    `${isDe ? "1-Klick Passt / Platz frei" : "1-Click Available"}: ${availableUrl}`,
    `${isDe ? "1-Klick Ausgebucht" : "1-Click Unavailable"}: ${unavailableUrl}`,
    ...(tgUrl ? [`Telegram: ${tgUrl}`] : []),
    `${isDe ? "Keine Anfragen mehr" : "Opt out"}: ${optOutUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildSeekerDecisionMessages(input: {
  decision: InquiryDecision;
  checkId: string;
  facilitatorName: string;
  facilitatorEmail?: string | null;
  profileUrl: string;
  offerTitle: string;
  preferredDate?: string | null;
  alternatives: AlternativeFacilitator[];
  lang: string;
}): { subject: string; html: string; text: string; shortChatMessage: string } {
  const isDe = (input.lang || "de").toLowerCase().startsWith("de");

  if (input.decision === "available") {
    const subject = isDe
      ? `✓ Bestätigt: ${input.facilitatorName} hat Platz für „${input.offerTitle}“`
      : `✓ Confirmed: ${input.facilitatorName} is available for "${input.offerTitle}"`;

    const contactLine = input.facilitatorEmail
      ? (isDe ? `Direktkontakt: ${input.facilitatorEmail}` : `Direct contact: ${input.facilitatorEmail}`)
      : "";

    const html = `<!DOCTYPE html><html lang="${isDe ? "de" : "en"}"><body style="margin:0;padding:24px;background:#F8FAFC;font-family:system-ui,sans-serif;color:#01223F;line-height:1.55">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:18px;padding:24px">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;color:#017F80">ORIVE · ${esc(input.checkId)}</p>
    <h1 style="margin:0 0 12px;font-size:20px">${isDe ? "Gute Nachrichten – es passt!" : "Good news – it's available!"}</h1>
    <p style="font-size:14px"><strong>${esc(input.facilitatorName)}</strong> ${isDe ? "hat deine Anfrage für" : "confirmed availability for"} <strong>${esc(input.offerTitle)}</strong>${input.preferredDate ? ` (${esc(input.preferredDate)})` : ""}.</p>
    ${contactLine ? `<p style="font-size:14px">${esc(contactLine)}</p>` : ""}
    <p style="margin:18px 0"><a href="${esc(input.profileUrl)}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#00CDAC;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none">${isDe ? "Zum Profil & Details" : "View profile & details"}</a></p>
  </div>
</body></html>`;

    const text = [
      `ORIVE (${input.checkId})`,
      isDe
        ? `Gute Nachrichten: ${input.facilitatorName} hat deine Anfrage für "${input.offerTitle}" bestätigt.`
        : `Good news: ${input.facilitatorName} confirmed your enquiry for "${input.offerTitle}".`,
      ...(contactLine ? [contactLine] : []),
      input.profileUrl,
    ].join("\n");

    const shortChatMessage = isDe
      ? `✓ <b>Bestätigt (${esc(input.checkId)})</b>\n${esc(input.facilitatorName)} hat Platz für „${esc(input.offerTitle)}“.\n${contactLine ? `${esc(contactLine)}\n` : ""}${esc(input.profileUrl)}`
      : `✓ <b>Confirmed (${esc(input.checkId)})</b>\n${esc(input.facilitatorName)} is available for "${esc(input.offerTitle)}".\n${contactLine ? `${esc(contactLine)}\n` : ""}${esc(input.profileUrl)}`;

    return { subject, html, text, shortChatMessage };
  }

  // Unavailable or opt_out → send top matching alternatives immediately
  const subject = isDe
    ? `Update zu deiner Anfrage (${input.checkId}) + passende Alternativen`
    : `Update on your enquiry (${input.checkId}) + matching alternatives`;

  const altHtml = input.alternatives.length
    ? `<h2 style="margin:18px 0 10px;font-size:15px">${isDe ? "Passende Alternativen für dich:" : "Matching alternatives for you:"}</h2>
       <ul style="margin:0;padding:0;list-style:none">${input.alternatives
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
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;color:#64748B">ORIVE · ${esc(input.checkId)}</p>
    <h1 style="margin:0 0 12px;font-size:20px">${isDe ? "Aktuell leider ausgebucht" : "Currently unavailable"}</h1>
    <p style="font-size:14px"><strong>${esc(input.facilitatorName)}</strong> ${isDe ? "kann den Termin für" : "cannot take"} <strong>${esc(input.offerTitle)}</strong> ${isDe ? "gerade leider nicht annehmen." : "right now."}</p>
    ${altHtml}
  </div>
</body></html>`;

  const altText = input.alternatives
    .map((a, idx) => `${idx + 1}. ${a.name} (${[a.primary, a.city].filter(Boolean).join(", ")}) -> ${a.url}`)
    .join("\n");

  const text = [
    `ORIVE (${input.checkId})`,
    isDe
      ? `${input.facilitatorName} ist für "${input.offerTitle}" aktuell leider ausgebucht.`
      : `${input.facilitatorName} is currently unavailable for "${input.offerTitle}".`,
    ...(altText ? ["", isDe ? "Passende Alternativen:" : "Matching alternatives:", altText] : []),
  ].join("\n");

  const shortChatMessage = isDe
    ? `Update (${esc(input.checkId)}): ${esc(input.facilitatorName)} ist für „${esc(input.offerTitle)}“ aktuell leider ausgebucht.${
        input.alternatives.length
          ? `\n\n<b>Passende Alternativen:</b>\n${input.alternatives.map((a) => `• ${esc(a.name)}: ${esc(a.url)}`).join("\n")}`
          : ""
      }`
    : `Update (${esc(input.checkId)}): ${esc(input.facilitatorName)} is currently unavailable for "${esc(input.offerTitle)}".${
        input.alternatives.length
          ? `\n\n<b>Matching alternatives:</b>\n${input.alternatives.map((a) => `• ${esc(a.name)}: ${esc(a.url)}`).join("\n")}`
          : ""
      }`;

  return { subject, html, text, shortChatMessage };
}

export async function recordFacilitatorDecision(input: {
  token: string;
  decision: InquiryDecision;
  baseUrl: string;
}): Promise<{
  ok: boolean;
  status: number;
  alreadyRecorded?: boolean;
  decision?: InquiryDecision;
  checkId?: string;
  offerTitle?: string;
  facilitatorName?: string;
  error?: string;
}> {
  if (!VALID_DECISIONS.has(input.decision)) {
    return { ok: false, status: 400, error: "invalid_decision" };
  }
  const payload = verifyInquiryToken(input.token);
  if (!payload) {
    return { ok: false, status: 400, error: "invalid_or_expired_token" };
  }

  const { url, key } = supabaseConfig();
  if (!url || !key) return { ok: false, status: 500, error: "db_not_configured" };
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  // Fetch inquiry row by check_id
  const getRes = await fetch(
    `${url}/rest/v1/directory_inquiries?check_id=eq.${encodeURIComponent(payload.checkId)}&limit=1`,
    { cache: "no-store", headers }
  );
  const rows = getRes.ok ? ((await getRes.json()) as any[]) : [];
  const row = rows[0];
  if (!row) return { ok: false, status: 404, error: "inquiry_not_found" };

  // Idempotency guard
  if (row.decision) {
    return {
      ok: true,
      status: 200,
      alreadyRecorded: true,
      decision: row.decision as InquiryDecision,
      checkId: payload.checkId,
      offerTitle: row.offer_title || payload.offerTitle,
      facilitatorName: row.facilitator_name || payload.profileSlug,
    };
  }

  const nowIso = new Date().toISOString();
  const prefs = await getFacilitatorPrefs(payload.facilitatorId);

  // Update facilitator prefs (opt-out, unavailable cache, confirmed counter)
  const nextUnavailable = { ...(prefs?.unavailable_offers || {}) };
  const offerKey = String(row.offer_title || payload.offerTitle || "general").toLowerCase().slice(0, 120);
  if (input.decision === "unavailable") {
    nextUnavailable[offerKey] = { checkId: payload.checkId, at: nowIso };
  } else if (input.decision === "available") {
    delete nextUnavailable[offerKey];
  }

  await upsertFacilitatorPrefs({
    facilitator_id: payload.facilitatorId,
    email: row.facilitator_email || prefs?.email || null,
    opted_out: input.decision === "opt_out" ? true : Boolean(prefs?.opted_out),
    unavailable_offers: nextUnavailable,
    leads_received: prefs?.leads_received || 1,
    leads_confirmed: (prefs?.leads_confirmed || 0) + (input.decision === "available" ? 1 : 0),
  });

  // Compute alternatives on decline/opt_out
  let alternatives: AlternativeFacilitator[] = [];
  if (input.decision !== "available") {
    alternatives = await findAlternativeFacilitators({
      excludeSlug: row.profile_slug || payload.profileSlug,
      categories: Array.isArray(row.context_tags) ? row.context_tags : [],
      message: row.message || "",
      baseUrl: input.baseUrl,
      limit: 3,
    });
  }

  // Persist decision on directory_inquiries
  const nextStatus = input.decision === "available" ? "confirmed" : input.decision === "opt_out" ? "opt_out" : "declined";
  await fetch(`${url}/rest/v1/directory_inquiries?check_id=eq.${encodeURIComponent(payload.checkId)}`, {
    method: "PATCH",
    cache: "no-store",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      decision: input.decision,
      status: nextStatus,
      responded_at: nowIso,
      alternatives_sent: alternatives.map((a) => ({ slug: a.slug, name: a.name, url: a.url })),
    }),
  });

  // Immediately notify Seeker on their chosen channel (Telegram / WhatsApp / Email)
  const seekerMsgs = buildSeekerDecisionMessages({
    decision: input.decision,
    checkId: payload.checkId,
    facilitatorName: row.facilitator_name || payload.profileSlug,
    facilitatorEmail: row.facilitator_email || null,
    profileUrl: `${input.baseUrl.replace(/\/$/, "")}/${row.profile_slug || payload.profileSlug}`,
    offerTitle: row.offer_title || payload.offerTitle,
    preferredDate: row.preferred_date || null,
    alternatives,
    lang: row.lang || "de",
  });

  await notifySeekerMultiChannel({
    channel: (row.seeker_channel || "email") as NotificationChannel,
    seekerEmail: row.email,
    seekerContact: row.seeker_contact || null,
    subject: seekerMsgs.subject,
    html: seekerMsgs.html,
    text: seekerMsgs.text,
    shortChatMessage: seekerMsgs.shortChatMessage,
    replyTo: input.decision === "available" && row.facilitator_email ? row.facilitator_email : undefined,
  });

  return {
    ok: true,
    status: 200,
    alreadyRecorded: false,
    decision: input.decision,
    checkId: payload.checkId,
    offerTitle: row.offer_title || payload.offerTitle,
    facilitatorName: row.facilitator_name || payload.profileSlug,
  };
}

export async function notifyFacilitatorOnTelegramIfLinked(input: {
  prefs: FacilitatorPrefs | null;
  checkId: string;
  token: string;
  baseUrl: string;
  offerTitle: string;
  seekerName: string;
  contextSummary: string;
  message: string;
  lang: string;
}): Promise<boolean> {
  if (!input.prefs?.telegram_chat_id) return false;
  const isDe = (input.lang || "de").toLowerCase().startsWith("de");
  const base = input.baseUrl.replace(/\/$/, "");
  const availableUrl = `${base}/api/inquiry/respond?token=${encodeURIComponent(input.token)}&decision=available`;
  const unavailableUrl = `${base}/api/inquiry/respond?token=${encodeURIComponent(input.token)}&decision=unavailable`;

  const text = isDe
    ? `<b>Neue kostenlose Seeker-Anfrage (${esc(input.checkId)})</b>\n<b>Angebot:</b> ${esc(input.offerTitle)}\n<b>Kontext:</b> ${esc(input.contextSummary)}\n<b>Seeker:</b> ${esc(input.seekerName)}\n\n„${esc(input.message.slice(0, 400))}“`
    : `<b>New free Seeker enquiry (${esc(input.checkId)})</b>\n<b>Offer:</b> ${esc(input.offerTitle)}\n<b>Context:</b> ${esc(input.contextSummary)}\n<b>Seeker:</b> ${esc(input.seekerName)}\n\n"${esc(input.message.slice(0, 400))}"`;

  const res = await sendTelegramDirect({
    chatId: input.prefs.telegram_chat_id,
    text,
    buttons: [
      [
        { text: isDe ? "✓ Passt / Platz frei" : "✓ Available", url: availableUrl },
        { text: isDe ? "✕ Ausgebucht" : "✕ Full", url: unavailableUrl },
      ],
    ],
  });
  return res.ok;
}
