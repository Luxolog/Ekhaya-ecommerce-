import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type ShippingSettings = {
  enabled?: boolean;
  method?: string;
  fee?: number;
  delivery_name?: string;
};

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id,owner_user_id,status,settings")
    .eq("id", storeId)
    .maybeSingle();

  if (storeError || !store) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  if (store.owner_user_id !== user.id) {
    return NextResponse.json({ error: "Only the store owner can publish this storefront." }, { status: 403 });
  }

  const nextStatus = store.status === "published" ? "draft" : "published";
  if (nextStatus === "published") {
    // Free is a valid production plan. A subscription row is only required for paid entitlements,
    // not for publishing a merchant's free storefront.
    const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
      ? store.settings as Record<string, unknown>
      : {};
    const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping)
      ? settings.shipping as ShippingSettings
      : null;

    if (!shipping?.enabled || !["flat_rate", "free_shipping", "quote"].includes(shipping.method ?? "")) {
      return NextResponse.json({
        error: "Complete your delivery setup before publishing. Enable delivery and choose a fee, free delivery or merchant-confirmed delivery.",
        required_step: "delivery",
      }, { status: 400 });
    }
    if (shipping.method === "flat_rate" && (!Number.isFinite(Number(shipping.fee)) || Number(shipping.fee) < 0)) {
      return NextResponse.json({ error: "Enter a valid delivery fee before publishing.", required_step: "delivery" }, { status: 400 });
    }

    const { count, error: countError } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId)
      .eq("status", "published");

    if (countError) return NextResponse.json({ error: "We could not check your published products." }, { status: 400 });
    if (!count) {
      return NextResponse.json({ error: "Publish at least one product before publishing your storefront.", required_step: "products" }, { status: 400 });
    }
  }

  const { error: updateError } = await supabase
    .from("stores")
    .update({ status: nextStatus })
    .eq("id", storeId)
    .eq("owner_user_id", user.id);

  if (updateError) return NextResponse.json({ error: "We could not update your storefront status." }, { status: 400 });
  return NextResponse.json({ success: true, status: nextStatus });
}
