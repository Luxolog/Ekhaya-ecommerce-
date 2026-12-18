import { NextResponse } from "next/server";
import { resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";

type DnsRecord = { type: string; name: string; value: string; ttl?: number };
type VercelDnsConfig = {
  configured?: boolean;
  misconfigured?: boolean;
  recommendedIPv4?: string[];
  recommendedCNAME?: string;
  recommendedIPv6?: string[];
  records?: Array<{ type?: string; name?: string; value?: string; ttl?: number }>;
  error?: { message?: string };
  message?: string;
};

function recordsFromConfig(config: VercelDnsConfig, domain: string): DnsRecord[] {
  const records = (config.records || []).filter((r): r is { type: string; name: string; value: string; ttl?: number } => Boolean(r.type && r.name && r.value))
    .map(r => ({ type: r.type, name: r.name, value: r.value, ...(r.ttl ? { ttl: r.ttl } : {}) }));
  if (records.length) return records;
  const fallback: DnsRecord[] = [];
  if (config.recommendedIPv4?.length) fallback.push(...config.recommendedIPv4.map(value => ({ type: "A", name: "@", value })));
  if (config.recommendedCNAME) fallback.push({ type: "CNAME", name: "www", value: config.recommendedCNAME });
  if (config.recommendedIPv6?.length) fallback.push(...config.recommendedIPv6.map(value => ({ type: "AAAA", name: "@", value })));
  return fallback;
}

async function attachToEkhayaVercel(domain: string, projectId: string, teamId: string | undefined, token: string) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const url = `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains${query}`;
  const attach = await fetch(url, { method: "POST", headers, body: JSON.stringify({ name: domain }), cache: "no-store" });
  const attachBody = await attach.json().catch(() => ({}));
  if (!attach.ok && attach.status !== 409) {
    return { ok: false, error: attachBody?.error?.message || attachBody?.message || "Vercel could not attach this domain to Ekhaya Digital." };
  }
  const configUrl = `https://api.vercel.com/v6/domains/${encodeURIComponent(domain)}/config${query}`;
  const configResponse = await fetch(configUrl, { headers, cache: "no-store" });
  const config = await configResponse.json().catch(() => ({})) as VercelDnsConfig;
  if (!configResponse.ok) return { ok: false, error: config.error?.message || config.message || "Vercel DNS configuration lookup failed." };
  return { ok: true, configured: Boolean(config.configured), records: recordsFromConfig(config, domain), config };
}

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
      return NextResponse.json({ error: "TXT ownership record not found yet. Confirm its host and value at your registrar, allow DNS propagation, then retry." }, { status: 422 });
    }
  } catch {
    return NextResponse.json({ error: "TXT ownership record not found yet. Confirm it at your registrar and retry after DNS propagation." }, { status: 422 });
  }

  const { error: saveVerificationError } = await supabase.from("store_domains")
    .update({ verification_status: "verified", verified_at: new Date().toISOString() })
    .eq("id", record.id).eq("store_id", storeId);
  if (saveVerificationError) return NextResponse.json({ error: "TXT was found, but ownership verification could not be saved." }, { status: 500 });

  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!token || !projectId) {
    return NextResponse.json({ success: true, verification_status: "verified", routing_status: "pending", message: "Domain ownership verified. Ekhaya Digital's hosting connection is not configured yet. Do not change website DNS." });
  }

  const apex = await attachToEkhayaVercel(record.domain, projectId, teamId, token);
  if (!apex.ok) {
    return NextResponse.json({
      success: true, verification_status: "verified", routing_status: "hosting_conflict",
      message: "Ownership is verified, but Ekhaya Digital could not attach the domain to its shared hosting project. The platform administrator must resolve any existing Vercel project assignment. Do not change website DNS.",
      provider_error: apex.error
    }, { status: 202 });
  }

  const wwwDomain = `www.${record.domain}`;
  const www = await attachToEkhayaVercel(wwwDomain, projectId, teamId, token);
  const dnsRecords = [...(apex.records ?? [])];
  if (www.ok) dnsRecords.push(...(www.records ?? []));
  const uniqueRecords = dnsRecords.filter((r, i, all) => all.findIndex(x => x.type === r.type && x.name === r.name && x.value === r.value) === i);

  const configured = apex.configured && www.ok && www.configured;
  return NextResponse.json({
    success: true,
    verification_status: "verified",
    routing_status: configured ? "dns_configured" : www.ok ? "dns_pending" : "www_hosting_pending",
    ssl_status: configured ? "provider_configured" : "pending",
    dns_configured: configured,
    dns_records: uniqueRecords,
    www_domain: wwwDomain,
    www_attached: www.ok,
    message: configured
      ? "Vercel reports apex and www DNS configuration is correct. Ekhaya Digital must still confirm hostname-to-merchant storefront routing and HTTPS before marking the site live."
      : www.ok
        ? "Ownership verified; apex and www are attached to Ekhaya Digital. Add the exact DNS records returned by Vercel below at your registrar, leaving MX/email records unchanged, then check again."
        : "Ownership verified and apex attached to Ekhaya Digital. The www hostname could not be attached yet; Ekhaya Digital administration must resolve that before giving complete DNS instructions. Do not change website DNS."
  });
}
