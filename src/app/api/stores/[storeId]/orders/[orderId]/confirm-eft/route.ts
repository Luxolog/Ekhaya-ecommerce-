import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendStoreCustomerEmail } from "@/lib/store-email";

export const runtime = "nodejs";
export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string; orderId: string }> }) {
  const { storeId, orderId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const { data, error } = await supabase.rpc("confirm_store_eft_payment", { p_order_id: orderId, p_store_id: storeId });
  if (error || data !== true) return NextResponse.json({ error: error?.message || "EFT payment could not be confirmed." }, { status: 400 });
  const admin = createAdminClient();
  const [{ data: order }, { data: store }] = await Promise.all([
    admin.from("orders").select("order_number,customer_email,grand_total,currency").eq("id", orderId).eq("store_id", storeId).maybeSingle(),
    admin.from("stores").select("name,support_email").eq("id", storeId).maybeSingle(),
  ]);
  let emailSent = false;
  if (order && store) {
    try {
      emailSent = await sendStoreCustomerEmail({
        to: order.customer_email, replyTo: store.support_email || undefined,
        subject: `Payment received — Order #${order.order_number}`,
        text: `Your EFT payment for order #${order.order_number} from ${store.name} has been confirmed. Amount received: ${order.currency} ${Number(order.grand_total).toFixed(2)}. The store will continue processing your order.`,
      });
    } catch (mailError) { console.error("EFT confirmation email failed", mailError); }
  }
  return NextResponse.json({ success: true, emailSent });
}
