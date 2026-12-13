import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  // Publishing is an owner-only action. Store RLS must also enforce tenant isolation.
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id,owner_user_id,status,name,description,settings")
    .eq("id", storeId)
    .maybeSingle();
  if (storeError || !store) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  if (store.owner_user_id !== user.id) return NextResponse.json({ error: "Only the store owner can publish this storefront." }, { status: 403 });

  // Verified email is mandatory for merchant publishing. Do not trust UI state.
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "Verify your email address before publishing your store." }, { status: 403 });
  }

  const { data: subscription } = await supabase
    .from("store_subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .in("status", ["active", "trialing"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!subscription) return NextResponse.json({ error: "An active subscription is required to publish your store." }, { status: 403 });

  // Unpublishing must remain possible even if a merchant's configuration later expires.
  const nextStatus = store.status === "published" ? "draft" : "published";
  if (nextStatus === "published") {
    const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
      ? store.settings as Record<string, unknown>
      : {};
    const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping)
      ? settings.shipping as Record<string, unknown>
      : {};

    if (!store.name?.trim() || !store.description?.trim()) {
      return NextResponse.json({ error: "Complete your store name and description before publishing." }, { status: 400 });
    }

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id,name,description,price,status,inventory_quantity,track_inventory")
      .eq("store_id", storeId)
      .eq("status", "published");
    if (productsError) return NextResponse.json({ error: "We could not validate your published products." }, { status: 400 });
    if (!products?.length) return NextResponse.json({ error: "Publish at least one product before publishing your storefront." }, { status: 400 });

    const invalidProduct = products.find((product) => {
      const price = Number(product.price);
      return !product.name?.trim() || !Number.isFinite(price) || price <= 0 ||
        (product.track_inventory === true && Number(product.inventory_quantity ?? 0) < 0);
    });
    if (invalidProduct) {
      return NextResponse.json({ error: "Check your published products. Each product needs a name and a valid price." }, { status: 400 });
    }

    // An enabled delivery configuration is required. The merchant may explicitly
    // choose a quote-based arrangement or free shipping, but cannot skip delivery.
    const deliveryReady = shipping.enabled === true &&
      (shipping.method === "free_shipping" || shipping.method === "quote" ||
        (shipping.method === "flat_rate" && Number.isFinite(Number(shipping.fee)) && Number(shipping.fee) >= 0));
    if (!deliveryReady) {
      return NextResponse.json({ error: "Configure and enable a delivery method before publishing your store." }, { status: 400 });
    }

    // Only a confirmed gateway can satisfy this requirement. A saved credential
    // or a sandbox selection is not proof of operational live payments.
    const { data: paymentConnections, error: paymentError } = await supabase
      .from("payment_provider_connections")
      .select("provider,status,public_config")
      .eq("store_id", storeId);
    if (paymentError) return NextResponse.json({ error: "We could not verify your payment gateway status." }, { status: 400 });
    const hasOperationalGateway = (paymentConnections ?? []).some((connection) =>
      connection.status === "verified" &&
      (connection.public_config as { environment?: string } | null)?.environment === "live"
    );
    if (!hasOperationalGateway) {
      return NextResponse.json({ error: "Connect and verify a live payment gateway before publishing. Test or saved credentials alone are not enough." }, { status: 400 });
    }
  }

  const { error } = await supabase.from("stores").update({ status: nextStatus }).eq("id", storeId);
  if (error) return NextResponse.json({ error: "We could not update your storefront status." }, { status: 400 });
  return NextResponse.json({ success: true, status: nextStatus });
}
