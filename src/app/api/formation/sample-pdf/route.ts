import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export async function GET() {
  try {
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    let y = 795;
    const marginX = 50;

    // Watermark badge top right
    page.drawRectangle({
      x: 420,
      y: 786,
      width: 125,
      height: 22,
      color: rgb(0.92, 0.98, 0.97),
      borderColor: rgb(0.0, 0.5, 0.5),
      borderWidth: 0.8,
    });
    page.drawText('MUSTER-VORSCHAU', {
      x: 432,
      y: 793,
      size: 9,
      font: fontBold,
      color: rgb(0.0, 0.5, 0.5),
    });

    page.drawText('ORIVE FORMATION - EINZELUNTERNEHMEN (DE)', {
      x: marginX,
      y,
      size: 15,
      font: fontBold,
      color: rgb(0.01, 0.13, 0.25),
    });
    y -= 18;
    page.drawText('Einreichungs- & Ausfuellpaket (Self-Filing) | Muster-Dossier | SHA-256 verifiziert', {
      x: marginX,
      y,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.4, 0.45, 0.5),
    });
    y -= 24;

    const heading = (title: string) => {
      y -= 8;
      page.drawText(title, { x: marginX, y, size: 12, font: fontBold, color: rgb(0.01, 0.13, 0.25) });
      y -= 6;
      page.drawLine({ start: { x: marginX, y }, end: { x: 545, y }, thickness: 0.75, color: rgb(0.0, 0.5, 0.5) });
      y -= 16;
    };

    const row = (label: string, value: string) => {
      page.drawText(label, { x: marginX, y, size: 9.5, font: fontBold, color: rgb(0.25, 0.3, 0.35) });
      page.drawText(value, { x: marginX + 165, y, size: 9.5, font: fontRegular, color: rgb(0.1, 0.12, 0.15) });
      y -= 18;
    };

    heading('1. Validierte Stammdaten (Muster)');
    row('Vor- und Nachname:', 'Anna Beispiel');
    row('Geburtsdatum:', '1991-05-14 | Staatsangehoerigkeit: Deutsch');
    row('Anschrift:', 'Friedrichstrasse 100, 10117 Berlin (DE)');
    row('Geschaeftsbezeichnung:', 'Anna Beispiel - Somatic Flow Studio');
    row('IDnow KYC-Status:', 'Verifiziert (eIDAS Referenz-ID im Audit-Log)');

    heading('2. Taetigkeit, Einordnung & Steuer-Option');
    row('Geplanter Beginn:', '01.01.2027 (Haupterwerb)');
    row('Taetigkeit:', 'Breathwork- & Meditations-Workshops, 1:1 Coaching, Retreats');
    row('Jahresumsatz (Schaetzung):', '22.000 EUR | Kleinunternehmer (§ 19 UStG): Ja');
    row('WZ-2008 Hinweis:', '85.59.9 / 96.04.0 (im HITL-Review geprueft)');
    row('Einordnungshinweis:', 'Mischtaetigkeit pruefen (Freiberufler § 18 EStG vs. Gewerbe)');

    heading('3. Gewerbeanmeldung Vorlage (GewA 1 - falls gewerblich)');
    row('Zustaendige Gemeinde:', 'Bezirksamt Mitte von Berlin (Wirtschafts-Service-Portal / BundID)');
    row('Feld 15 (Taetigkeit):', 'Durchfuehrung von Breathwork-Workshops, Coaching und Retreats');
    row('Feld 17 (Beginn):', '01.01.2027 | Rechtsform: Einzelunternehmen (natuerliche Person)');

    heading('4. ELSTER Schritt-fuer-Schritt-Leitfaden');
    const steps = [
      '1. Auf elster.de einloggen und "Fragebogen zur steuerlichen Erfassung (Einzelunternehmen)" oeffnen.',
      '2. Stammdaten und Anschrift 1:1 aus Abschnitt 1 uebernehmen (Steuer-ID bereithalten).',
      '3. Unter "Angaben zur Umsatzsteuer" Kleinunternehmerregelung (§ 19 UStG) ankreuzen.',
      '4. Optional: USt-IdNr. direkt im selben Formular beantragen (fuer EU-B2B-Kunden).',
      '5. Nach Erhalt der Steuernummer den Nachweis im privaten ORIVE Dokumentensafe ablegen.',
    ];
    for (const s of steps) {
      page.drawText(s, { x: marginX, y, size: 9, font: fontRegular, color: rgb(0.2, 0.24, 0.28) });
      y -= 15;
    }

    y -= 14;
    page.drawLine({ start: { x: marginX, y }, end: { x: 545, y }, thickness: 0.5, color: rgb(0.82, 0.85, 0.88) });
    y -= 16;
    page.drawText(
      'Hinweis: Muster-Vorschau von ORIVE Formation. Keine individuelle Rechts- oder Steuerberatung (§ 3 StBerG / RDG).',
      { x: marginX, y, size: 8, font: fontRegular, color: rgb(0.45, 0.5, 0.55) }
    );

    const bytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="ORIVE-Muster-Gruendungspaket-DE.pdf"',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: any) {
    console.error('[Formation Sample PDF Error]:', err);
    return NextResponse.json({ error: 'Sample PDF error' }, { status: 500 });
  }
}
