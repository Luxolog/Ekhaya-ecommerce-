import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function signatureMatches(rawBody: string, supplied: string, secret: string) {
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

async function verifyTransaction(reference: string, secret: string) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" }, cache: "no-store" },
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status !== true || result?.data?.status !== "success" ||
      result?.data?.reference !== reference || result?.data?.currency !== "ZAR") {
    throw new Error("Paystack transaction verification failed.");
  }
  return result.data;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const rawBody = await request.text();
  const supplied = request.headers.get("x-paystack-signature") || "";
  if (!secret || !supplied || !signatureMatches(rawBody, supplied, secret)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const parsed = (() => {
    try { return JSON.parse(rawBody) as Record<string, unknown>; }
    catch { return null; }
  })();
  if (!parsed || typeof parsed.event !== "string") {
    return new NextResponse("Invalid event", { status: 400 });
  }

  const eventName = parsed.event;
  const data = asRecord(parsed.data);
  const reference = stringValue(data.reference);
  const subscription = asRecord(data.subscription);
  const customer = asRecord(data.customer);
  const subscriptionCode = stringValue(subscription.subscription_code) || stringValue(data.subscription_code);
  const customerCode = stringValue(customer.customer_code);
  const eventHash = createHash("sha256").update(rawBody).digest("hex");
  const admin = createAdminClient();

  const { error: eventInsertError } = await admin.from("platform_subscription_webhook_events").insert({
    provider: "paystack",
    event_hash: eventHash,
    event_name: eventName,
    provider_reference: reference || subscriptionCode,
    payload: {
      event: eventName,
      reference,
      transaction_id: data.id === undefined ? null : String(data.id),
      subscription_code: subscriptionCode,
      customer_code: customerCode,
    },
    processing_status: "received",
  });
  if (eventInsertError?.code === "23505") {
    const { data: priorEvent, error: priorError } = await admin.from("platform_subscription_webhook_events")
      .select("id,processing_status")
      .eq("provider", "paystack").eq("event_hash", eventHash).maybeSingle();
    if (priorError || !priorEvent) return new NextResponse("Could not inspect duplicate event", { status: 500 });
    if (priorEvent.processing_status !== "failed") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    const { error: retryError } = await admin.from("platform_subscription_webhook_events")
      .update({ processing_status: "received", processing_error: null, processed_at: null })
      .eq("id", priorEvent.id).eq("processing_status", "failed");
    if (retryError) return new NextResponse("Could not retry failed event", { status: 500 });
  } else if (eventInsertError) {
    console.error("Could not record Paystack webhook event", eventInsertError);
    return new NextResponse("Could not record event", { status: 500 });
  }

  try {
    if (eventName === "charge.success") {
      if (!reference) throw new Error("Paystack charge event is missing its reference.");
      const verified = await verifyTransaction(reference, secret);
      const amount = Number(verified.amount) / 100;
      if (!Number.isFinite(amount) || amount < 5) throw new Error("Paystack charge amount is invalid.");
      const transactionId = verified.id === undefined ? reference : String(verified.id);
      const verifiedSubscription = asRecord(verified.subscription);
      const verifiedCustomer = asRecord(verified.customer);
      const verifiedSubscriptionCode = stringValue(verifiedSubscription.subscription_code) || subscriptionCode;
      const verifiedCustomerCode = stringValue(verifiedCustomer.customer_code) || customerCode;
      const periodEnd = stringValue(verifiedSubscription.next_payment_date) || stringValue(subscription.next_payment_date);

      const { data: initialPayment, error: initialError } = await admin
        .from("platform_subscription_payments")
        .select("id,amount,currency,status")
        .eq("provider", "paystack")
        .eq("merchant_payment_id", reference)
        .maybeSingle();
      if (initialError) throw new Error("Could not locate the Paystack checkout payment.");

      let paymentId = initialPayment?.id as string | undefined;
      if (!paymentId) {
        if (!verifiedSubscriptionCode) throw new Error("Recurring Paystack charge has no subscription reference.");
        const { data: activeSubscription, error: subError } = await admin
          .from("store_subscriptions")
          .select("id,user_id")
          .eq("billing_provider", "paystack")
          .eq("provider_subscription_reference", verifiedSubscriptionCode)
          .in("status", ["active","past_due"])
          .maybeSingle();
        if (subError || !activeSubscription) throw new Error("Could not match recurring Paystack charge to an active subscription.");

        const { data: duplicatePayment } = await admin
          .from("platform_subscription_payments")
          .select("id,status")
          .eq("provider", "paystack")
          .eq("provider_transaction_id", transactionId)
          .maybeSingle();
        if (duplicatePayment?.status === "succeeded") {
          await admin.from("platform_subscription_webhook_events")
            .update({ processing_status: "processed", processed_at: new Date().toISOString() })
            .eq("provider", "paystack").eq("event_hash", eventHash);
          return NextResponse.json({ received: true, duplicate: true });
        }

        const { data: createdPayment, error: createError } = await admin
          .from("platform_subscription_payments")
          .insert({
            subscription_id: activeSubscription.id,
            user_id: activeSubscription.user_id,
            provider: "paystack",
            amount,
            currency: "ZAR",
            status: "pending",
          })
          .select("id")
          .single();
        if (createError || !createdPayment) throw new Error("Could not record recurring Paystack payment.");
        paymentId = createdPayment.id;
      } else if (
        initialPayment &&
        initialPayment.status === "succeeded" &&
        initialPayment.amount !== undefined &&
        Math.abs(Number(initialPayment.amount) - amount) > 0.01
      ) {
        throw new Error("Verified Paystack amount does not match the original checkout.");
      }

      const { data: confirmed, error: confirmError } = await admin.rpc(
        "confirm_platform_subscription_paystack",
        {
          p_payment_id: paymentId,
          p_provider_transaction_id: transactionId,
          p_amount: amount,
          p_payload: {
            event: eventName,
            reference,
            transaction_id: transactionId,
            subscription_code: verifiedSubscriptionCode,
            customer_code: verifiedCustomerCode,
          },
          p_subscription_reference: verifiedSubscriptionCode,
          p_customer_reference: verifiedCustomerCode,
          p_period_end: periodEnd,
        },
      );
      if (confirmError || confirmed !== true) throw new Error("Paystack charge could not be confirmed.");
    } else if (eventName === "subscription.create") {
      const email = stringValue(customer.email);
      if (!email || !subscriptionCode) throw new Error("Paystack subscription event is missing customer details.");
      const { data: userId, error: userError } = await admin.rpc("find_platform_user_id_by_email", { p_email: email });
      if (userError || !userId) throw new Error("Could not match Paystack customer to an Ekhaya Hub account.");
      const { data: matchingSubscription, error: matchError } = await admin
        .from("store_subscriptions")
        .select("id")
        .eq("user_id", userId)
        .eq("billing_provider", "paystack")
        .in("status", ["pending","active","past_due"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (matchError || !matchingSubscription) throw new Error("Could not match Paystack subscription to a pending Hub subscription.");
      const { error: saveReferenceError } = await admin.from("store_subscriptions")
        .update({
          provider_subscription_reference: subscriptionCode,
          provider_customer_reference: customerCode,
          updated_at: new Date().toISOString(),
        })
        .eq("id", matchingSubscription.id);
      if (saveReferenceError) throw new Error("Could not save Paystack subscription references.");
    } else if (eventName === "invoice.payment_failed") {
      if (!subscriptionCode) throw new Error("Paystack failed invoice has no subscription reference.");
      const { error } = await admin.from("store_subscriptions")
        .update({ status: "past_due", updated_at: new Date().toISOString() })
        .eq("billing_provider", "paystack")
        .eq("provider_subscription_reference", subscriptionCode)
        .in("status", ["active","pending"]);
      if (error) throw new Error("Could not mark the Paystack subscription as past due.");
    } else if (eventName === "invoice.update") {
      if (stringValue(data.status) === "failed" && subscriptionCode) {
        const { error } = await admin.from("store_subscriptions")
          .update({ status: "past_due", updated_at: new Date().toISOString() })
          .eq("billing_provider", "paystack")
          .eq("provider_subscription_reference", subscriptionCode)
          .in("status", ["active","pending"]);
        if (error) throw new Error("Could not update failed Paystack invoice.");
      }
    } else if (eventName === "subscription.not_renew") {
      if (!subscriptionCode) throw new Error("Paystack non-renewing event has no subscription reference.");
      const { error } = await admin.from("store_subscriptions")
        .update({ cancel_at_period_end: true, updated_at: new Date().toISOString() })
        .eq("billing_provider", "paystack")
        .eq("provider_subscription_reference", subscriptionCode);
      if (error) throw new Error("Could not update Paystack cancellation status.");
    } else if (eventName === "subscription.disable") {
      if (!subscriptionCode) throw new Error("Paystack disabled event has no subscription reference.");
      const { error } = await admin.from("store_subscriptions")
        .update({ status: "cancelled", cancel_at_period_end: false, updated_at: new Date().toISOString() })
        .eq("billing_provider", "paystack")
        .eq("provider_subscription_reference", subscriptionCode);
      if (error) throw new Error("Could not record Paystack subscription cancellation.");
    }

    await admin.from("platform_subscription_webhook_events")
      .update({ processing_status: "processed", processed_at: new Date().toISOString(), processing_error: null })
      .eq("provider", "paystack").eq("event_hash", eventHash);
    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Paystack event processing failed.";
    await admin.from("platform_subscription_webhook_events")
      .update({ processing_status: "failed", processing_error: message.slice(0, 500) })
      .eq("provider", "paystack").eq("event_hash", eventHash);
    console.error("Paystack webhook processing failed", error);
    return new NextResponse("Webhook processing failed", { status: 500 });
  }
}
