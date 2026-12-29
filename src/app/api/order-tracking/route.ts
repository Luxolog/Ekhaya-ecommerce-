import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: { orderNumber?: unknown; email?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your order number and email address." }, { status: 400 }); }
  const orderNumber = String(body.orderNumber ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^\d{1,12}$/.test(orderNumber) || !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid order number and email address." }, { status: 400 });
  }
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("orders")
      .select("order_number,status,payment_status,currency,grand_total,placed_at,courier_name,tracking_number,tracking_url,dispatched_at,delivered_at,customer_email,stores(name,slug)")
      .eq("order_number", Number(orderNumber)).eq("customer_email", email).maybeSingle();
    if (error) return NextResponse.json({ error: "Tracking is temporarily unavailable. Please try again." }, { status: 503 });
    if (!data) return NextResponse.json({ error: "We couldn't find an order matching those details." }, { status: 404 });
    const store = Array.isArray(data.stores) ? data.stores[0] : data.stores;
    return NextResponse.json({ order: {
      orderNumber: data.order_number, status: data.status, paymentStatus: data.payment_status,
      currency: data.currency, total: data.grand_total, placedAt: data.placed_at,
      courier: data.courier_name, trackingNumber: data.tracking_number, trackingUrl: data.tracking_url,
      dispatchedAt: data.dispatched_at, deliveredAt: data.delivered_at, storeName: store?.name ?? "Store",
      storeSlug: store?.slug ?? null
    } });
  } catch { return NextResponse.json({ error: "Tracking is temporarily unavailable. Please try again." }, { status: 503 }); }
}
