import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

const fields = ["tagline", "heroTitle", "heroSubtitle", "announcement", "aboutTitle", "aboutText", "contactEmail", "contactPhone"] as const;
const limits: Record<(typeof fields)[number], number> = {
  tagline: 120, heroTitle: 120, heroSubtitle: 240, announcement: 180,
  aboutTitle: 120, aboutText: 1200, contactEmail: 180, contactPhone: 40,
};

function cleanContent(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const source = input as Record<string, unknown>;
  const result: Record<string, string> = {};
  for (const field of fields) {
    const value = source[field];
    if (value === undefined) continue;
    if (typeof value !== "string") return null;
    const trimmed = value.trim().slice(0, limits[field]);
    if (field === "contactEmail" && trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
    result[field] = trimmed;
  }
  return result;
}

export async function GET(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage storefront content." }, { status: 401 });
  const { data: store } = await supabase.from("stores").select("id,owner_user_id,storefront_appearance").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const isAdmin = user.app_metadata?.platform_role === "admin";
  const { data: membership } = await supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle();
  if (store.owner_user_id !== user.id && !["owner", "admin"].includes(membership?.role ?? "") && !isAdmin) return NextResponse.json({ error: "You cannot manage this store." }, { status: 403 });
  const appearance = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance) ? store.storefront_appearance as Record<string, Json> : {};
  const storefront = appearance.storefront && typeof appearance.storefront === "object" && !Array.isArray(appearance.storefront) ? appearance.storefront as Record<string, Json> : {};
  const content = storefront.content && typeof storefront.content === "object" && !Array.isArray(storefront.content) ? storefront.content : {};
  return NextResponse.json({ content });
}

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage storefront content." }, { status: 401 });
  const body = await request.json().catch(() => null) as { content?: unknown } | null;
  const content = cleanContent(body?.content);
  if (!content) return NextResponse.json({ error: "Enter valid text values for the storefront fields." }, { status: 400 });
  const { data: store } = await supabase.from("stores").select("id,owner_user_id,storefront_appearance").eq("id", storeId).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const isAdmin = user.app_metadata?.platform_role === "admin";
  const { data: membership } = await supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle();
  if (store.owner_user_id !== user.id && !["owner", "admin"].includes(membership?.role ?? "") && !isAdmin) return NextResponse.json({ error: "You cannot manage this store." }, { status: 403 });
  const current = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance) ? store.storefront_appearance as Record<string, Json> : {};
  const storefront = current.storefront && typeof current.storefront === "object" && !Array.isArray(current.storefront) ? current.storefront as Record<string, Json> : {};
  const next = { ...current, storefront: { ...storefront, content } } as Json;
  const { error } = await supabase.from("stores").update({ storefront_appearance: next }).eq("id", storeId);
  if (error) return NextResponse.json({ error: "Could not save storefront content." }, { status: 400 });
  return NextResponse.json({ success: true, content });
}