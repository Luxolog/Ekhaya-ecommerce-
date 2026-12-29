import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Shopper account history: only records tied to the currently verified auth identity. */
export async function GET() {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user?.email || !user.email_confirmed_at) {
      return NextResponse.json({ error: "Sign in with a verified customer email to view your orders." }, { status: 401 });
    }

    const db = createAdminClient();
    const email = user.email.trim().toLowerCase();

    // A verified identity may claim only customer records matching its own email.
    const { data: customers, error: customerError } = await db.from("customers")
      .select("id,store_id,email,first_name,last_name,phone")
      .ilike("email", email);
    if (customerError) { console.error("[customer-account/orders] customer lookup failed", { code: customerError.code, message: customerError.message, details: customerError.details, hint: customerError.hint }); return NextResponse.json({ error: "Customer account history is temporarily unavailable." }, { status: 503 }); }

    const customerIds = (customers ?? []).map((customer) => customer.id);
    if (customerIds.length) {
      const { error: linkError } = await db.from("customers")
        .update({ auth_user_id: user.id })
        .in("id", customerIds)
        .ilike("email", email);
      if (linkError) { console.error("[customer-account/orders] customer linking failed", { code: linkError.code, message: linkError.message, details: linkError.details, hint: linkError.hint }); return NextResponse.json({ error: "Unable to securely link your customer records." }, { status: 503 }); }
    }

    const { data: orders, error: orderError } = await db.from("orders")
      .select("order_number,status,payment_status,currency,grand_total,placed_at,courier_name,tracking_number,tracking_url,dispatched_at,delivered_at,customer_email,stores(name,slug)")
      .eq("customer_email", email)
      .order("placed_at", { ascending: false })
      .limit(50);
    if (orderError) { console.error("[customer-account/orders] order query failed", { code: orderError.code, message: orderError.message, details: orderError.details, hint: orderError.hint }); return NextResponse.json({ error: "Customer order history is temporarily unavailable." }, { status: 503 }); }

    return NextResponse.json({
      customer: { email, name: customers?.[0] ? [customers[0].first_name, customers[0].last_name].filter(Boolean).join(" ") : user.user_metadata?.full_name ?? "" },
      orders: (orders ?? []).map((order) => {
        const store = Array.isArray(order.stores) ? order.stores[0] : order.stores;
        return { orderNumber: order.order_number, status: order.status, paymentStatus: order.payment_status, currency: order.currency, total: order.grand_total, placedAt: order.placed_at, courier: order.courier_name, trackingNumber: order.tracking_number, trackingUrl: order.tracking_url, dispatchedAt: order.dispatched_at, deliveredAt: order.delivered_at, storeName: store?.name ?? "Store", storeSlug: store?.slug ?? null };
      })
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[customer-account/orders] unexpected server error", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Customer account history is temporarily unavailable." }, { status: 503 });
  }
}
