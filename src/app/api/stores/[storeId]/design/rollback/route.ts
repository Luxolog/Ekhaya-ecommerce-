import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings,storefront_theme_id,storefront_appearance").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  if (store.owner_user_id !== user.id) return NextResponse.json({ error: "Only the store owner can discard a design draft." }, { status: 403 });

  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const draft = { themeId: store.storefront_theme_id || "minimal", appearance: store.storefront_appearance || {} };
  const { error } = await supabase.from("stores").update({ settings: { ...current, storefront: draft } }).eq("id", storeId).eq("owner_user_id", user.id);
  if (error) return NextResponse.json({ error: "We could not restore the saved live design." }, { status: 400 });
  return NextResponse.json({ success: true, draft });
}
