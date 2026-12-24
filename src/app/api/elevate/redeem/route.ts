import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const expected = process.env.ELEVATE_BRIDGE_SHARED_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "") ?? "";
  if (!expected || supplied.length !== expected.length || !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code : "";
  if (code.length < 32 || code.length > 128) return NextResponse.json({ error: "Invalid code" }, { status: 400 });
  const codeHash = createHash("sha256").update(code).digest("hex");
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_elevate_session_bridge", { p_code_hash: codeHash });
  if (error || !data?.length) return NextResponse.json({ error: "Expired or already-used code" }, { status: 401 });
  return NextResponse.json({ user_id: data[0].user_id, access_token: data[0].access_token, refresh_token: data[0].refresh_token }, { headers: { "Cache-Control": "no-store" } });
}
