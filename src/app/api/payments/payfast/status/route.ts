import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ref = url.searchParams.get("ref");
  const email = url.searchParams.get("email")?.trim().toLowerCase() || "";
  if (!ref || !/^[0-9a-f-]{36}$/i.test(ref)) return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
  if (!email || email.length > 254) return NextResponse.json({ error: "Order email is required to check payment status." }, { status: 403 });
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("payment_transactions").select("status,amount,currency,order_id").eq("id", ref).eq("provider", "payfast").maybeSingle();
    if (error || !data || !data.order_id) return NextResponse.json({ error: "Payment reference not found." }, { status: 404 });
    const { data: order, error: orderError } = await admin.from("orders").select("customer_email").eq("id", data.order_id).maybeSingle();
    if (orderError || !order || String(order.customer_email || "").trim().toLowerCase() !== email) return NextResponse.json({ error: "Payment reference does not match this order email." }, { status: 403 });
    return NextResponse.json({ status: data.status, amount: data.amount, currency: data.currency });
  } catch {
    return NextResponse.json({ error: "Payment status is temporarily unavailable." }, { status: 503 });
  }
}
