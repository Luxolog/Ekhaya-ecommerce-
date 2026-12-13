import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { username?: unknown; password?: unknown };
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username) || password.length < 1 || password.length > 128) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 400 });
    }
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const clientIp = forwarded || request.headers.get("x-real-ip") || "unknown";
    const rateSecret = process.env.SUPABASE_SECRET_KEY;
    if (!rateSecret) throw new Error("Supabase server secret is not configured.");
    const admin = createAdminClient();
    const ipRateKey = createHmac("sha256", rateSecret).update(`ip:${clientIp.toLowerCase()}`).digest("hex");
    const usernameRateKey = createHmac("sha256", rateSecret).update(`username:${username}`).digest("hex");
    const [{ data: ipAllowed, error: ipRateError }, { data: usernameAllowed, error: usernameRateError }] = await Promise.all([
      admin.rpc("consume_demo_login_attempt", { p_identity_hash: ipRateKey }),
      admin.rpc("consume_demo_login_attempt", { p_identity_hash: usernameRateKey }),
    ]);
    if (ipRateError || usernameRateError || ipAllowed !== true || usernameAllowed !== true) {
      return NextResponse.json({ error: "Too many sign-in attempts. Please wait ten minutes before trying again." },
        { status: 429, headers: { "Retry-After": "600", "Cache-Control": "no-store" } });
    }
    const { data: profile, error: lookupError } = await admin.from("profiles")
      .select("id").ilike("username", username).maybeSingle();
    if (lookupError || !profile?.id) return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    const { data: authUser, error: authUserError } = await admin.auth.admin.getUserById(profile.id);
    const authEmail = authUser?.user?.email;
    if (authUserError || !authEmail || !authUser.user?.email_confirmed_at) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
    if (error || !data.user || data.user.id !== profile.id) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "Unable to sign in. Please try again." }, { status: 400 });
  }
}
