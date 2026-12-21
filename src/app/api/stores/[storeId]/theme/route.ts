import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import type { Json } from "@/types/database";

const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
const sectionIds = ["hero", "collections", "products"] as const;

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to change your store design." }, { status: 401 });
  const body = await request.json().catch(() => null) as { themeId?: string; appearance?: Record<string, unknown> } | null;
  if (!body || typeof body.themeId !== "string" || !STORE_THEMES.some((theme) => theme.id === body.themeId)) return NextResponse.json({ error: "Choose a valid storefront theme." }, { status: 400 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or you do not have access." }, { status: 404 });
  if (store.owner_user_id !== user.id) return NextResponse.json({ error: "Only the store owner can change this design." }, { status: 403 });
  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!subscription) return NextResponse.json({ error: "An active subscription is required to save a storefront theme." }, { status: 403 });
  const { data: plan } = await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle();
  const allowed = (plan?.theme_access ?? ["minimal", "retail"]) as string[];
  if (!allowed.includes(body.themeId)) return NextResponse.json({ error: "This theme is not included in your current plan." }, { status: 403 });

  const incoming = body.appearance ?? {};
  const appearance: Record<string, unknown> = {};
  if (typeof incoming.headline === "string") appearance.headline = incoming.headline.trim().slice(0, 90);
  if (typeof incoming.heroDescription === "string") appearance.heroDescription = incoming.heroDescription.trim().slice(0, 240);
  if (typeof incoming.heroCta === "string") appearance.heroCta = incoming.heroCta.trim().slice(0, 35);
  if (typeof incoming.heroEyebrow === "string") appearance.heroEyebrow = incoming.heroEyebrow.trim().slice(0, 60);
  if (incoming.heroArt === "show" || incoming.heroArt === "hide") appearance.heroArt = incoming.heroArt;
  if (isHex(incoming.accent)) appearance.accent = incoming.accent;
  if (plan?.advanced_theme_customization) {
    if (isHex(incoming.background)) appearance.background = incoming.background;
    if (isHex(incoming.text)) appearance.text = incoming.text;
  }
  if (Array.isArray(incoming.sections)) {
    const seen = new Set<string>();
    const sections = incoming.sections.filter((item): item is { id: string; visible: boolean; title: string } => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Record<string, unknown>;
      if (!sectionIds.includes(candidate.id as typeof sectionIds[number]) || seen.has(candidate.id as string) || typeof candidate.visible !== "boolean" || typeof candidate.title !== "string") return false;
      seen.add(candidate.id as string);
      return true;
    }).slice(0, sectionIds.length).map((item) => ({ id: item.id, visible: item.visible, title: item.title.trim().slice(0, 70) }));
    if (sections.length !== sectionIds.length) return NextResponse.json({ error: "Include each supported section exactly once: hero, collections and products." }, { status: 400 });
    appearance.sections = sections;
  }

  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, Json> : {};
  const nextSettings = { ...current, storefront: { themeId: body.themeId, appearance } } as Json;
  const { error } = await supabase.from("stores").update({ settings: nextSettings }).eq("id", storeId);
  if (error) return NextResponse.json({ error: "We could not save the design. Please try again." }, { status: 400 });
  return NextResponse.json({ success: true, themeId: body.themeId as ThemeId });
}
