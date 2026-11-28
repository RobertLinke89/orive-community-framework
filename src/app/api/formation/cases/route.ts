import { NextResponse } from 'next/server';
import {
  formationIntakeUpdateSchema,
  getAuthenticatedUser,
  getSupabaseAdmin,
  logFormationAudit,
} from '@/lib/formation';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const { data: cases, error } = await admin
      .from('formation_cases')
      .select(`
        *,
        formation_intake (*),
        formation_documents (*),
        formation_audit_log (id, actor_type, event_type, from_status, to_status, created_at)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Formation Cases GET]:', error);
      return NextResponse.json({ error: 'Daten konnten nicht geladen werden.' }, { status: 500 });
    }

    // Filter to visible documents & generate short-lived signed download URLs (5 minutes)
    const enriched = await Promise.all(
      (cases || []).map(async (c: any) => {
        const visibleDocs = (c.formation_documents || []).filter((d: any) => d.is_visible_to_user);
        const signedDocs = await Promise.all(
          visibleDocs.map(async (doc: any) => {
            const { data: signed } = await admin.storage
              .from('formation-documents')
              .createSignedUrl(doc.storage_path, 300);
            return {
              id: doc.id,
              doc_type: doc.doc_type,
              version: doc.version,
              sha256_checksum: doc.sha256_checksum,
              created_at: doc.created_at,
              download_url: signed?.signedUrl || null,
            };
          })
        );

        const audit = (c.formation_audit_log || []).sort(
          (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        return {
          id: c.id,
          country: c.country,
          fulfillment_mode: c.fulfillment_mode,
          tier: c.tier,
          status: c.status,
          currency: c.currency,
          amount_cents: c.amount_cents,
          paid_at: c.paid_at,
          idnow_ident_id: c.idnow_ident_id,
          idnow_status: c.idnow_status,
          idnow_verified_at: c.idnow_verified_at,
          hitl_reviewed_at: c.hitl_reviewed_at,
          hitl_notes: c.hitl_notes,
          created_at: c.created_at,
          updated_at: c.updated_at,
          intake: c.formation_intake || null,
          documents: signedDocs,
          audit_log: audit,
        };
      })
    );

    return NextResponse.json({ cases: enriched });
  } catch (err: any) {
    console.error('[Formation Cases GET Error]:', err);
    return NextResponse.json({ error: err?.message || 'Serverfehler' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
    }

    const raw = await req.json();
    const parsed = formationIntakeUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ungültige Korrekturdaten.', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { case_id, tax_id, municipality, ...directFields } = parsed.data;
    const admin = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await admin
      .from('formation_cases')
      .select('id, status, user_id, formation_intake(country_specific)')
      .eq('id', case_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: 'Gründungsfall nicht gefunden.' }, { status: 404 });
    }

    if (!['draft', 'action_required'].includes(existing.status)) {
      return NextResponse.json(
        { error: 'Angaben können im aktuellen Status nicht mehr bearbeitet werden.' },
        { status: 409 }
      );
    }

    const prevCountrySpecific = ((existing as any).formation_intake?.country_specific || {}) as Record<string, unknown>;
    const nextCountrySpecific = {
      ...prevCountrySpecific,
      ...(tax_id !== undefined ? { tax_id } : {}),
      ...(municipality !== undefined ? { municipality } : {}),
    };

    const { error: updErr } = await admin
      .from('formation_intake')
      .update({
        ...directFields,
        country_specific: nextCountrySpecific,
      })
      .eq('case_id', case_id)
      .eq('user_id', user.id);

    if (updErr) {
      return NextResponse.json({ error: 'Änderungen konnten nicht gespeichert werden.' }, { status: 500 });
    }

    await logFormationAudit(admin, {
      case_id,
      actor_type: 'user',
      actor_id: user.id,
      event_type: 'intake_updated_by_user',
      from_status: existing.status,
      to_status: existing.status,
      payload: { updated_fields: Object.keys(directFields) },
    });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[Formation Cases PATCH Error]:', err);
    return NextResponse.json({ error: err?.message || 'Serverfehler' }, { status: 500 });
  }
}
