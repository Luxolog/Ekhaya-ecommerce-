import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { paystackRequest } from "@/lib/paystack/platform-billing";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const planCode = typeof body.planCode === "string" ? body.planCode : "";
    const { data: plan } = await supabase.from("plans")
      .select("code,name,monthly_price_zar,is_active")
      .eq("code", planCode).eq("is_active", true).maybeSingle();
    if (!plan || Number(plan.monthly_price_zar) <= 0) {
      return NextResponse.json({ error: "Please select a valid subscription plan." }, { status: 400 });
    }

    const admin = createAdminClient();
    const reference = `ehub-${randomUUID()}`;
    const amount = Number(plan.monthly_price_zar);
    const { data: billing, error: insertError } = await admin
      .from("platform_billing_transactions")
      .insert({ user_id: user.id, plan_code: plan.code, amount, currency: "ZAR", reference })
      .select("id").single();
    if (insertError || !billing) throw insertError || new Error("Could not create billing record.");

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za";
    const initialized = await paystackRequest<{
      authorization_url: string; access_code: string; reference: string;
    }>("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(amount * 100),
        currency: "ZAR",
        reference,
        callback_url: `${appUrl}/api/billing/paystack/callback`,
        metadata: {
          billing_transaction_id: billing.id,
          user_id: user.id,
          plan_code: plan.code,
          plan_name: plan.name,
          purpose: "ekhaya_hub_platform_subscription",
        },
      }),
    });

    await admin.from("platform_billing_transactions")
      .update({ authorization_url: initialized.authorization_url, access_code: initialized.access_code })
      .eq("id", billing.id);
    return NextResponse.json({ authorizationUrl: initialized.authorization_url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start Paystack checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
