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
    // Verify ownership first, then register the domain on the shared Ekhaya Digital Vercel project.
    // Never expose the Vercel token to the merchant browser.
    const vercelToken = process.env.VERCEL_TOKEN;
    const vercelProjectId = process.env.VERCEL_PROJECT_ID;
    const vercelTeamId = process.env.VERCEL_TEAM_ID;
    if (!vercelToken || !vercelProjectId) {
      return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "TXT ownership verified. Platform domain connection is not configured yet; contact platform support before changing website DNS." });
    }
    const params = new URLSearchParams();
    if (vercelTeamId) params.set("teamId", vercelTeamId);
    const endpoint = `https://api.vercel.com/v10/projects/${encodeURIComponent(vercelProjectId)}/domains${params.size ? `?${params.toString()}` : ""}`;
    const connection = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${vercelToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: record.domain }),
      cache: "no-store",
    });
    const connectionBody = await connection.json().catch(() => ({}));
    if (!connection.ok && connection.status !== 409) {
      return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "Ownership verified, but the platform could not connect the domain to hosting yet. Do not change website DNS records.", provider_error: connectionBody?.error?.message || connectionBody?.message || "Vercel domain connection failed." }, { status: 202 });
    }
    const { error } = await supabase.from("store_domains").update({ verification_status: "verified", verified_at: new Date().toISOString() }).eq("id", record.id).eq("store_id", storeId);
    if (error) return NextResponse.json({ error: "DNS was found, but we could not save verification." }, { status: 500 });
    return NextResponse.json({ success: true, verification_status: "verified", routing_status: "connected", message: "TXT ownership verified and domain submitted to Ekhaya Digital hosting. Check the DNS instructions in Vercel before changing your registrar records; SSL and live routing still require provider validation." });
  } catch {
    return NextResponse.json({ error: "No DNS TXT record was found yet. Confirm the record and try again after DNS has propagated." }, { status: 422 });
  }
}
