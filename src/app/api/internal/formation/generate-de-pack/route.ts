import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { createHash } from 'crypto';
import { getSupabaseAdmin, logFormationAudit, verifyWebhookSecret } from '@/lib/formation';

export const dynamic = 'force-dynamic';

function sanitizeWinAnsi(input: string): string {
  return String(input ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '-')
    .trim();
}

function wrapText(text: string, maxChars = 82): string[] {
  const words = sanitizeWinAnsi(text).split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!w) continue;
    if ((cur + ' ' + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : ['-'];
}

export async function POST(req: Request) {
  try {
    if (!verifyWebhookSecret(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { case_id } = (await req.json()) as { case_id?: string };
    if (!case_id) {
      return NextResponse.json({ error: 'case_id required' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: fCase, error } = await admin
      .from('formation_cases')
      .select('*, formation_intake(*)')
      .eq('id', case_id)
      .single();

    if (error || !fCase || !fCase.formation_intake) {
      return NextResponse.json({ error: 'Case or intake not found' }, { status: 404 });
    }

    const intake = fCase.formation_intake;
    const cs = (intake.country_specific || {}) as Record<string, any>;
    const ai = (intake.ai_precheck || {}) as Record<string, any>;

    // Deterministic PDF generation using pdf-lib (zero LLM/browser hallucination)
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([595.28, 841.89]); // A4
    let y = 795;
    const marginX = 50;

    const ensureSpace = (needed = 40) => {
      if (y < needed + 40) {
        page = pdfDoc.addPage([595.28, 841.89]);
        y = 795;
      }
    };

    const heading = (title: string) => {
      ensureSpace(50);
      y -= 10;
      page.drawText(sanitizeWinAnsi(title), {
        x: marginX,
        y,
        size: 13,
        font: fontBold,
        color: rgb(0.01, 0.13, 0.25),
      });
      y -= 6;
      page.drawLine({
        start: { x: marginX, y },
        end: { x: 545, y },
        thickness: 0.75,
        color: rgb(0.0, 0.5, 0.5),
      });
      y -= 16;
    };

    const row = (label: string, value: string) => {
      const lines = wrapText(value, 64);
      ensureSpace(lines.length * 14 + 10);
      page.drawText(sanitizeWinAnsi(label), {
        x: marginX,
        y,
        size: 9.5,
        font: fontBold,
        color: rgb(0.25, 0.3, 0.35),
      });
      for (let i = 0; i < lines.length; i++) {
        page.drawText(lines[i], {
          x: marginX + 165,
          y: y - i * 13,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.1, 0.12, 0.15),
        });
      }
      y -= lines.length * 13 + 6;
    };

    const paragraph = (text: string) => {
      const lines = wrapText(text, 88);
      ensureSpace(lines.length * 13 + 8);
      for (const l of lines) {
        page.drawText(l, {
          x: marginX,
          y,
          size: 9,
          font: fontRegular,
          color: rgb(0.2, 0.24, 0.28),
        });
        y -= 13;
      }
      y -= 4;
    };

    // Header
    page.drawText('ORIVE FORMATION - EINZELUNTERNEHMEN (DE)', {
      x: marginX,
      y,
      size: 16,
      font: fontBold,
      color: rgb(0.01, 0.13, 0.25),
    });
    y -= 18;
    page.drawText(
      sanitizeWinAnsi(`Einreichungs- & Ausfuellpaket (Self-Filing) | Case-ID: ${fCase.id} | Stand: ${new Date().toISOString().slice(0, 10)}`),
      { x: marginX, y, size: 8.5, font: fontRegular, color: rgb(0.4, 0.45, 0.5) }
    );
    y -= 20;

    heading('1. Stammdaten der gruendenden Person');
    row('Vor- und Nachname:', `${intake.legal_first_name} ${intake.legal_last_name}`);
    row('Geburtsdatum:', String(intake.birth_date));
    row('Staatsangehoerigkeit:', String(intake.nationality));
    row('Wohn- / Betriebsanschrift:', `${intake.street_address}, ${intake.postal_code} ${intake.city} (${intake.residence_country})`);
    row('E-Mail / Telefon:', `${intake.email}${intake.phone ? ' | ' + intake.phone : ''}`);
    row('Steuer-ID (DE):', cs.tax_id ? String(cs.tax_id) : 'Noch nicht angegeben (fuer ELSTER bereithalten)');
    row('IDnow KYC-Status:', fCase.idnow_status === 'success' ? `Verifiziert (${fCase.idnow_ident_id || '-'})` : String(fCase.idnow_status || 'ausstehend'));

    heading('2. Angaben zur selbststaendigen Taetigkeit');
    row('Geplanter Beginn:', String(intake.planned_start_date));
    row('Geschaeftsbezeichnung:', intake.trade_name ? String(intake.trade_name) : `${intake.legal_first_name} ${intake.legal_last_name}`);
    row('Zustaendige Gemeinde:', String(cs.municipality || intake.city));
    row('Nebenerwerb:', cs.is_side_business ? 'Ja (Nebenerwerb)' : 'Nein (Haupterwerb)');
    row('Taetigkeitsbeschreibung:', String(intake.activity_description));
    row('Geschaetzter Jahresumsatz:', `${intake.estimated_annual_revenue_eur ?? 0} EUR`);
    row('Kleinunternehmer (§ 19 UStG):', intake.kleinunternehmer_opt_in ? 'Ja (Option gewuenscht - Grenzen pruefen)' : 'Nein (Regelbesteuerung)');

    heading('3. Unverbindliche Vorpruefung (Einordnung & WZ-Code)');
    row('Einschaetzung (Hinweis):', String(ai.suggested_classification || 'Manuelle Pruefung durch HITL-Reviewer'));
    row('WZ-2008 Code-Vorschlag:', String(ai.suggested_activity_code || 'Wird im HITL-Review ergaenzt'));
    if (Array.isArray(ai.risk_flags) && ai.risk_flags.length > 0) {
      row('Pruefhinweise:', ai.risk_flags.join('; '));
    }

    heading('4. Schritt-fuer-Schritt Einreichung (Deutschland)');
    paragraph('Schritt A - Gewerbeanmeldung (nur bei gewerblicher Taetigkeit nach § 14 GewO): Reiche die oben genannten Daten ueber das Wirtschafts-Service-Portal (BundID) oder das Gewerbeamt deiner Gemeinde (Formular GewA 1) ein. Bei rein freiberuflicher Taetigkeit (§ 18 EStG) entfaellt das Gewerbeamt.');
    paragraph('Schritt B - Fragebogen zur steuerlichen Erfassung (ELSTER): Logge dich unter elster.de ein, waehle "Fragebogen zur steuerlichen Erfassung fuer Einzelunternehmen" und uebernimm die geprüften Daten aus Abschnitt 1 und 2. Falls du grenzueberschreitende B2B-Leistungen in der EU erbringst, beantrage im selben Formular direkt die USt-IdNr.');
    paragraph('Schritt C - Nachweis im ORIVE Dashboard: Sobald du deine Steuernummer (und ggf. Gewerbeschein) erhalten hast, kannst du den Nachweis sicher in deinem ORIVE Dokumentensafe ablegen.');

    heading('Rechtlicher Hinweis (StBerG / RDG)');
    paragraph('Dieses Dokument wurde automatisiert aus deinen validierten Angaben erzeugt und vor Freigabe durch einen Menschen auf Vollstaendigkeit geprueft. ORIVE erbringt keine individuelle Rechts- oder Steuerberatung (§ 3 StBerG / RDG). Die verbindliche Einordnung (Freiberufler vs. Gewerbe) trifft das zustaendige Finanzamt.');

    const pdfBytes = await pdfDoc.save();
    const sha256 = createHash('sha256').update(pdfBytes).digest('hex');

    // Determine next version number
    const { count } = await admin
      .from('formation_documents')
      .select('id', { count: 'exact', head: true })
      .eq('case_id', fCase.id)
      .eq('doc_type', 'tax_registration_guide_pdf');

    const version = (count || 0) + 1;
    const storagePath = `${fCase.user_id}/${fCase.id}/de_einzelunternehmen_paket_v${version}.pdf`;

    const { error: uploadErr } = await admin.storage
      .from('formation-documents')
      .upload(storagePath, pdfBytes, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadErr) {
      console.error('[Formation PDF Upload Error]:', uploadErr);
      return NextResponse.json({ error: 'PDF upload failed' }, { status: 500 });
    }

    const { data: docRow, error: docErr } = await admin
      .from('formation_documents')
      .insert({
        case_id: fCase.id,
        user_id: fCase.user_id,
        doc_type: 'tax_registration_guide_pdf',
        storage_path: storagePath,
        sha256_checksum: sha256,
        version,
        is_visible_to_user: false, // Unlocked only after HITL approval
      })
      .select('id')
      .single();

    if (docErr || !docRow) {
      console.error('[Formation Doc Insert Error]:', docErr);
      return NextResponse.json({ error: 'Document metadata insert failed' }, { status: 500 });
    }

    const prevStatus = fCase.status;
    await admin
      .from('formation_cases')
      .update({ status: 'docs_generated' })
      .eq('id', fCase.id);

    await logFormationAudit(admin, {
      case_id: fCase.id,
      actor_type: 'system',
      event_type: 'de_pdf_pack_generated',
      from_status: prevStatus,
      to_status: 'docs_generated',
      payload: { document_id: docRow.id, storage_path: storagePath, sha256, version },
    });

    return NextResponse.json({
      ok: true,
      documentId: docRow.id,
      storagePath,
      sha256,
      version,
    });
  } catch (err: any) {
    console.error('[Formation PDF Generator Error]:', err);
    return NextResponse.json({ error: err?.message || 'PDF generation failed' }, { status: 500 });
  }
}
