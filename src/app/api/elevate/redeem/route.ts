import { createDecipheriv, createHash, timingSafeEqual } from "node:crypto";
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
  const key = process.env.ELEVATE_BRIDGE_ENCRYPTION_KEY;\n  if (!key || !/^[a-f0-9]{64}$/i.test(key)) return NextResponse.json({ error: "Bridge encryption is not configured" }, { status: 503 });\n  try {\n    const sealed = Buffer.from(data[0].access_token, "base64url");\n    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), sealed.subarray(0, 12));\n    decipher.setAuthTag(sealed.subarray(12, 28));\n    const tokens = JSON.parse(Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString("utf8"));\n    return NextResponse.json({ user_id: data[0].user_id, ...tokens }, { headers: { "Cache-Control": "no-store" } });\n  } catch { return NextResponse.json({ error: "Invalid encrypted bridge payload" }, { status: 500 }); }
}
