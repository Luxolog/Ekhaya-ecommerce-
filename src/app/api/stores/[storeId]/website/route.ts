import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const fields = ["headline", "introduction", "aboutTitle", "aboutBody", "services", "callToAction"] as const;

export async function PUT(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store } = await supabase.from("stores")
    .select("id,owner_user_id,site_type").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id)
    return NextResponse.json({ error: "Website not found or access denied." }, { status: 404 });
  if ((store as typeof store & { site_type?: string }).site_type === "store")
    return NextResponse.json({ error: "This workspace is configured as an online store." }, { status: 400 });

  let input: Record<string, unknown>;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid website content." }, { status: 400 });
  }
  const content: Record<string, string> = {};
  for (const field of fields) {
    const value = input[field] == null ? "" : String(input[field]);
    const limit = field === "aboutBody" || field === "services" ? 2500 : field === "introduction" ? 500 : field === "headline" || field === "aboutTitle" ? 100 : 40;
    if (value.length > limit) return NextResponse.json({ error: `${field} is too long.` }, { status: 400 });
    content[field] = value.trim();
  }
  if (!content.headline || !content.introduction || !content.services)
    return NextResponse.json({ error: "Add a homepage headline and introduction." }, { status: 400 });

  const { error } = await supabase.from("stores").update({ website_content: content } as never).eq("id", storeId);
  if (error) return NextResponse.json({ error: "We could not save your website content." }, { status: 400 });
  return NextResponse.json({ success: true });
}
