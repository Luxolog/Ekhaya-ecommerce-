import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function readBoundedJson(request: Request, maxBytes = 32 * 1024): Promise<unknown | null> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); return null; }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

const textField = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max ? value : "";

export async function POST(request: Request) {
  try {
    const body = await readBoundedJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid checkout details." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const storeSlug = textField(record.storeSlug, 100).trim();
    const customer = record.customer;
    const items = record.items;
    const shippingAddress = record.shippingAddress;

    if (!/^[a-z0-9-]{1,100}$/i.test(storeSlug) ||
        !customer || typeof customer !== "object" || Array.isArray(customer) ||
        !Array.isArray(items) || items.length < 1 || items.length > 50 ||
        !shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
      return NextResponse.json({ error: "Invalid checkout details." }, { status: 400 });
    }

    const customerRecord = customer as Record<string, unknown>;
    const addressRecord = shippingAddress as Record<string, unknown>;
    const safeCustomer = {
      first_name: textField(customerRecord.first_name, 80).trim(),
      last_name: textField(customerRecord.last_name, 80).trim(),
      email: textField(customerRecord.email, 254).trim(),
      phone: textField(customerRecord.phone, 40).trim()
    };
    if (!safeCustomer.first_name || !safeCustomer.last_name ||
        !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(safeCustomer.email)) {
      return NextResponse.json({ error: "Enter your first name, last name and a valid email address." }, { status: 400 });
    }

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
      address_line1: textField(addressRecord.address_line1, 160).trim(),
      address_line2: textField(addressRecord.address_line2, 120).trim(),
      city: textField(addressRecord.city, 80).trim(),
      province: textField(addressRecord.province, 80).trim(),
      postal_code: textField(addressRecord.postal_code, 16).trim(),
      country: textField(addressRecord.country, 80).trim()
    };
    if (safeAddress.address_line1.length < 3 || safeAddress.city.length < 2 ||
        safeAddress.postal_code.length < 3 || safeAddress.country.length < 2) {
      return NextResponse.json({ error: "Complete your delivery address." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: store, error: storeError } = await admin
      .from("stores")
      .select("id,owner_user_id")
      .eq("slug", storeSlug)
      .eq("status", "published")
      .maybeSingle();
    if (storeError || !store) {
      return NextResponse.json({ error: "This storefront is not available." }, { status: 404 });
    }

    const { data: subscription, error: subscriptionError } = await admin
      .from("store_subscriptions")
      .select("plan_code")
      .eq("user_id", store.owner_user_id)
      .in("status", ["active", "trialing"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subscriptionError) {
      return NextResponse.json({ error: "Unable to verify this store's plan. Please try again." }, { status: 503 });
    }
    const offlineOnly = !subscription || subscription.plan_code === "free";

    let data: any;
    let checkoutToken: string | null = null;
    if (offlineOnly) {
      // Free stores can create unpaid offline orders, but never receive an online checkout token.
      const result = await admin.rpc("place_storefront_order", {
        p_store_slug: storeSlug,
        p_customer: safeCustomer,
        p_items: safeItems,
        p_customer_note: textField(record.customerNote, 1000).trim() || null,
        p_shipping_address: safeAddress
      });
      if (result.error) {
        return NextResponse.json({ error: "Unable to place your order. Check your details and available stock, then try again." }, { status: 400 });
      }
      data = result.data;
    } else {
      // Paid stores receive a short-lived, single-order capability for PayFast.
      checkoutToken = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(checkoutToken).digest("hex");
      const result = await admin.rpc("place_storefront_order_with_checkout_token", {
        p_store_slug: storeSlug,
        p_customer: safeCustomer,
        p_items: safeItems,
        p_customer_note: textField(record.customerNote, 1000).trim() || null,
        p_shipping_address: safeAddress,
        p_token_hash: tokenHash
      });
      if (result.error) {
        return NextResponse.json({ error: "Unable to place your order. Check your details and available stock, then try again." }, { status: 400 });
      }
      data = result.data;
    }

    const order = Array.isArray(data) ? data[0] : null;
    if (!order?.order_id || !order?.order_number) {
      return NextResponse.json({ error: "We could not confirm your order. Please try again." }, { status: 500 });
    }

    return NextResponse.json({
      order: {
        order_id: order.order_id,
        order_number: order.order_number,
        subtotal: order.subtotal,
        shipping_total: order.shipping_total,
        grand_total: order.grand_total
      },
      offlineOnly,
      ...(checkoutToken ? { checkoutToken } : {})
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    console.error("Storefront order placement failed");
    return NextResponse.json({ error: "Unable to place your order. Please try again." }, { status: 500 });
  }
}
