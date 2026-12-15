import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next") ?? "/dashboard";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (next === "/dashboard" && user?.app_metadata?.account_type === "demo_merchant" && user.email_confirmed_at) {
        const { error: claimError } = await supabase.rpc("claim_demo_store_after_email_verification");
        if (claimError) return NextResponse.redirect(new URL("/dashboard/claim-store?error=claim_failed", url.origin));
        return NextResponse.redirect(new URL("/dashboard?claimed=1", url.origin));
      }
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?message=confirmation_failed", url.origin));
}
