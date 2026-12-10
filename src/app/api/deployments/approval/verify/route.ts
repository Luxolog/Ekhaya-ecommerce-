import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isDeploymentApprover, hashDeploymentOtp } from "@/lib/deployment-otp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isDeploymentApprover(user.email)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }

  let body: { requestId?: string; code?: string; approval?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const requestId = String(body.requestId ?? "");
  const code = String(body.code ?? "");
  if (String(body.approval ?? "") !== "APPROVE") {
    return NextResponse.json({ error: "You must enter the exact word APPROVE." }, { status: 400 });
  }
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Invalid approval code or request." }, { status: 400 });
  }

  const db = createAdminClient() as unknown as SupabaseClient;
  const candidateHash = hashDeploymentOtp(code);
  const { data, error } = await db.rpc("consume_deployment_otp", {
    p_request_id: requestId,
    p_user_id: user.id,
    p_candidate_hash: candidateHash,
  });

  if (error) return NextResponse.json({ error: "Approval verification is temporarily unavailable." }, { status: 503 });
  const outcome = Array.isArray(data) ? data[0] : data;
  switch (outcome?.result) {
    case "approved":
      return NextResponse.json({
        approved: true,
        approval: { id: outcome.approval_id, project: outcome.project_slug, environment: outcome.target_environment, commit: outcome.commit_sha, approvedAt: outcome.approved_at },
        message: "Approval recorded for this exact project, production environment and commit.",
      });
    case "incorrect": return NextResponse.json({ error: "Incorrect code." }, { status: 400 });
    case "expired": return NextResponse.json({ error: "The code has expired. Request a new one." }, { status: 410 });
    case "locked": return NextResponse.json({ error: "Too many attempts. Request a new code." }, { status: 429 });
    case "inactive": return NextResponse.json({ error: "This approval request is no longer active." }, { status: 409 });
    default: return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
  }
}
