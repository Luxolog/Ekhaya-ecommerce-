import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { STORE_THEMES } from "@/lib/store-themes";

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  if (store.owner_user_id !== user.id) return NextResponse.json({ error: "Only the store owner can publish a design." }, { status: 403 });

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", user.id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!subscription) return NextResponse.json({ error: "An active subscription is required to publish a design." }, { status: 403 });
  const { data: plan } = await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle();
  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const draft = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : null;
  const themeId = typeof draft?.themeId === "string" ? draft.themeId : "";
  const theme = STORE_THEMES.find((item) => item.id === themeId);
  if (!theme) return NextResponse.json({ error: "Save a valid design draft before publishing." }, { status: 400 });
  const allowed = (plan?.theme_access ?? ["minimal", "retail"]) as string[];
  if (!allowed.includes(themeId)) return NextResponse.json({ error: "This theme is no longer included in your plan." }, { status: 403 });

  const incoming = draft?.appearance && typeof draft.appearance === "object" && !Array.isArray(draft.appearance) ? draft.appearance as Record<string, unknown> : {};
  const appearance: Record<string, unknown> = {};
  if (typeof incoming.headline === "string") appearance.headline = incoming.headline.trim().slice(0, 90);
  if (typeof incoming.heroDescription === "string") appearance.heroDescription = incoming.heroDescription.trim().slice(0, 240);
  if (typeof incoming.heroCta === "string") appearance.heroCta = incoming.heroCta.trim().slice(0, 35);
  if (typeof incoming.heroEyebrow === "string") appearance.heroEyebrow = incoming.heroEyebrow.trim().slice(0, 60);
  if (incoming.heroArt === "show" || incoming.heroArt === "hide") appearance.heroArt = incoming.heroArt;
  if (typeof incoming.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(incoming.accent)) appearance.accent = incoming.accent;
  if (plan?.advanced_theme_customization) {
    if (typeof incoming.background === "string" && /^#[0-9a-fA-F]{6}$/.test(incoming.background)) appearance.background = incoming.background;
    if (typeof incoming.text === "string" && /^#[0-9a-fA-F]{6}$/.test(incoming.text)) appearance.text = incoming.text;
  }
  if (Array.isArray(incoming.sections)) {
    const supported = ["hero", "collections", "products"];
    const seen = new Set<string>();
    const sections = incoming.sections.filter((item): item is { id: string; visible: boolean; title: string } => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Record<string, unknown>;
      if (typeof candidate.id !== "string" || !supported.includes(candidate.id) || seen.has(candidate.id) || typeof candidate.visible !== "boolean" || typeof candidate.title !== "string") return false;
      seen.add(candidate.id);
      return true;
    }).slice(0, supported.length).map((item) => ({ id: item.id, visible: item.visible, title: item.title.trim().slice(0, 70) }));
    if (sections.length !== supported.length) return NextResponse.json({ error: "The design draft must include hero, collections and products exactly once." }, { status: 400 });
    appearance.sections = sections;
  }

  const { error } = await supabase.from("stores").update({ storefront_theme_id: themeId, storefront_appearance: appearance as never }).eq("id", storeId).eq("owner_user_id", user.id);
  if (error) return NextResponse.json({ error: "We could not publish the design. Please try again." }, { status: 400 });
  return NextResponse.json({ success: true, themeId });
}
