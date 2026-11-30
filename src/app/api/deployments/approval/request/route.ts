import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createDeploymentOtp, DEPLOYMENT_APPROVER, OTP_TTL_MS, OTP_MAX_ATTEMPTS, sendDeploymentOtp } from "@/lib/deployment-otp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email?.toLowerCase() !== DEPLOYMENT_APPROVER) {
    return NextResponse.json({ error: "Only the designated deployment approver may request approval." }, { status: 403 });
  }

  let body: { project?: string; environment?: string; commit?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const project = String(body.project ?? "").trim();
  const environment = String(body.environment ?? "").trim();
  const commit = String(body.commit ?? "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(project) || environment !== "production" || !/^[0-9a-f]{7,40}$/.test(commit)) {
    return NextResponse.json({ error: "Provide a valid project, production environment and exact commit SHA." }, { status: 400 });
  }

  const db = createAdminClient() as any;
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await db.from("deployment_approvals").select("id", { count: "exact", head: true })
    .eq("created_by", user.id).gte("created_at", since);
  if ((count ?? 0) >= 3) return NextResponse.json({ error: "Approval request limit reached. Try again later." }, { status: 429 });

  const { code, hash } = createDeploymentOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
  const { data, error } = await db.from("deployment_approvals").insert({
    created_by: user.id, approver_email: DEPLOYMENT_APPROVER,
    project_slug: project, target_environment: "production", commit_sha: commit,
    otp_hash: hash, expires_at: expiresAt, attempts: 0,
  }).select("id").single();
  if (error || !data) return NextResponse.json({ error: "Could not create approval request." }, { status: 500 });

  try {
    await sendDeploymentOtp({ code, project, commit, requestId: data.id });
  } catch {
    await db.from("deployment_approvals").update({ status: "delivery_failed" }).eq("id", data.id);
    return NextResponse.json({ error: "OTP email could not be sent. No approval was granted." }, { status: 503 });
  }
  return NextResponse.json({ requestId: data.id, expiresAt, message: "Approval code sent to the registered approver." });
}
