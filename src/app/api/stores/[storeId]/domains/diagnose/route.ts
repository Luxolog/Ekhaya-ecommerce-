import { NextResponse } from "next/server";
import { resolve4, resolveCname, resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";

type Check = { label: string; status: "pass" | "fail" | "unknown"; detail: string };

async function lookup<T>(fn: () => Promise<T>): Promise<T | null> {
  try { return await fn(); } catch { return null; }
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

  const { data: domain } = await supabase.from("store_domains")
    .select("id,domain,verification_token,verification_status,ssl_status")
    .eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (!domain) return NextResponse.json({ error: "Domain record not found." }, { status: 404 });

  const root = domain.domain;
  const www = `www.${root}`;
  const [txt, rootA, wwwCname, wwwA] = await Promise.all([
    lookup(() => resolveTxt(`_ekhaya-hub.${root}`)),
    lookup(() => resolve4(root)),
    lookup(() => resolveCname(www)),
    lookup(() => resolve4(www)),
  ]);
  const txtValues = txt?.flat() ?? [];
  const checks: Check[] = [
    { label: "Ownership TXT", status: txtValues.includes(domain.verification_token) ? "pass" : "fail", detail: txtValues.includes(domain.verification_token) ? "Expected verification token is published." : `TXT record _ekhaya-hub.${root} is missing or its value does not match.` },
    { label: "Root domain DNS", status: rootA?.length ? "pass" : "fail", detail: rootA?.length ? `Root domain resolves to: ${rootA.join(", ")}` : "No IPv4 A record found for the root domain." },
    { label: "www DNS", status: wwwCname?.length || wwwA?.length ? "pass" : "fail", detail: wwwCname?.length ? `www points to: ${wwwCname.join(", ")}` : wwwA?.length ? `www resolves to: ${wwwA.join(", ")}` : "No CNAME or IPv4 A record found for www." },
    { label: "Hub routing", status: domain.verification_status === "verified" ? "unknown" : "fail", detail: domain.verification_status === "verified" ? "Ownership is verified; hosting-side routing target and domain attachment still need confirmation." : "Verify ownership before routing this domain to the storefront." },
    { label: "HTTPS / SSL", status: domain.ssl_status === "active" ? "pass" : "unknown", detail: domain.ssl_status === "active" ? "Platform reports SSL active." : "SSL is not reported active yet. DNS checks alone cannot issue a certificate." },
  ];

  return NextResponse.json({ domain: root, checks, dns: { rootA: rootA ?? [], wwwCname: wwwCname ?? [], wwwA: wwwA ?? [] }, routingTargetConfigured: Boolean(process.env.CUSTOM_DOMAIN_TARGET), routingTarget: process.env.CUSTOM_DOMAIN_TARGET || null });
}
