import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email_confirmed_at) {
    return NextResponse.redirect(new URL("/login?message=verify-email", process.env.NEXT_PUBLIC_APP_URL));
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token || !session.refresh_token) {
    return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_APP_URL));
  }
  const target = process.env.ELEVATE_APP_URL;
  if (!target) return NextResponse.json({ error: "Elevate bridge is not configured" }, { status: 503 });
  const bridgeKey = process.env.ELEVATE_BRIDGE_ENCRYPTION_KEY;\n  if (!bridgeKey || !/^[a-f0-9]{64}$/i.test(bridgeKey)) return NextResponse.json({ error: "Bridge encryption is not configured" }, { status: 503 });\n  const code = randomBytes(32).toString("base64url");\n  const iv = randomBytes(12);\n  const cipher = createCipheriv("aes-256-gcm", Buffer.from(bridgeKey, "hex"), iv);\n  const encrypted = Buffer.concat([cipher.update(JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token }), "utf8"), cipher.final()]);\n  const sealed = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
  const codeHash = createHash("sha256").update(code).digest("hex");
  const admin = createAdminClient();
  const { error } = await admin.from("elevate_session_bridge").insert({
    code_hash: codeHash, user_id: user.id,
    access_token: sealed, refresh_token: "encrypted-v1",
    expires_at: new Date(Date.now() + 60_000).toISOString()
  });
  if (error) return NextResponse.json({ error: "Unable to create secure handoff" }, { status: 500 });
  return NextResponse.redirect(new URL("/auth/bridge?code=" + encodeURIComponent(code), target));
}
