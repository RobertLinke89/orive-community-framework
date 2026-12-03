import { sendEmail } from "@/lib/email";

export type NotificationChannel = "email" | "telegram" | "whatsapp";

export interface TelegramButton {
  text: string;
  url?: string;
  callback_data?: string;
}

export function oriveTelegramBotUsername(): string | null {
  const raw = String(process.env.ORIVE_TELEGRAM_BOT_USERNAME || "").trim().replace(/^@/, "");
  return raw || null;
}

export function oriveTelegramStartUrl(startParam: string): string | null {
  const bot = oriveTelegramBotUsername();
  if (!bot) return null;
  return `https://t.me/${bot}?start=${encodeURIComponent(startParam)}`;
}

export async function sendTelegramDirect(input: {
  chatId: string;
  text: string;
  buttons?: TelegramButton[][];
}): Promise<{ ok: boolean; error?: string }> {
  const token = String(process.env.ORIVE_TELEGRAM_BOT_TOKEN || "").trim();
  if (!token) return { ok: false, error: "telegram_not_configured" };
  const chatId = String(input.chatId || "").trim();
  if (!chatId) return { ok: false, error: "missing_chat_id" };

  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: input.text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    };
    if (input.buttons?.length) {
      payload.reply_markup = { inline_keyboard: input.buttons };
    }
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const errTxt = await r.text().catch(() => "");
      return { ok: false, error: `telegram_${r.status}:${errTxt.slice(0, 120)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String((err as Error)?.message || err) };
  }
}

export async function sendWhatsAppViaRelay(input: {
  phone: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const relayUrl = String(process.env.ORIVE_WA_RELAY_URL || "").trim().replace(/\/$/, "");
  if (!relayUrl) return { ok: false, error: "whatsapp_relay_not_configured" };

  const digits = String(input.phone || "").replace(/[^\d+]/g, "");
  const normalized = digits.startsWith("+") ? digits : digits.startsWith("00") ? `+${digits.slice(2)}` : digits ? `+${digits}` : "";
  if (!/^\+[1-9]\d{7,15}$/.test(normalized)) {
    return { ok: false, error: "invalid_e164_phone" };
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (process.env.ORIVE_WA_RELAY_TOKEN) {
      headers["x-admin-token"] = process.env.ORIVE_WA_RELAY_TOKEN;
    }
    const r = await fetch(`${relayUrl}/api/send`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        channel: "whatsapp",
        to: normalized,
        message: input.text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) {
      const errTxt = await r.text().catch(() => "");
      return { ok: false, error: `wa_relay_${r.status}:${errTxt.slice(0, 120)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String((err as Error)?.message || err) };
  }
}

export async function notifySeekerMultiChannel(input: {
  channel: NotificationChannel;
  seekerEmail: string;
  seekerContact?: string | null;
  subject: string;
  html: string;
  text: string;
  shortChatMessage: string;
  replyTo?: string;
}): Promise<{ primaryChannel: NotificationChannel; deliveredPrimary: boolean; emailSent: boolean; note?: string }> {
  let deliveredPrimary = false;
  let note: string | undefined;

  if (input.channel === "telegram" && input.seekerContact) {
    const tg = await sendTelegramDirect({ chatId: input.seekerContact, text: input.shortChatMessage });
    deliveredPrimary = tg.ok;
    if (!tg.ok) note = tg.error;
  } else if (input.channel === "whatsapp" && input.seekerContact) {
    const wa = await sendWhatsAppViaRelay({ phone: input.seekerContact, text: input.shortChatMessage });
    deliveredPrimary = wa.ok;
    if (!wa.ok) note = wa.error;
  }

  // Always send confirmation email as reliable record (and automatic fallback if messenger isn't connected yet)
  const mail = await sendEmail({
    to: input.seekerEmail,
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: input.replyTo,
    from: process.env.EMAIL_FROM || "ORIVE <hello@orive.co>",
    enquiryResolvedTo: input.seekerEmail,
  });

  if (input.channel === "email") {
    deliveredPrimary = Boolean(mail.success);
  }

  return {
    primaryChannel: input.channel,
    deliveredPrimary,
    emailSent: Boolean(mail.success),
    note,
  };
}
