import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const textField = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max ? value : "";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const storeSlug = textField(body.storeSlug, 100).trim();
    const customer = body.customer as Record<string, unknown> | null;
    const items = body.items;
    const shippingAddress = body.shippingAddress as Record<string, unknown> | null;
    const customerNote = textField(body.customerNote, 1000);

    if (!/^[a-z0-9-]{1,100}$/i.test(storeSlug) ||
        !customer || typeof customer !== "object" || Array.isArray(customer) ||
        !Array.isArray(items) || items.length < 1 || items.length > 50 ||
        !shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
      return NextResponse.json({ error: "Invalid checkout details." }, { status: 400 });
    }

    const safeCustomer = {
      first_name: textField(customer.first_name, 80),
      last_name: textField(customer.last_name, 80),
      email: textField(customer.email, 254).trim(),
      phone: textField(customer.phone, 40)
    };
    const safeItems = items.map((item: unknown) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const row = item as Record<string, unknown>;
      return {
        product_id: textField(row.productId, 36),
        quantity: typeof row.quantity === "number" && Number.isInteger(row.quantity) ? row.quantity : 0
      };
    });
    if (safeItems.some(item => !item || !/^[0-9a-f-]{36}$/i.test(item.product_id) || item.quantity < 1 || item.quantity > 99)) {
      return NextResponse.json({ error: "Invalid shopping bag." }, { status: 400 });
    }
    const safeAddress = {
      address_line1: textField(shippingAddress.address_line1, 160),
      address_line2: textField(shippingAddress.address_line2, 120),
      city: textField(shippingAddress.city, 80),
      province: textField(shippingAddress.province, 80),
      postal_code: textField(shippingAddress.postal_code, 16),
      country: textField(shippingAddress.country, 80)
    };

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("place_storefront_order", {
      p_store_slug: storeSlug,
      p_customer: safeCustomer,
      p_items: safeItems,
      p_customer_note: customerNote || null,
      p_shipping_address: safeAddress
    });
    if (error) {
      return NextResponse.json({ error: error.message || "Unable to place your order." }, { status: 400 });
    }
    const order = Array.isArray(data) ? data[0] : null;
    if (!order?.order_id || !order?.order_number) {
      return NextResponse.json({ error: "We could not confirm your order. Please try again." }, { status: 500 });
    }

    const checkoutToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(checkoutToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const { error: tokenError } = await admin.from("order_checkout_tokens").insert({
      order_id: order.order_id,
      token_hash: tokenHash,
      expires_at: expiresAt
    });
    if (tokenError) {
      console.error("Could not issue checkout capability", tokenError);
      return NextResponse.json({ error: "Your order was saved, but secure payment authorisation could not be issued. Please contact the store." }, { status: 503 });
    }

    return NextResponse.json({
      order: {
        order_id: order.order_id,
        order_number: order.order_number,
        subtotal: order.subtotal,
        shipping_total: order.shipping_total,
        grand_total: order.grand_total
      },
      checkoutToken
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Storefront order placement failed", error);
    return NextResponse.json({ error: "Unable to place your order. Please try again." }, { status: 500 });
  }
}
