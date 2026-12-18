import { NextResponse } from "next/server";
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
  const { data: domain } = await supabase.from("store_domains").select("id,domain,verification_status,ssl_status")
    .eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (!domain) return NextResponse.json({ error: "Domain record not found." }, { status: 404 });

  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return NextResponse.json({ error: "Vercel status integration is not configured.", providerConfigured: false }, { status: 503 });
  const url = new URL(`https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domain.domain)}/config`);
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof result?.error?.message === "string" ? result.error.message : `Vercel returned HTTP ${response.status}.`;
    return NextResponse.json({ error: message, providerStatus: response.status }, { status: 502 });
  }
  const verified = Boolean(result?.configuredBy || result?.configured);
  const sslReady = Boolean(result?.cert?.issuedAt || result?.cert?.expiresAt) && !result?.misconfigured;
  return NextResponse.json({
    success: true,
    domain: domain.domain,
    provider: "vercel",
    providerVerified: verified,
    misconfigured: Boolean(result?.misconfigured),
    sslReady,
    sslStatus: sslReady ? "active" : "pending",
    providerConfig: result,
    dnsRecords: Array.isArray(result?.recommendedRecords) ? result.recommendedRecords : [],
    recommendedA: result?.recommendedIPv4 ?? result?.recommendedA ?? null,
    recommendedCNAME: result?.recommendedCNAME ?? result?.recommendedCname ?? null,
    note: sslReady ? "Provider reports domain configured and certificate present." : "Domain is attached; DNS/provider validation or certificate provisioning may still be pending.",
  });
}
