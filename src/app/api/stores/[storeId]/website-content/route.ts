import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid content settings." }, { status: 400 });
  const fields = ["phone","email","whatsapp","address","businessHours","footerText","privacyPolicy","terms","returnsPolicy","deliveryPolicy"];
  const content: Record<string,string> = {};
  for (const key of fields) { if (typeof body[key] === "string") content[key] = (body[key] as string).trim().slice(0, key.endsWith("Policy") || key === "terms" || key === "footerText" ? 12000 : 250); }
  const { data: store } = await supabase.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error:"Store not found or permission denied." }, { status:404 });
  const current = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string,Json> : {};
  const nextSettings = { ...current, websiteContent: content } as Json;
  const { error } = await supabase.from("stores").update({ settings:nextSettings }).eq("id",storeId).eq("owner_user_id",user.id);
  if (error) return NextResponse.json({ error:"Could not save website content." }, { status:400 });
  return NextResponse.json({ success:true });
}
