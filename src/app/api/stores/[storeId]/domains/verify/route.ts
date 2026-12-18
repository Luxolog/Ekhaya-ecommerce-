import { NextResponse } from "next/server";
import { resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";

type VercelDnsConfig = {
  configured?: boolean;
  misconfigured?: boolean;
  recommendedIPv4?: string[];
  recommendedCNAME?: string;
  recommendedIPv6?: string[];
  records?: Array<{ type?: string; name?: string; value?: string; ttl?: number }>;
};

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
    if (!values.flat().includes(record.verification_token)) {
      return NextResponse.json({ error: "The expected TXT record was not found yet. Check the host and value, allow DNS propagation, then retry." }, { status: 422 });
    }
  } catch {
    return NextResponse.json({ error: "TXT record not found yet. Confirm it with your domain DNS provider and retry after propagation." }, { status: 422 });
  }

  const vercelToken = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!vercelToken || !projectId) {
    return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "Domain ownership verified. Ekhaya Digital hosting connection is not configured; do not change website DNS yet." });
  }

  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  const headers = { Authorization: `Bearer ${vercelToken}`, "Content-Type": "application/json" };
  const projectDomainUrl = `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains${query}`;
  const connection = await fetch(projectDomainUrl, { method: "POST", headers, body: JSON.stringify({ name: record.domain }), cache: "no-store" });
  const connectionBody = await connection.json().catch(() => ({}));
  if (!connection.ok && connection.status !== 409) {
    return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "Ownership verified, but Ekhaya Digital could not attach this domain to hosting. Do not change website DNS.", provider_error: connectionBody?.error?.message || connectionBody?.message || "Vercel connection failed." }, { status: 202 });
  }

  // Ask Vercel for provider-generated DNS guidance; never invent or hardcode targets.
  const configUrl = `https://api.vercel.com/v6/domains/${encodeURIComponent(record.domain)}/config${query}`;
  const dnsResponse = await fetch(configUrl, { headers, cache: "no-store" });
  const dnsConfig = await dnsResponse.json().catch(() => ({})) as VercelDnsConfig;
  if (!dnsResponse.ok) {
    return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "Ownership verified and domain attached to Ekhaya Digital hosting, but Vercel has not returned DNS instructions. Do not change website DNS yet.", provider_error: (dnsConfig as any)?.error?.message || "DNS configuration lookup failed." }, { status: 202 });
  }

  const records = Array.isArray(dnsConfig.records) ? dnsConfig.records.filter(r => r.type && r.name && r.value) : [];
  if (!records.length) {
    if (dnsConfig.recommendedIPv4?.length) records.push(...dnsConfig.recommendedIPv4.map(value => ({ type: "A", name: "@", value })));
    if (dnsConfig.recommendedCNAME) records.push({ type: "CNAME", name: "www", value: dnsConfig.recommendedCNAME });
    if (dnsConfig.recommendedIPv6?.length) records.push(...dnsConfig.recommendedIPv6.map(value => ({ type: "AAAA", name: "@", value })));
  }

  const { error } = await supabase.from("store_domains").update({ verification_status: "verified", verified_at: new Date().toISOString() }).eq("id", record.id).eq("store_id", storeId);
  if (error) return NextResponse.json({ error: "TXT was found, but verification could not be saved." }, { status: 500 });

  return NextResponse.json({
    success: true,
    verification_status: "verified",
    routing_status: dnsConfig.configured ? "dns_configured" : "pending",
    ssl_status: dnsConfig.configured ? "provider_configured" : "pending",
    dns_configured: Boolean(dnsConfig.configured),
    dns_records: records,
    message: dnsConfig.configured
      ? "Vercel reports this domain's DNS configuration is correct. HTTPS and storefront routing still need a live hostname test before we mark the store live."
      : "Ownership verified and domain attached to Ekhaya Digital hosting. These DNS records are returned by Vercel for this domain. Update them at your registrar, then verify DNS again. Do not change MX/email records."
  });
}
