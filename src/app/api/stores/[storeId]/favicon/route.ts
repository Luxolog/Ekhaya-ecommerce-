import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

const MAX_BYTES = 512 * 1024;
const TYPES: Record<string, { mime: string; ext: string }> = {
  "image/png": { mime: "image/png", ext: "png" },
  "image/x-icon": { mime: "image/x-icon", ext: "ico" },
  "image/vnd.microsoft.icon": { mime: "image/x-icon", ext: "ico" },
  "image/svg+xml": { mime: "image/svg+xml", ext: "svg" },
};

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error: "Store not found or you do not have permission." }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("favicon");
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose a favicon file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Favicon must be 512 KB or smaller." }, { status: 413 });
  const type = TYPES[file.type];
  if (!type) return NextResponse.json({ error: "Use PNG, ICO or SVG format." }, { status: 415 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (type.ext === "svg") {
    const source = new TextDecoder().decode(bytes);
    if (!/<svg[\s>]/i.test(source) || /<script|on\w+\s*=|javascript:|<foreignObject|https?:\/\//i.test(source)) {
      return NextResponse.json({ error: "This SVG contains unsupported or unsafe markup." }, { status: 400 });
    }
  }
  const path = `${storeId}/branding/favicon.${type.ext}`;
  const { error: uploadError } = await supabase.storage.from("store-assets").upload(path, bytes, { contentType: type.mime, upsert: true, cacheControl: "3600" });
  if (uploadError) return NextResponse.json({ error: "Upload failed. Check that the store-assets bucket is available." }, { status: 400 });

  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, Json> : {};
  const storefront = current.storefront && typeof current.storefront === "object" && !Array.isArray(current.storefront) ? current.storefront as Record<string, Json> : {};
  const nextSettings = { ...current, storefront: { ...storefront, faviconPath: path } } as Json;
  const { error: saveError } = await supabase.from("stores").update({ settings: nextSettings }).eq("id", storeId).eq("owner_user_id", user.id);
  if (saveError) return NextResponse.json({ error: "Uploaded, but the favicon setting could not be saved." }, { status: 400 });
  const { data } = supabase.storage.from("store-assets").getPublicUrl(path);
  return NextResponse.json({ success: true, faviconUrl: data.publicUrl });
}
