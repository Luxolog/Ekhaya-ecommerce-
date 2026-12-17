import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next") ?? "/dashboard";
  const tokenHash = url.searchParams.get("token_hash");
  const recoveryType = url.searchParams.get("type");
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";

  if (tokenHash && recoveryType === "recovery") {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    if (!error) return NextResponse.redirect(new URL("/reset-password", url.origin));
    return NextResponse.redirect(new URL("/forgot-password?error=invalid_or_expired_link", url.origin));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.app_metadata?.account_type === "demo_merchant" && user.email_confirmed_at) {
        const { error: claimError } = await supabase.rpc("claim_demo_store_after_email_verification");
        if (claimError) return NextResponse.redirect(new URL("/dashboard/claim-store?error=claim_failed", url.origin));
        return NextResponse.redirect(new URL("/dashboard?claimed=1", url.origin));
      }
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?message=confirmation_failed", url.origin));
}
