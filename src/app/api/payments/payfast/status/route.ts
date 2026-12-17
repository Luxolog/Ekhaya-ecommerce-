import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ref = url.searchParams.get("ref");
  if (!ref || !/^[0-9a-f-]{36}$/i.test(ref)) return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
  try {
    const admin = createAdminClient();
    const { data: tx, error: txError } = await admin.from("payment_transactions").select("status,amount,currency,order_id,store_id").eq("id", ref).eq("provider", "payfast").maybeSingle();
    if (txError || !tx) return NextResponse.json({ error: "Payment reference not found." }, { status: 404 });
    const { data: order, error: orderError } = await admin.from("orders").select("payment_status").eq("id", tx.order_id).eq("store_id", tx.store_id).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order status is unavailable." }, { status: 404 });
    // A public payment reference is not proof of payment; report the authoritative order state.
    const status = order.payment_status === "paid" ? "succeeded" : tx.status === "failed" ? "failed" : "pending";
    return NextResponse.json({ status, amount: tx.amount, currency: tx.currency });
  } catch {
    return NextResponse.json({ error: "Payment status is temporarily unavailable." }, { status: 503 });
  }
}
