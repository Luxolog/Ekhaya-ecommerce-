import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import type { Json } from "@/types/database";

const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to change your store design." }, { status: 401 });

  const body = await request.json().catch(() => null) as { themeId?: string; appearance?: Record<string, unknown> } | null;
  if (!body || typeof body.themeId !== "string" || !STORE_THEMES.some((theme) => theme.id === body.themeId)) {
    return NextResponse.json({ error: "Choose a valid storefront theme." }, { status: 400 });
  }

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings,storefront_appearance").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or you do not have access." }, { status: 404 });

  const isPlatformAdmin = user.app_metadata?.platform_role === "admin";
  const { data: membership } = await supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle();
  const canManageStore = store.owner_user_id === user.id || ["owner", "admin"].includes(membership?.role ?? "") || isPlatformAdmin;
  if (!canManageStore) return NextResponse.json({ error: "You do not have permission to manage this store's design." }, { status: 403 });

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: invoiceEntitled } = await supabase.rpc("store_has_approved_invoice_entitlement", { target_store_id: storeId });
  if (!subscription && !invoiceEntitled) return NextResponse.json({ error: "An active subscription or an approved invoice-based store entitlement is required to save a storefront theme." }, { status: 403 });
  const { data: plan } = subscription
    ? await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle()
    : { data: { theme_access: ["minimal", "retail", "luxury", "boutique", "beauty", "driving", "insurance", "household", "scents"], advanced_theme_customization: true } };
  const allowed = (plan?.theme_access ?? ["minimal", "retail"]) as string[];
  if (!allowed.includes(body.themeId)) return NextResponse.json({ error: "This theme is not included in your current plan or invoice entitlement." }, { status: 403 });

  const incoming = body.appearance ?? {};
  const appearance: Record<string, string> = {};
  if (typeof incoming.headline === "string") appearance.headline = incoming.headline.trim().slice(0, 90);
  // Every plan can apply its primary brand colour. Advanced controls remain plan-gated.
  if (isHex(incoming.accent)) appearance.accent = incoming.accent;
  if (plan?.advanced_theme_customization) {
    if (isHex(incoming.background)) appearance.background = incoming.background;
    if (isHex(incoming.text)) appearance.text = incoming.text;
  }

  const currentSettings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, Json> : {};
  const currentAppearance = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance) ? store.storefront_appearance as Record<string, Json> : {};
  // Keep merchant-edited storefront content when a theme or brand colours are changed.
  const nextAppearance = { ...currentAppearance, ...appearance } as Json;
  const nextSettings = { ...currentSettings, storefront: { themeId: body.themeId, appearance } } as Json;
  const { error } = await supabase.from("stores").update({ settings: nextSettings, storefront_theme_id: body.themeId, storefront_appearance: nextAppearance }).eq("id", storeId);
  if (error) return NextResponse.json({ error: "We could not save the design. Please try again." }, { status: 400 });
  return NextResponse.json({ success: true, themeId: body.themeId as ThemeId });
}
