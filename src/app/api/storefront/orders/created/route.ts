import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendStoreCustomerEmail } from "@/lib/store-email";

export const runtime = "nodejs";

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

  const { error: ledgerError } = await (admin as any).from("store_order_email_events").insert({
    order_id: order.id, event_key: "placed", status: "pending",
  });
  if (ledgerError?.code === "23505") return NextResponse.json({ success: true, alreadyNotified: true });
  if (ledgerError) return NextResponse.json({ error: "Order email notification could not be queued." }, { status: 500 });

  const details = order.fulfilment_details && typeof order.fulfilment_details === "object" && !Array.isArray(order.fulfilment_details)
    ? order.fulfilment_details as Record<string, unknown> : {};
  const quotePending = details.fee_to_be_confirmed === true;
  const total = \`\${order.currency} \${Number(order.grand_total).toFixed(2)}\`;
  let customerSent = false;
  let merchantSent = !store.support_email;

  try {
    customerSent = await sendStoreCustomerEmail({
      to: order.customer_email,
      replyTo: store.support_email || undefined,
      subject: quotePending ? \`Order request received — \${store.name} #\${order.order_number}\` : \`Order received — \${store.name} #\${order.order_number}\`,
      text: [
        \`Thank you for ordering from \${store.name}.\`,
        \`Order number: #\${order.order_number}\`,
        quotePending ? "The store will confirm the delivery fee and send your payment instructions." : \`Order total: \${total}\`,
        "Your order remains unpaid until the payment is confirmed.",
      ].join("\\n"),
    });

    if (store.support_email) {
      merchantSent = await sendStoreCustomerEmail({
        to: store.support_email,
        replyTo: order.customer_email,
        subject: \`New customer order #\${order.order_number} — \${store.name}\`,
        text: [
          quotePending ? "A customer submitted a delivery request." : "A new customer order has been placed.",
          \`Order number: #\${order.order_number}\`,
          \`Customer: \${order.customer_email}\`,
          \`Current order total: \${total}\`,
          quotePending ? "Confirm the delivery fee in your Ekhaya Hub order dashboard." : "Open your Ekhaya Hub dashboard to review and fulfil the order.",
        ].join("\\n"),
      });
    }
  } catch (mailError) {
    console.error("Order confirmation email failed", mailError);
  }

  const status = customerSent && merchantSent ? "sent" : "failed";
  await (admin as any).from("store_order_email_events").update({
    status,
    last_error: status === "sent" ? null : "One or more order notification emails could not be sent.",
    updated_at: new Date().toISOString(),
  }).eq("order_id", order.id).eq("event_key", "placed");

  return NextResponse.json({ success: true, customerNotified: customerSent, merchantNotified: merchantSent });
}
