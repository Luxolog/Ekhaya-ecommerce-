import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";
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

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or you do not have access." }, { status: 404 });

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!subscription) return NextResponse.json({ error: "An active subscription is required to save a storefront theme." }, { status: 403 });
  const { data: plan } = await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle();
  const planCode = subscription.plan_code.toLowerCase();
  // Keep the save endpoint consistent with Theme Studio: Scale includes all 25 registered themes.
  const allowed = planCode === "scale" ? [...IMPLEMENTED_THEME_IDS] : (plan?.theme_access ?? ["minimal", "retail"]) as string[];
  if (!allowed.includes(body.themeId)) return NextResponse.json({ error: "This theme is not included in your current plan." }, { status: 403 });

  const incoming = body.appearance ?? {};
  const appearance: Record<string, Json> = {};
  const sectionIds = ["hero", "collections", "products", "promo", "testimonials"];
  if (Array.isArray(incoming.sections)) {
    const sections = incoming.sections.filter((item): item is { id: string; visible: boolean } => !!item && typeof item === "object" && sectionIds.includes((item as { id?: unknown }).id as string) && typeof (item as { visible?: unknown }).visible === "boolean").slice(0, 5);
    const unique = new Set(sections.map((section) => section.id));
    if (unique.size === sections.length && ["hero", "collections", "products"].every(id => sections.some(section => section.id === id))) appearance.sections = sections as unknown as Json;
  }
  for (const key of ["promoTitle", "promoText", "promoButton", "promoUrl", "testimonialsTitle", "testimonialsText"] as const) { if (typeof incoming[key] === "string") appearance[key] = incoming[key].trim().slice(0, key.endsWith("Url") ? 300 : 180); }
  if (typeof incoming.headline === "string") appearance.headline = incoming.headline.trim().slice(0, 90);
  if (typeof incoming.heroDescription === "string") appearance.heroDescription = incoming.heroDescription.trim().slice(0, 240);
  if (typeof incoming.heroEyebrow === "string") appearance.heroEyebrow = incoming.heroEyebrow.trim().slice(0, 60);
  if (typeof incoming.heroCta === "string") appearance.heroCta = incoming.heroCta.trim().slice(0, 40);
  if (typeof incoming.heroArtLabel === "string") appearance.heroArtLabel = incoming.heroArtLabel.trim().slice(0, 50);
  for (const key of ["heroImageUrl", "logoUrl", "faviconUrl"] as const) if (typeof incoming[key] === "string" && incoming[key].startsWith("https://") && incoming[key].length < 2048) appearance[key] = incoming[key];
  if (typeof incoming.browserTitle === "string") appearance.browserTitle = incoming.browserTitle.trim().slice(0, 70);
  // Every plan can apply its primary brand colour. Advanced controls remain plan-gated.
  if (isHex(incoming.accent)) appearance.accent = incoming.accent;
  if (plan?.advanced_theme_customization) {
    if (isHex(incoming.background)) appearance.background = incoming.background;
    if (isHex(incoming.text)) appearance.text = incoming.text;
  }

  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, Json> : {};
  const nextSettings: Json = { ...current, storefront: { themeId: body.themeId, appearance } };
  const { error } = await supabase.from("stores").update({ settings: nextSettings, storefront_theme_id: body.themeId, storefront_appearance: appearance as Exclude<Json, null> }).eq("id", storeId);
  if (error) {
    console.error("[store-theme-save] database update failed", { storeId, userId: user.id, code: error.code, message: error.message, details: error.details, hint: error.hint });
    return NextResponse.json({ error: "We could not save the design. Please try again.", requestId: crypto.randomUUID() }, { status: 400 });
  }
  return NextResponse.json({ success: true, themeId: body.themeId as ThemeId });
}
