import { NextResponse } from "next/server";
import { sendTelegramDirect } from "@/lib/oriveMessaging";
import { upsertFacilitatorPrefs } from "@/lib/oriveInquiryFlow";

export const dynamic = "force-dynamic";

function supabaseConfig() {
  return {
    url: (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, ""),
    key: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  };
}

export async function POST(req: Request) {
  const expectedSecret = process.env.ORIVE_TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = req.headers.get("x-telegram-bot-api-secret-token") || "";
    if (provided !== expectedSecret) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
  }

  const update = await req.json().catch(() => null);
  const msg = update?.message;
  const chatId = msg?.chat?.id ? String(msg.chat.id) : "";
  const text = String(msg?.text || "").trim();

  if (!chatId || !text) {
    return NextResponse.json({ ok: true });
  }

  const startMatch = text.match(/^\/start(?:@[A-Za-z0-9_]+)?\s+([A-Za-z0-9_-]{4,64})$/i);
  if (!startMatch) {
    await sendTelegramDirect({
      chatId,
      text: "Willkommen bei <b>ORIVE</b>! Nutze den Link aus deiner Anfrage-Mail, um kostenlose Seeker-Anfragen oder Bestätigungen direkt hier in Telegram zu erhalten.",
    });
    return NextResponse.json({ ok: true });
  }

  const param = startMatch[1];
  const { url, key } = supabaseConfig();
  if (!url || !key) return NextResponse.json({ ok: true });
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  // Facilitator links Telegram via /start fac_ORV-XXXXXX
  if (param.startsWith("fac_")) {
    const checkId = param.slice(4).toUpperCase();
    const r = await fetch(
      `${url}/rest/v1/directory_inquiries?check_id=eq.${encodeURIComponent(checkId)}&limit=1`,
      { cache: "no-store", headers }
    );
    const rows = r.ok ? ((await r.json()) as any[]) : [];
    const inq = rows[0];
    if (inq?.facilitator_id) {
      await upsertFacilitatorPrefs({
        facilitator_id: inq.facilitator_id,
        email: inq.facilitator_email || null,
        telegram_chat_id: chatId,
      });
      await sendTelegramDirect({
        chatId,
        text: `✓ <b>Verbunden!</b> Du erhältst ab sofort kostenlose Seeker-Anfragen für <b>${inq.facilitator_name || "dein Profil"}</b> direkt hier in Telegram – mit 1-Klick-Bestätigung.`,
      });
    } else {
      await sendTelegramDirect({
        chatId,
        text: "Anfrage-Code wurde nicht gefunden. Bitte nutze den aktuellen Telegram-Link aus deiner ORIVE-E-Mail.",
      });
    }
    return NextResponse.json({ ok: true });
  }

  // Seeker links Telegram via /start seek_ORV-XXXXXX
  if (param.startsWith("seek_")) {
    const checkId = param.slice(5).toUpperCase();
    await fetch(`${url}/rest/v1/directory_inquiries?check_id=eq.${encodeURIComponent(checkId)}`, {
      method: "PATCH",
      cache: "no-store",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        seeker_channel: "telegram",
        seeker_contact: chatId,
      }),
    });
    await sendTelegramDirect({
      chatId,
      text: `✓ <b>Aktiviert (${checkId})!</b> Sobald der Facilitator bestätigt (oder wir passende Alternativen für dich haben), schicken wir dir das Update sofort hier in Telegram.`,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}
