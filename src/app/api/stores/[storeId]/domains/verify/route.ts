import { NextResponse } from "next/server";
import { resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const body = await request.json().catch(() => null) as { domainId?: string } | null;
  if (!body?.domainId) return NextResponse.json({ error: "A domain record is required." }, { status: 400 });
  const { data: store } = await supabase.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  const { data: record } = await supabase.from("store_domains").select("id,domain,verification_token,verification_status").eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (!record) return NextResponse.json({ error: "Domain record not found." }, { status: 404 });
  try {
    const values = await resolveTxt(`_ekhaya-digital.${record.domain}`);
    const verified = values.flat().includes(record.verification_token);
    if (!verified) return NextResponse.json({ error: "We could not find the expected TXT value yet. Check the DNS host and value, allow time for DNS propagation, then try again." }, { status: 422 });
    const { error } = await supabase.from("store_domains").update({ verification_status: "verified", verified_at: new Date().toISOString() }).eq("id", record.id).eq("store_id", storeId);
    if (error) return NextResponse.json({ error: "DNS was found, but we could not save verification." }, { status: 500 });
    return NextResponse.json({ success: true, verification_status: "verified" });
  } catch {
    return NextResponse.json({ error: "No DNS TXT record was found yet. Confirm the record and try again after DNS has propagated." }, { status: 422 });
  }
}
