import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function appOrigin() {
  const previewOrigin = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "";
  const value = previewOrigin || process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("HTTPS is required.");
  }
  return url.origin;
}

async function paystackRequest(path: string, method: "GET" | "POST", body?: Record<string, unknown>) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("Paystack server credentials are not configured.");
  const response = await fetch(`https://api.paystack.co${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.status) {
    const message = typeof result?.message === "string" ? result.message : "Paystack request failed.";
    throw new Error(message);
  }
  return result.data;
}

function paystackEnvironment() {
  const secret = process.env.PAYSTACK_SECRET_KEY || "";
  if (secret.startsWith("sk_test_")) return "test" as const;
  if (secret.startsWith("sk_live_")) return "live" as const;
  throw new Error("PAYSTACK_SECRET_KEY must be a Paystack test or live secret key.");
}

async function getOrCreatePlanCode(
  admin: ReturnType<typeof createAdminClient>,
  plan: { code: string; name: string; monthly_price_zar: number; paystack_test_plan_code?: string | null; paystack_live_plan_code?: string | null },
  environment: "test" | "live",
) {
  const column = environment === "live" ? "paystack_live_plan_code" : "paystack_test_plan_code";
  const existing = environment === "live" ? plan.paystack_live_plan_code : plan.paystack_test_plan_code;
  if (existing) return existing;
  const amount = Math.round(Number(plan.monthly_price_zar) * 100);
  if (!Number.isSafeInteger(amount) || amount < 500) throw new Error("This plan has an invalid Paystack billing amount.");
  const created = await paystackRequest("/plan", "POST", {
    name: `Ekhaya Hub ${plan.name} Monthly`,
    amount,
    currency: "ZAR",
    interval: "monthly",
    send_invoices: false,
    send_sms: false,
  });
  if (typeof created?.plan_code !== "string" || !created.plan_code) {
    throw new Error("Paystack did not return a recurring plan code.");
  }
  const { data: saved, error } = await admin.from("plans")
    .update({ [column]: created.plan_code })
    .eq("code", plan.code)
    .is(column, null)
    .select("paystack_test_plan_code,paystack_live_plan_code")
    .maybeSingle();
  if (error) throw new Error("Could not save the Paystack plan reference.");
  const savedCode = environment === "live" ? saved?.paystack_live_plan_code : saved?.paystack_test_plan_code;
  if (savedCode) return savedCode;
  const { data: latest } = await admin.from("plans")
    .select("paystack_test_plan_code,paystack_live_plan_code")
    .eq("code", plan.code).maybeSingle();
  const latestCode = environment === "live" ? latest?.paystack_live_plan_code : latest?.paystack_test_plan_code;
  if (latestCode) return latestCode;
  throw new Error("Could not resolve the saved Paystack plan reference.");
}

export async function POST(request: Request) {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    if (!user.email || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email address before starting a subscription." }, { status: 403 });

    const body = await request.json().catch(() => null) as { planCode?: unknown } | null;
    const planCode = typeof body?.planCode === "string" ? body.planCode : "";
    if (!/^[a-z0-9_-]{2,40}$/.test(planCode)) {
      return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });
    }

    const admin = createAdminClient();
    const environment = paystackEnvironment();
    const [{ data: plan, error: planError }, { data: existing, error: existingError }] = await Promise.all([
      admin.from("plans")
        .select("code,name,monthly_price_zar,is_active,paystack_test_plan_code,paystack_live_plan_code")
        .eq("code", planCode).eq("is_active", true).maybeSingle(),
      admin.from("store_subscriptions")
        .select("id,status,plan_code,billing_provider")
        .eq("user_id", user.id).neq("plan_code", "free")
        .in("status", ["pending","active","trialing"])
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (planError || !plan) return NextResponse.json({ error: "That plan is not available." }, { status: 404 });
    if (existingError) return NextResponse.json({ error: "Could not inspect your current subscription." }, { status: 500 });
    if (existing?.status === "active" || existing?.status === "trialing") {
      return NextResponse.json({ error: "You already have an active subscription. Manage your current plan first." }, { status: 409 });
    }
    if (existing?.status === "pending" &&
        (existing.plan_code !== plan.code || existing.billing_provider !== "paystack")) {
      return NextResponse.json({ error: "You already have a pending checkout for another plan or payment method. Complete it or contact support before starting another." }, { status: 409 });
    }

    const amount = Number(plan.monthly_price_zar);
    if (!Number.isFinite(amount) || amount < 5) {
      return NextResponse.json({ error: "This plan cannot be paid through Paystack." }, { status: 400 });
    }
    const planCodeOnPaystack = await getOrCreatePlanCode(admin, plan as {
      code: string; name: string; monthly_price_zar: number;
      paystack_test_plan_code?: string | null; paystack_live_plan_code?: string | null;
    }, environment);

    let subscriptionId = existing?.id as string | undefined;
    if (!subscriptionId) {
      const { data: created, error } = await admin.from("store_subscriptions").insert({
        user_id: user.id,
        plan_code: plan.code,
        status: "pending",
        billing_provider: "paystack",
        current_period_start: null,
        current_period_end: null,
      }).select("id").single();
      if (error?.code === "23505") {
        return NextResponse.json({ error: "A subscription checkout is already in progress. Refresh your billing page and try again." }, { status: 409 });
      }
      if (error || !created) throw new Error("Could not create your subscription checkout.");
      subscriptionId = created.id;
    }
    if (!subscriptionId) throw new Error("Could not resolve the subscription checkout.");

    const { data: pendingPayment, error: pendingError } = await admin.from("platform_subscription_payments")
      .select("id,merchant_payment_id,amount,currency,status,provider_payload")
      .eq("subscription_id", subscriptionId).eq("user_id", user.id)
      .eq("provider", "paystack").eq("status", "pending").maybeSingle();
    if (pendingError) throw new Error("Could not inspect the pending Paystack payment.");

    let payment = pendingPayment;
    if (payment && (Math.abs(Number(payment.amount) - amount) > 0.009 || payment.currency !== "ZAR")) {
      return NextResponse.json({ error: "The pending checkout does not match the selected plan. Contact support before retrying." }, { status: 409 });
    }
    const previousCheckoutUrl = payment?.provider_payload &&
      typeof payment.provider_payload === "object" &&
      typeof payment.provider_payload.checkout_url === "string"
      ? payment.provider_payload.checkout_url as string
      : null;
    if (previousCheckoutUrl) return NextResponse.json({ url: previousCheckoutUrl });
    if (!payment) {
      const { data: created, error } = await admin.from("platform_subscription_payments").insert({
        subscription_id: subscriptionId,
        user_id: user.id,
        provider: "paystack",
        merchant_payment_id: randomUUID(),
        amount,
        currency: "ZAR",
        status: "pending",
      }).select("id,merchant_payment_id,amount,currency,status,provider_payload").single();
      if (error || !created) throw new Error("Could not create your Paystack payment reference.");
      payment = created;
    }
    if (!payment) throw new Error("Could not resolve the Paystack payment reference.");

    const origin = appOrigin();
    const initialized = await paystackRequest("/transaction/initialize", "POST", {
      email: user.email,
      amount: Math.round(amount * 100),
      currency: "ZAR",
      plan: planCodeOnPaystack,
      reference: payment.merchant_payment_id,
      callback_url: `${origin}/api/billing/paystack/callback`,
      channels: ["card"],
      metadata: {
        payment_id: payment.id,
        subscription_id: subscriptionId,
        user_id: user.id,
        plan_code: plan.code,
        platform: "ekhaya_hub",
      },
    });
    if (typeof initialized?.authorization_url !== "string") {
      throw new Error("Paystack did not return a checkout URL.");
    }
    const { error: saveCheckoutError } = await admin.from("platform_subscription_payments")
      .update({
        provider_payload: {
          checkout_url: initialized.authorization_url,
          access_code: typeof initialized.access_code === "string" ? initialized.access_code : null,
          initialized_at: new Date().toISOString(),
        },
      })
      .eq("id", payment.id).eq("status", "pending");
    if (saveCheckoutError) throw new Error("Could not save the Paystack checkout reference.");
    return NextResponse.json({ url: initialized.authorization_url });
  } catch (error) {
    console.error("Platform Paystack checkout failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start Paystack checkout." },
      { status: 500 },
    );
  }
}
