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

  const body = await request.json().catch(() => null) as { themeId?: string; appearance?: Record<string, unknown>; billboardPath?: string | null } | null;
  if (!body || (body.themeId !== undefined && (typeof body.themeId !== "string" || !STORE_THEMES.some((theme) => theme.id === body.themeId)))) {
    return NextResponse.json({ error: "Choose a valid storefront theme." }, { status: 400 });
  }
  if (body.billboardPath !== undefined && body.billboardPath !== null &&
      (typeof body.billboardPath !== "string" || !body.billboardPath.startsWith(`${storeId}/billboard/`) || body.billboardPath.length > 500)) {
    return NextResponse.json({ error: "Invalid billboard image path." }, { status: 400 });
  }

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or you do not have access." }, { status: 404 });
  const { data: membership } = await supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle();
  const canManageStore = store.owner_user_id === user.id || ["owner", "admin", "manager"].includes(membership?.role ?? "");
  if (!canManageStore) return NextResponse.json({ error: "You do not have permission to change this store." }, { status: 403 });

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: plan } = subscription
    ? await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle()
    : { data: null };
  if (body.themeId !== undefined) {
    if (!subscription) return NextResponse.json({ error: "An active subscription is required to save a storefront theme." }, { status: 403 });
    const allowed = (plan?.theme_access ?? ["minimal", "retail"]) as string[];
    if (!allowed.includes(body.themeId)) return NextResponse.json({ error: "This theme is not included in your current plan." }, { status: 403 });
  }

  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, Json> : {};
  const currentStorefront = current.storefront && typeof current.storefront === "object" && !Array.isArray(current.storefront) ? current.storefront as Record<string, Json> : {};
  const updates: { settings?: Json; storefront_theme_id?: string; storefront_appearance?: Json } = {};
  let nextStorefront: Record<string, Json> = { ...currentStorefront };
  if (body.themeId !== undefined) {
    const incoming = body.appearance ?? {};
    const appearance: Record<string, string> = {};
    if (typeof incoming.headline === "string") appearance.headline = incoming.headline.trim().slice(0, 90);
    if (isHex(incoming.accent)) appearance.accent = incoming.accent;
    if (plan?.advanced_theme_customization) {
      if (isHex(incoming.background)) appearance.background = incoming.background;
      if (isHex(incoming.text)) appearance.text = incoming.text;
    }
    nextStorefront = { ...nextStorefront, themeId: body.themeId, appearance: appearance as unknown as Json };
    updates.storefront_theme_id = body.themeId;
    updates.storefront_appearance = appearance as unknown as Json;
  }
  if (body.billboardPath !== undefined) nextStorefront.billboardPath = body.billboardPath;
  updates.settings = { ...current, storefront: nextStorefront } as Json;
  const { error } = await supabase.from("stores").update(updates).eq("id", storeId);
  if (error) return NextResponse.json({ error: "We could not save the design. Please try again." }, { status: 400 });
  return NextResponse.json({ success: true, themeId: body.themeId as ThemeId | undefined, billboardPath: body.billboardPath });
}
