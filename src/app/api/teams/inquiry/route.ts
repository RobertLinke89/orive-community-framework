import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { sendEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const company = String(body.company || '').trim().slice(0, 140);
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase();
    const teamSize = String(body.teamSize || '').trim().slice(0, 60);
    const format = String(body.format || '').trim().slice(0, 80);
    const city = String(body.city || '').trim().slice(0, 120);
    const notes = String(body.notes || '').trim().slice(0, 2000);
    const lang: 'de' | 'en' = body.lang === 'en' ? 'en' : 'de';

    if (!company || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        {
          error:
            lang === 'de'
              ? 'Bitte gib Unternehmen und eine gültige geschäftliche E-Mail-Adresse an.'
              : 'Please provide your company name and a valid business email.',
        },
        { status: 400 }
      );
    }

    const refId = `TEAM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const record = {
      refId,
      createdAt: new Date().toISOString(),
      company,
      name,
      email,
      teamSize,
      format,
      city,
      notes,
      lang,
    };

    try {
      const dir = path.join(process.cwd(), '.directory-data');
      await fs.mkdir(dir, { recursive: true });
      await fs.appendFile(path.join(dir, 'teams-inquiries.jsonl'), JSON.stringify(record) + '\n', 'utf8');
    } catch (e) {
      console.warn('[teams/inquiry] failed to persist log:', e);
    }

    const internalTo = process.env.ORIVE_INTERNAL_MAIL_TO || 'hello@orive.co';
    await sendEmail({
      to: internalTo,
      replyTo: email,
      subject: `[ORIVE for Teams ${refId}] ${company} (${format || 'Anfrage'})`,
      html: `
        <h2>Neue ORIVE for Teams (B2B) Anfrage</h2>
        <p><strong>Referenz:</strong> ${esc(refId)}</p>
        <p><strong>Unternehmen:</strong> ${esc(company)}</p>
        <p><strong>Ansprechpartner:</strong> ${esc(name || '–')}</p>
        <p><strong>E-Mail:</strong> ${esc(email)}</p>
        <p><strong>Teamgröße:</strong> ${esc(teamSize || '–')}</p>
        <p><strong>Format:</strong> ${esc(format || '–')}</p>
        <p><strong>Stadt / Region:</strong> ${esc(city || '–')}</p>
        ${notes ? `<p><strong>Details:</strong><br/>${esc(notes).replace(/\n/g, '<br/>')}</p>` : ''}
      `,
      text: `ORIVE for Teams Anfrage ${refId}\nUnternehmen: ${company}\nName: ${name}\nE-Mail: ${email}\nTeamgröße: ${teamSize}\nFormat: ${format}\nOrt: ${city}\nDetails: ${notes}`,
    });

    return NextResponse.json({ ok: true, refId });
  } catch (err: any) {
    console.error('[teams/inquiry] error:', err);
    return NextResponse.json({ error: 'Failed to submit inquiry.' }, { status: 500 });
  }
}
