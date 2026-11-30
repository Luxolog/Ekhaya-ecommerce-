import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEPLOYMENT_APPROVER, OTP_MAX_ATTEMPTS, verifyDeploymentOtp } from "@/lib/deployment-otp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email?.toLowerCase() !== DEPLOYMENT_APPROVER) {
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }

  let body: { requestId?: string; code?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const requestId = String(body.requestId ?? "");
  const code = String(body.code ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Invalid approval code or request." }, { status: 400 });
  }

  const db = createAdminClient() as any;
  const { data: approval, error } = await db.from("deployment_approvals").select("*")
    .eq("id", requestId).eq("created_by", user.id).maybeSingle();
  if (error || !approval) return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
  if (approval.status !== "pending") return NextResponse.json({ error: "This approval request is no longer active." }, { status: 409 });
  if (new Date(approval.expires_at).getTime() <= Date.now()) {
    await db.from("deployment_approvals").update({ status: "expired" }).eq("id", requestId).eq("status", "pending");
    return NextResponse.json({ error: "The code has expired. Request a new one." }, { status: 410 });
  }
  if (approval.attempts >= OTP_MAX_ATTEMPTS) {
    await db.from("deployment_approvals").update({ status: "locked" }).eq("id", requestId).eq("status", "pending");
    return NextResponse.json({ error: "Too many attempts. Request a new code." }, { status: 429 });
  }
  if (!verifyDeploymentOtp(code, approval.otp_hash)) {
    const attempts = approval.attempts + 1;
    await db.from("deployment_approvals").update({
      attempts, status: attempts >= OTP_MAX_ATTEMPTS ? "locked" : "pending",
    }).eq("id", requestId).eq("status", "pending");
    return NextResponse.json({ error: "Incorrect code." }, { status: 400 });
  }

  const { data: updated, error: updateError } = await db.from("deployment_approvals").update({
    status: "approved", approved_at: new Date().toISOString(), otp_hash: "consumed",
  }).eq("id", requestId).eq("status", "pending").lt("expires_at", new Date(Date.now() + 1).toISOString())
    .select("id,project_slug,target_environment,commit_sha,approved_at").maybeSingle();
  if (updateError || !updated) return NextResponse.json({ error: "Approval could not be confirmed. Request a new code." }, { status: 409 });

  return NextResponse.json({
    approved: true, approval: updated,
    message: "Approval recorded for this exact project, production environment and commit.",
  });
}
