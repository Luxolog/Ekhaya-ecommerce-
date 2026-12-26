import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MIME: Record<string, string[]> = { hero: ["image/png", "image/jpeg", "image/webp"], logo: ["image/png", "image/jpeg", "image/webp"], favicon: ["image/png", "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml"] };
export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params; const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: store } = await supabase.from("stores").select("id,owner_user_id").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found or not yours." }, { status: 404 });
  const form = await request.formData(); const file = form.get("file"); const kind = form.get("kind");
  if (!(file instanceof File) || typeof kind !== "string" || !MIME[kind] || !MIME[kind].includes(file.type) || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Invalid asset. Allowed image types only, maximum 5 MB." }, { status: 400 });
  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/svg+xml" ? "svg" : file.type === "image/x-icon" || file.type === "image/vnd.microsoft.icon" ? "ico" : file.type.split("/")[1];
  const path = `${storeId}/branding/${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("store-assets").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: "Could not upload image to store storage." }, { status: 500 });
  const { data } = supabase.storage.from("store-assets").getPublicUrl(path);
  return NextResponse.json({ success: true, url: data.publicUrl });
}
