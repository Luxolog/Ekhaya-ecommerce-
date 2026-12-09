import { NextResponse } from "next/server";
import { resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function lookupTxt(host: string): Promise<string[]> {
  try {
    const records = await resolveTxt(host);
    return records.map((chunks) => chunks.join(""));
  } catch {
    // Some serverless DNS resolvers fail or lag. Retry against Cloudflare DNS-over-HTTPS.
    const response = await fetch(
      "https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(host) + "&type=TXT",
      { headers: { accept: "application/dns-json" }, cache: "no-store", signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) throw new Error("DNS lookup service is temporarily unavailable.");
    const payload = await response.json() as { Answer?: Array<{ type?: number; data?: string }> };
    return (payload.Answer ?? [])
      .filter((answer) => answer.type === 16 && typeof answer.data === "string")
      .map((answer) => (answer.data ?? "").replace(/^"|"$/g, "").replace(/"\s+"/g, ""));
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null) as { domainId?: string } | null;
  if (!body?.domainId) return NextResponse.json({ error: "A domain record is required." }, { status: 400 });

  const { data: store } = await supabase.from("stores")
    .select("id,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) {
    return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  }

  const { data: record, error: recordError } = await supabase.from("store_domains")
    .select("id,domain,verification_token,verification_status")
    .eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (recordError || !record) return NextResponse.json({ error: "Domain record not found." }, { status: 404 });
  if (record.verification_status === "verified" || record.verification_status === "active") {
    return NextResponse.json({ success: true, verification_status: record.verification_status, alreadyVerified: true });
  }

  const host = "_ekhaya-hub." + record.domain;
  const expected = record.verification_token;
  try {
    const values = await lookupTxt(host);
    const verified = values.some((value) => value.trim() === expected);
    if (!verified) {
      return NextResponse.json({
        success: false,
        error: "The DNS TXT record was reached, but its value does not match this store's verification token. Check that the Host is _ekhaya-hub and the Value is copied exactly.",
        checkedHost: host,
      }, { status: 422 });
    }

    const { error: updateError } = await supabase.from("store_domains")
      .update({ verification_status: "verified", verified_at: new Date().toISOString() })
      .eq("id", record.id).eq("store_id", storeId);
    if (updateError) return NextResponse.json({ error: "DNS was found, but verification could not be saved. Please retry." }, { status: 500 });

    return NextResponse.json({
      success: true,
      verification_status: "verified",
      note: "Domain ownership verified. DNS routing and HTTPS activation are separate steps.",
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "DNS lookup failed. Please retry.",
      checkedHost: host,
    }, { status: 503 });
  }
}
