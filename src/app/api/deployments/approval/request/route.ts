import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createDeploymentOtp, isDeploymentApprover, ALLOWED_DEPLOYMENT_PROJECTS, OTP_TTL_MS, sendDeploymentOtp } from "@/lib/deployment-otp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isDeploymentApprover(user.email)) {
    return NextResponse.json({ error: "Only an approved deployment approver may request approval." }, { status: 403 });
  }

  let body: { project?: string; environment?: string; commit?: string; approval?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const project = String(body.project ?? "").trim();
  const environment = String(body.environment ?? "").trim();
  const commit = String(body.commit ?? "").trim().toLowerCase();
  const approval = String(body.approval ?? "");
  if (approval !== "APPROVE") return NextResponse.json({ error: "Type APPROVE to request a production deployment OTP." }, { status: 400 });
  if (!ALLOWED_DEPLOYMENT_PROJECTS.includes(project as typeof ALLOWED_DEPLOYMENT_PROJECTS[number]) || environment !== "production" || !/^[0-9a-f]{40}$/.test(commit)) {
    return NextResponse.json({ error: "Provide an approved project, production environment and exact 40-character commit SHA." }, { status: 400 });
  }

  const projectId = project === "ekhaya-hub" ? "prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs" : "prj_3uM8bUcc7EMtirwBU7JjXU0mkT7j";

  const db = createAdminClient() as unknown as SupabaseClient;
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await db.from("deployment_approvals").select("id", { count: "exact", head: true })
    .eq("created_by", user.id).gte("created_at", since);
  if ((count ?? 0) >= 3) return NextResponse.json({ error: "Approval request limit reached. Try again later." }, { status: 429 });

  const { code, hash } = createDeploymentOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
  const { data, error } = await db.from("deployment_approvals").insert({
    created_by: user.id, approver_email: user.email!.toLowerCase(),
    project_slug: project, vercel_project_id: projectId, target_environment: "production", commit_sha: commit,
    otp_hash: hash, expires_at: expiresAt, attempts: 0,
  }).select("id").single();
  if (error || !data) return NextResponse.json({ error: "Could not create approval request." }, { status: 500 });

  try {
    await sendDeploymentOtp({ code, project, commit, requestId: data.id });
  } catch {
    await db.from("deployment_approvals").update({ status: "delivery_failed" }).eq("id", data.id);
    return NextResponse.json({ error: "OTP email could not be sent. No approval was granted." }, { status: 503 });
  }
  return NextResponse.json({ requestId: data.id, expiresAt, message: "OTP sent to both approved inboxes." });
}
