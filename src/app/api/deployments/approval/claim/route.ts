import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function authorised(request: NextRequest) {
  const configured = process.env.RELEASE_EXECUTOR_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!configured || !supplied) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) {
    return NextResponse.json({ error: "Unauthorised release executor." }, { status: 401 });
  }

  let body: { requestId?: string; project?: string; commit?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const requestId = String(body.requestId ?? "");
  const project = String(body.project ?? "");
  const commit = String(body.commit ?? "").toLowerCase();
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || project !== "ekhaya-hub" || !/^[0-9a-f]{40}$/.test(commit)) {
    return NextResponse.json({ error: "A valid request ID, fixed project and full commit SHA are required." }, { status: 400 });
  }

  const db = createAdminClient() as any;
  const { data, error } = await db.rpc("claim_deployment_approval", {
    p_request_id: requestId,
    p_project_slug: project,
    p_commit_sha: commit,
  });

  if (error) {
    return NextResponse.json({ error: "Approval claim service unavailable." }, { status: 503 });
  }
  const outcome = Array.isArray(data) ? data[0] : data;
  if (outcome?.result !== "claimed") {
    return NextResponse.json({ error: "No valid, unused approval exists for this exact project and commit.", reason: outcome?.result ?? "unknown" }, { status: 409 });
  }

  return NextResponse.json({
    claimed: true,
    approvalId: outcome.approval_id,
    project: outcome.project_slug,
    environment: outcome.target_environment,
    commit: outcome.commit_sha,
  });
}
