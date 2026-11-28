import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdmin, logFormationAudit } from "@/lib/formation";

export const dynamic = "force-dynamic";

const H = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
};

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function authorized(req: Request) {
  const pw = process.env.ORIVE_ADMIN_PASSWORD || "";
  const user = process.env.ORIVE_ADMIN_USER || "orive";
  if (pw.length < 12) return false;
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  const dec = Buffer.from(h.slice(6), "base64").toString("utf8");
  const i = dec.indexOf(":");
  if (i < 0) return false;
  return same(dec.slice(0, i), user) && same(dec.slice(i + 1), pw);
}

const deny = () =>
  new NextResponse("Anmeldung erforderlich", {
    status: 401,
    headers: { ...H, "WWW-Authenticate": 'Basic realm="Orive intern", charset="UTF-8"' },
  });

export async function GET(req: Request) {
  if (!authorized(req)) return deny();

  const admin = getSupabaseAdmin();
  const { data: cases, error } = await admin
    .from("formation_cases")
    .select("*, formation_intake(*), formation_documents(*)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return new NextResponse(`DB Error: ${esc(error.message)}`, { status: 500, headers: H });
  }

  const rowsHtml = (
    await Promise.all(
      (cases || []).map(async (c: any) => {
        const intake = c.formation_intake || {};
        const ai = intake.ai_precheck || {};
        const docs = await Promise.all(
          (c.formation_documents || []).map(async (d: any) => {
            const { data: s } = await admin.storage
              .from("formation-documents")
              .createSignedUrl(d.storage_path, 300);
            return s?.signedUrl
              ? `<a href="${esc(s.signedUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.doc_type)} v${esc(d.version)}</a>${d.is_visible_to_user ? " (freigegeben)" : " (intern)"}`
              : `${esc(d.doc_type)} v${esc(d.version)}`;
          })
        );

        const canReview = ["hitl_review", "docs_generated", "kyc_verified", "action_required"].includes(c.status);
        const actions = canReview
          ? `
            <form method="post" style="margin-top:8px;display:flex;flex-direction:column;gap:6px">
              <input type="hidden" name="case_id" value="${esc(c.id)}" />
              <textarea name="notes" rows="2" placeholder="Prüfnotiz / Rückfrage an Facilitator..." style="width:100%;font-size:12px">${esc(c.hitl_notes || "")}</textarea>
              <div style="display:flex;gap:6px">
                <button name="decision" value="approve" style="background:#017F80;color:#fff;border:0;padding:6px 10px;border-radius:4px;cursor:pointer">Freigeben</button>
                <button name="decision" value="request_changes" style="background:#b45309;color:#fff;border:0;padding:6px 10px;border-radius:4px;cursor:pointer">Rückfrage</button>
              </div>
            </form>`
          : "";

        return `
          <tr>
            <td><code>${esc(c.id.slice(0, 8))}</code><br><small>${esc(new Date(c.created_at).toLocaleString("de-DE"))}</small></td>
            <td><b>${esc(c.country)}</b> · ${esc(c.tier)}<br>€${((c.amount_cents || 0) / 100).toFixed(2)}</td>
            <td><b>${esc(intake.legal_first_name)} ${esc(intake.legal_last_name)}</b><br><small>${esc(intake.email)}</small><br><small>${esc(intake.postal_code)} ${esc(intake.city)}</small></td>
            <td style="max-width:280px"><small>${esc(intake.activity_description)}</small>${
              ai.suggested_classification
                ? `<div style="margin-top:4px;padding:4px;background:#f1f5f9;font-size:11px"><b>OpenClaw:</b> ${esc(ai.suggested_classification)} (${esc(ai.suggested_activity_code || "-")})</div>`
                : ""
            }</td>
            <td><small>IDnow: <b>${esc(c.idnow_status || "offen")}</b></small><br><small>${docs.join("<br>") || "Noch kein PDF"}</small></td>
            <td><b>${esc(c.status)}</b>${c.n8n_resume_url ? "<br><small style='color:#017F80'>n8n HITL aktiv</small>" : ""}${actions}</td>
          </tr>`;
      })
    )
  ).join("");

  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>ORIVE Formation HITL Admin</title>
<style>
  body{font-family:system-ui,sans-serif;margin:24px;background:#f8fafc;color:#0f172a}
  table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e2e8f0}
  th,td{padding:10px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top;font-size:13px}
  th{background:#01223F;color:#fff}
</style></head>
<body>
  <h1>ORIVE Formation — Human-in-the-Loop Review</h1>
  <p style="font-size:13px;color:#475569">Prüfe IDnow-Status, OpenClaw-Hinweise und das generierte PDF. Mit „Freigeben“ wird der n8n-Wait-Node fortgesetzt und das Dokument im Facilitator-Dashboard freigeschaltet.</p>
  <table>
    <thead><tr><th>Case</th><th>Land/Paket</th><th>Gründer</th><th>Tätigkeit & OpenClaw</th><th>KYC & Dokumente</th><th>Status & HITL</th></tr></thead>
    <tbody>${rowsHtml || '<tr><td colspan="6">Noch keine Gründungsfälle vorhanden.</td></tr>'}</tbody>
  </table>
</body></html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { ...H, "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  if (!authorized(req)) return deny();

  const form = await req.formData();
  const caseId = String(form.get("case_id") || "").trim();
  const decision = String(form.get("decision") || "").trim();
  const notes = String(form.get("notes") || "").trim();

  if (!caseId || !["approve", "request_changes"].includes(decision)) {
    return new NextResponse("Invalid form payload", { status: 400, headers: H });
  }

  const admin = getSupabaseAdmin();
  const { data: fCase, error } = await admin
    .from("formation_cases")
    .select("id, status, n8n_resume_url")
    .eq("id", caseId)
    .single();

  if (error || !fCase) {
    return new NextResponse("Case not found", { status: 404, headers: H });
  }

  // Prefer resuming the waiting n8n execution if a resume URL is active
  if (fCase.n8n_resume_url) {
    const res = await fetch(fCase.n8n_resume_url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: caseId,
        decision,
        notes,
        reviewer_id: null,
      }),
    }).catch((err) => {
      console.error("[Admin Formation HITL] n8n resume failed:", err);
      return null;
    });

    if (res && res.ok) {
      await logFormationAudit(admin, {
        case_id: caseId,
        actor_type: "human_reviewer",
        event_type: `hitl_${decision}_resumed_n8n`,
        from_status: fCase.status,
        to_status: decision === "approve" ? "ready_for_self_filing" : "action_required",
        payload: { notes },
      });
      return NextResponse.redirect(new URL("/admin/formation", req.url), 303);
    }
  }

  // Fallback: direct state update in Supabase when n8n resume is unavailable
  const nextStatus = decision === "approve" ? "ready_for_self_filing" : "action_required";
  if (decision === "approve") {
    await admin
      .from("formation_documents")
      .update({ is_visible_to_user: true })
      .eq("case_id", caseId);
  }

  await admin
    .from("formation_cases")
    .update({
      status: nextStatus,
      hitl_reviewed_at: new Date().toISOString(),
      hitl_notes: notes || null,
      n8n_resume_url: null,
    })
    .eq("id", caseId);

  await logFormationAudit(admin, {
    case_id: caseId,
    actor_type: "human_reviewer",
    event_type: `hitl_${decision}_direct`,
    from_status: fCase.status,
    to_status: nextStatus,
    payload: { notes },
  });

  return NextResponse.redirect(new URL("/admin/formation", req.url), 303);
}
