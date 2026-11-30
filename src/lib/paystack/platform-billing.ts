import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const PAYSTACK_API = "https://api.paystack.co";

export function getPaystackSecret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("Paystack is not configured yet. Add PAYSTACK_SECRET_KEY to the server environment.");
  return key;
}

export async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getPaystackSecret()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || payload.status !== true) {
    throw new Error(payload.message || "Paystack request failed.");
  }
  return payload.data as T;
}

export function verifyPaystackWebhook(rawBody: string, headers: Headers) {
  const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  const signatureHeader = headers.get("paystack-signature");
  if (signingSecret && signatureHeader) {
    const parts = signatureHeader.split(",");
    const timestamp = parts.find((part) => part.trim().startsWith("t="))?.trim().slice(2);
    const signatures = parts.filter((part) => part.trim().startsWith("v1=")).map((part) => part.trim().slice(3).split(":").pop() || "");
    const timestampNumber = Number(timestamp);
    if (!timestamp || !Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;
    const expected = createHmac("sha512", signingSecret).update(`${timestamp}.${rawBody}`).digest("hex");
    return signatures.some((signature) => {
      if (!/^[a-f0-9]{128}$/i.test(signature)) return false;
      const a = Buffer.from(expected, "hex");
      const b = Buffer.from(signature, "hex");
      return a.length === b.length && timingSafeEqual(a, b);
    });
  }

  // Legacy Paystack webhook signature, supported during signing-secret rollout.
  const legacySignature = headers.get("x-paystack-signature");
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!legacySignature || !secretKey || !/^[a-f0-9]{128}$/i.test(legacySignature)) return false;
  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(legacySignature, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function activatePlatformSubscription(reference: string) {
  const admin = createAdminClient();
  const { data: transaction, error } = await admin
    .from("platform_billing_transactions")
    .select("id,user_id,plan_code,amount,currency,status")
    .eq("reference", reference)
    .maybeSingle();
  if (error || !transaction) throw new Error("Billing transaction was not found.");
  if (transaction.status === "success") return transaction;

  const verified = await paystackRequest<{
    status: string; reference: string; amount: number; currency: string;
    paid_at?: string; id?: number; metadata?: { billing_transaction_id?: string; user_id?: string; plan_code?: string };
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);

  const expectedAmount = Math.round(Number(transaction.amount) * 100);
  if (
    verified.status !== "success" ||
    verified.reference !== reference ||
    verified.amount !== expectedAmount ||
    verified.currency !== transaction.currency ||
    verified.metadata?.billing_transaction_id !== transaction.id ||
    verified.metadata?.user_id !== transaction.user_id ||
    verified.metadata?.plan_code !== transaction.plan_code
  ) {
    throw new Error("Paystack verification did not match the expected billing transaction.");
  }

  const now = new Date(verified.paid_at || Date.now());
  const periodEnd = new Date(now);
  periodEnd.setDate(periodEnd.getDate() + 30);

  const { error: updateError } = await admin
    .from("platform_billing_transactions")
    .update({
      status: "success",
      paid_at: now.toISOString(),
      period_start: now.toISOString(),
      period_end: periodEnd.toISOString(),
      provider_transaction_id: String(verified.id || ""),
      provider_payload: verified as never,
    })
    .eq("id", transaction.id)
    .neq("status", "success");
  if (updateError) throw updateError;

  const { data: existing } = await admin
    .from("store_subscriptions")
    .select("id")
    .eq("user_id", transaction.user_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const subscription = {
    plan_code: transaction.plan_code,
    status: "active",
    billing_provider: "paystack",
    provider_customer_reference: null,
    provider_subscription_reference: reference,
    current_period_start: now.toISOString(),
    current_period_end: periodEnd.toISOString(),
    cancel_at_period_end: false,
    updated_at: new Date().toISOString(),
  };
  const { error: subscriptionError } = existing
    ? await admin.from("store_subscriptions").update(subscription).eq("id", existing.id)
    : await admin.from("store_subscriptions").insert({ ...subscription, user_id: transaction.user_id });
  if (subscriptionError) throw subscriptionError;
  return transaction;
}
