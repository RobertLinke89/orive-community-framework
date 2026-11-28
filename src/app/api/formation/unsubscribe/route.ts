import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/formation';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') || '';
  if (!/^[0-9a-f-]{36}$/i.test(token)) {
    return new NextResponse('Ungültiger Abmeldelink.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  try {
    const admin = getSupabaseAdmin();
    await admin
      .from('formation_funnel_sessions')
      .update({
        unsubscribed_at: new Date().toISOString(),
        followup_status: 'unsubscribed',
      })
      .eq('unsubscribe_token', token);
  } catch (err) {
    console.error('[Formation Unsubscribe Error]:', err);
  }

  return new NextResponse(
    `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Abgemeldet – ORIVE Formation</title></head>
     <body style="font-family:system-ui,sans-serif;max-width:480px;margin:80px auto;padding:24px;color:#01223F;text-align:center">
       <h1 style="font-size:20px">Erinnerungen abbestellt</h1>
       <p style="font-size:14px;color:#475569">Du erhältst keine weiteren Follow-up-E-Mails zu deinem Namenscheck von ORIVE Formation.</p>
       <p style="margin-top:24px"><a href="https://orive.co/formation" style="color:#017F80;font-size:13px">Zurück zu ORIVE</a></p>
     </body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}
