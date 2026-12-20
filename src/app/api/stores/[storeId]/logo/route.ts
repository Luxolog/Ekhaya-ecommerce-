import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const { data: store } = await supabase.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error: "Store not found or permission denied." }, { status: 404 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("logo");
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose a logo file." }, { status: 400 });
  if (file.size > 2 * 1024 * 1024) return NextResponse.json({ error: "Logo must be 2 MB or smaller." }, { status: 413 });
  const allowed: Record<string,string> = { "image/png":"png", "image/jpeg":"jpg", "image/webp":"webp", "image/svg+xml":"svg" };
  const ext = allowed[file.type];
  if (!ext) return NextResponse.json({ error: "Use PNG, JPG, WebP or SVG." }, { status: 415 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ext === "svg") { const source = new TextDecoder().decode(bytes); if (!/<svg[\s>]/i.test(source) || /<script|on\w+\s*=|javascript:|<foreignObject|https?:\/\//i.test(source)) return NextResponse.json({ error: "SVG contains unsupported or unsafe markup." }, { status: 400 }); }
  const path = `${storeId}/branding/logo.${ext}`;
  const { error } = await supabase.storage.from("store-assets").upload(path, bytes, { contentType:file.type, upsert:true, cacheControl:"3600" });
  if (error) return NextResponse.json({ error:"Logo upload failed. Check store-assets storage." }, { status:400 });
  const { data } = supabase.storage.from("store-assets").getPublicUrl(path);
  const { error: saveError } = await supabase.from("stores").update({ logo_url:data.publicUrl }).eq("id",storeId).eq("owner_user_id",user.id);
  if (saveError) return NextResponse.json({ error:"Uploaded but could not save logo to merchant profile." }, { status:400 });
  return NextResponse.json({ success:true, logoUrl:data.publicUrl });
}
