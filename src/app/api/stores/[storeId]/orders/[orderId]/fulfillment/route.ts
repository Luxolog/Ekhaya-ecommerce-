import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendStoreCustomerEmail } from "@/lib/store-email";

export const runtime = "nodejs";
export async function POST(request: Request, { params }: { params: Promise<{ storeId: string; orderId: string }> }) {
  const { storeId, orderId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const body = await request.json().catch(() => null) as { status?: string; courierName?: string; trackingNumber?: string; trackingUrl?: string } | null;
  if (!body?.status) return NextResponse.json({ error: "Choose a fulfilment status." }, { status: 400 });
  const { data, error } = await supabase.rpc("update_store_order_fulfillment", {
    p_order_id: orderId, p_status: body.status,
    p_courier_name: body.courierName ?? null,
    p_tracking_number: body.trackingNumber ?? null,
    p_tracking_url: body.trackingUrl ?? null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const updated = Array.isArray(data) ? data[0] : data;
  const admin = createAdminClient();
  const [{ data: order }, { data: store }] = await Promise.all([
    admin.from("orders").select("order_number,customer_email,payment_status").eq("id", orderId).eq("store_id", storeId).maybeSingle(),
    admin.from("stores").select("name,support_email").eq("id", storeId).maybeSingle(),
  ]);
  let emailSent = false;
  if (order && store) {
    try {
      emailSent = await sendStoreCustomerEmail({
        to: order.customer_email,
        replyTo: store.support_email || undefined,
        subject: `Order #${order.order_number} update — ${store.name}`,
        text: [
          `Your order #${order.order_number} from ${store.name} has been updated.`,
          `Fulfilment status: ${updated.status}`,
          updated.courier_name ? `Courier: ${updated.courier_name}` : "",
          updated.tracking_number ? `Tracking number: ${updated.tracking_number}` : "",
          updated.tracking_url ? `Track your order: ${updated.tracking_url}` : "",
          `Payment status: ${order.payment_status}`,
          "",
          "Please contact the store if you need help with your order.",
        ].filter(Boolean).join("\n"),
      });
    } catch (mailError) { console.error("Order fulfilment email failed", mailError); }
  }
  return NextResponse.json({ success: true, emailSent, order: updated });
}
