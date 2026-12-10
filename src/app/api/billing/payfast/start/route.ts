import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function readBoundedJson(request: Request, maxBytes = 2048): Promise<unknown | null> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

function encode(value: string) {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}

function sign(fields: Record<string, string>, passphrase: string) {
  const body = Object.entries(fields).filter(([, value]) => value !== "").map(([key, value]) => `${key}=${encode(value)}`).join("&");
  return createHash("md5").update(passphrase ? `${body}&passphrase=${encode(passphrase)}` : body).digest("hex");
}

function appOrigin() {
  // Preview callbacks must return to the same preview deployment. Production
  // callbacks must use the canonical public Hub hostname, not VERCEL_URL.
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
async function getOrCreatePendingPayment(
  admin: ReturnType<typeof createAdminClient>,
  subscriptionId: string,
  userId: string,
  amount: number,
) {
  const columns = "id,merchant_payment_id,amount,currency";
  const { data: pending, error: pendingError } = await admin.from("platform_subscription_payments")
    .select(columns).eq("subscription_id", subscriptionId).eq("user_id", userId)
    .eq("provider", "payfast").eq("status", "pending").maybeSingle();
  if (pendingError) throw new Error("Could not recover the pending subscription payment.");
  if (pending) {
    if (Math.abs(Number(pending.amount) - amount) > 0.009 || pending.currency !== "ZAR") return null;
    return pending;
  }

  // A failed or succeeded payment must not be silently reused as a new attempt.
  const { data: previousPayment, error: previousError } = await admin.from("platform_subscription_payments")
    .select("id,status").eq("subscription_id", subscriptionId).eq("user_id", userId)
    .eq("provider", "payfast").limit(1).maybeSingle();
  if (previousError) throw new Error("Could not inspect the previous subscription payment.");
  if (previousPayment) return null;

  const { data: created, error: createError } = await admin.from("platform_subscription_payments").insert({
    subscription_id: subscriptionId,
    user_id: userId,
    merchant_payment_id: randomUUID(),
    amount,
    currency: "ZAR",
    status: "pending",
  }).select(columns).single();

  if (createError?.code === "23505") {
    // A concurrent request may have created the pending payment after our read.
    const { data: recovered, error: recoveryError } = await admin.from("platform_subscription_payments")
      .select(columns).eq("subscription_id", subscriptionId).eq("user_id", userId)
      .eq("provider", "payfast").eq("status", "pending").maybeSingle();
    if (recoveryError || !recovered || Math.abs(Number(recovered.amount) - amount) > 0.009 || recovered.currency !== "ZAR") {
      return null;
    }
    return recovered;
  }
  if (createError || !created) throw new Error("Could not create your payment reference.");
  return created;
}

export async function POST(request: Request) {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });

    const body = await readBoundedJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
    }
    const planCode = typeof (body as Record<string, unknown>).planCode === "string"
      ? String((body as Record<string, unknown>).planCode) : "";
    if (!/^[a-z0-9_-]{2,40}$/.test(planCode)) {
      return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });
    }

    const merchantId = process.env.PAYFAST_MERCHANT_ID;
    const merchantKey = process.env.PAYFAST_MERCHANT_KEY;
    const passphrase = process.env.PAYFAST_PASSPHRASE || "";
    const environment = process.env.PAYFAST_ENVIRONMENT === "live" ? "live" : "sandbox";
    if (!merchantId || !merchantKey) {
      return NextResponse.json({ error: "Platform PayFast credentials are not configured yet." }, { status: 503 });
    }

    const origin = appOrigin();
    const admin = createAdminClient();
    const [{ data: plan, error: planError }, { data: existing, error: existingError }] = await Promise.all([
      admin.from("plans").select("code,name,monthly_price_zar,is_active")
        .eq("code", planCode).eq("is_active", true).maybeSingle(),
      admin.from("store_subscriptions").select("id,status,plan_code,billing_provider")
        .eq("user_id", user.id).neq("plan_code", "free").in("status", ["pending", "active", "trialing"])
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (planError || !plan) {
      return NextResponse.json({ error: "That plan is not available." }, { status: 404 });
    }
    if (existingError) {
      return NextResponse.json({ error: "Could not inspect your current subscription." }, { status: 500 });
    }
    if (existing?.status === "active" || existing?.status === "trialing") {
      return NextResponse.json({ error: "You already have an active subscription. Manage your current plan first." }, { status: 409 });
    }
    if (existing?.status === "pending" &&
        (existing.plan_code !== plan.code || existing.billing_provider !== "payfast")) {
      return NextResponse.json({ error: "You already have a pending checkout for another plan or payment method. Complete it or contact support before changing plans." }, { status: 409 });
    }

    const amount = Number(plan.monthly_price_zar);
    if (!Number.isFinite(amount) || amount < 5) {
      return NextResponse.json({ error: "This plan cannot be paid through PayFast." }, { status: 400 });
    }

    let subscriptionId = existing?.id as string | undefined;
    if (!subscriptionId) {
      const { data: createdSubscription, error: subscriptionError } = await admin.from("store_subscriptions").insert({
        user_id: user.id,
        plan_code: plan.code,
        status: "pending",
        billing_provider: "payfast",
        current_period_start: null,
        current_period_end: null,
      }).select("id").single();

      if (subscriptionError?.code === "23505") {
        // Another request won the one-open-subscription race. Reuse only a
        // matching pending PayFast checkout; never create a second subscription.
        const { data: racedSubscription, error: raceError } = await admin.from("store_subscriptions")
          .select("id,status,plan_code,billing_provider").eq("user_id", user.id)
          .in("status", ["pending", "active", "trialing"])
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (raceError || !racedSubscription || racedSubscription.status !== "pending" ||
            racedSubscription.plan_code !== plan.code || racedSubscription.billing_provider !== "payfast") {
          return NextResponse.json({ error: "A subscription checkout is already in progress. Refresh your billing page and try again." }, { status: 409 });
        }
        subscriptionId = racedSubscription.id;
      } else if (subscriptionError || !createdSubscription) {
        throw new Error("Could not create your subscription checkout.");
      } else {
        subscriptionId = createdSubscription.id;
      }
    }

    if (!subscriptionId) throw new Error("Could not resolve the subscription checkout.");
    const payment = await getOrCreatePendingPayment(admin, subscriptionId, user.id, amount);
    if (!payment) {
      return NextResponse.json({ error: "The existing checkout does not match the selected plan. Please contact support before retrying." }, { status: 409 });
    }

    const fields: Record<string, string> = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      return_url: `${origin}/dashboard/billing?payment=return&ref=${payment.id}`,
      cancel_url: `${origin}/dashboard/billing?payment=cancelled&ref=${payment.id}`,
      notify_url: `${origin}/api/billing/payfast/itn`,
      email_address: user.email || "",
      m_payment_id: payment.merchant_payment_id,
      amount: amount.toFixed(2),
      item_name: `Ekhaya Hub ${plan.name} monthly subscription`,
      custom_str1: payment.id,
      custom_str2: user.id,
    };
    const action = environment === "sandbox" ? "https://sandbox.payfast.co.za/eng/process" : "https://www.payfast.co.za/eng/process";
    return NextResponse.json({ action, fields: { ...fields, signature: sign(fields, passphrase) } });
  } catch (error) {
    console.error("Platform PayFast checkout failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to start checkout." }, { status: 500 });
  }
}
