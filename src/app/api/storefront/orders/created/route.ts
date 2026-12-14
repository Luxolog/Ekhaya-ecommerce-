import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendStoreCustomerEmail } from "@/lib/store-email";

export const runtime = "nodejs";

type EmailEvent = "placed_customer" | "placed_merchant";

async function notifyOnce(args: {
  admin: ReturnType<typeof createAdminClient>;
  orderId: string;
  eventKey: EmailEvent;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}) {
  const { admin, orderId, eventKey, to, replyTo, subject, text } = args;
  const { data: claimed, error: claimError } = await (admin as any).rpc("claim_store_order_email_event", {
    p_order_id: orderId,
    p_event_key: eventKey,
  });
  if (claimError) {
    console.error("Could not claim order email event", claimError);
    return false;
  }

  if (claimed !== true) {
    const { data: existing } = await (admin as any).from("store_order_email_events")
      .select("status")
      .eq("order_id", orderId)
      .eq("event_key", eventKey)
      .maybeSingle();
    return existing?.status === "sent";
  }

  let sent = false;
  try {
    sent = await sendStoreCustomerEmail({ to, replyTo, subject, text });
  } catch (mailError) {
    console.error("Order notification email failed", mailError);
  }

  const { error: updateError } = await admin.from("store_order_email_events").update({
    status: sent ? "sent" : "failed",
    last_error: sent ? null : "Email delivery failed or SMTP is not configured.",
    updated_at: new Date().toISOString(),
  }).eq("order_id", orderId).eq("event_key", eventKey);
  if (updateError) console.error("Could not save order email result", updateError);
  return sent;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { orderId?: string; storeSlug?: string } | null;
  if (!body?.orderId || !/^[0-9a-f-]{36}$/i.test(body.orderId) || !body.storeSlug) {
    return NextResponse.json({ error: "Invalid order reference." }, { status: 400 });
  }

  const admin = createAdminClient();
  const [{ data: store }, { data: order }] = await Promise.all([
    admin.from("stores").select("id,name,slug,support_email").eq("slug", body.storeSlug).maybeSingle(),
    admin.from("orders").select("id,store_id,order_number,customer_email,grand_total,currency,fulfilment_method,fulfilment_details").eq("id", body.orderId).maybeSingle(),
  ]);
  if (!store || !order || order.store_id !== store.id) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const details = order.fulfilment_details && typeof order.fulfilment_details === "object" && !Array.isArray(order.fulfilment_details)
    ? order.fulfilment_details as Record<string, unknown> : {};
  const quotePending = details.fee_to_be_confirmed === true;
  const total = `${order.currency} ${Number(order.grand_total).toFixed(2)}`;

  const customerNotified = await notifyOnce({
    admin, orderId: order.id, eventKey: "placed_customer",
    to: order.customer_email, replyTo: store.support_email || undefined,
    subject: quotePending ? `Order request received — ${store.name} #${order.order_number}` : `Order received — ${store.name} #${order.order_number}`,
    text: [
      `Thank you for ordering from ${store.name}.`,
      `Order number: #${order.order_number}`,
      quotePending ? "The store will confirm the delivery fee and send your payment instructions." : `Order total: ${total}`,
      "Your order remains unpaid until the payment is confirmed.",
    ].join("\n"),
  });

  const merchantNotified = store.support_email ? await notifyOnce({
    admin, orderId: order.id, eventKey: "placed_merchant",
    to: store.support_email, replyTo: order.customer_email,
    subject: `New customer order #${order.order_number} — ${store.name}`,
    text: [
      quotePending ? "A customer submitted a delivery request." : "A new customer order has been placed.",
      `Order number: #${order.order_number}`,
      `Customer: ${order.customer_email}`,
      `Current order total: ${total}`,
      quotePending ? "Confirm the delivery fee in your Ekhaya Hub order dashboard." : "Open your Ekhaya Hub dashboard to review and fulfil the order.",
    ].join("\n"),
  }) : false;

  return NextResponse.json({
    success: true,
    customerNotified,
    merchantNotified,
    retryable: !customerNotified || (!!store.support_email && !merchantNotified),
  });
}
