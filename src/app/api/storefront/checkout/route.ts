import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slug = typeof body.slug === "string" ? body.slug : "";
    const customer = body.customer;
    const items = body.items;
    if (!slug || !customer || !Array.isArray(items) || items.length < 1 || items.length > 50) {
      return NextResponse.json({ error: "Please check your checkout details and cart." }, { status: 400 });
    }
    const supabase = await createClient();
    const { data, error } = await (supabase as any).rpc("create_storefront_order", {
      p_store_slug: slug,
      p_customer: customer,
      p_items: items.map((item: any) => ({ product_id: item.productId, quantity: item.quantity })),
      p_shipping_address: body.shippingAddress ?? null,
      p_billing_address: body.billingAddress ?? null,
      p_customer_note: typeof body.note === "string" ? body.note.slice(0, 1000) : null,
    });
    if (error) {
      const message = error.message || "Unable to create your order.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ order: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to process checkout. Please try again." }, { status: 400 });
  }
}
