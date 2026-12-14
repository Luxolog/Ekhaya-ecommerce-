import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function domainRecord(storeId: string, domainId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: store } = await supabase.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, response: NextResponse.json({ error: "Please sign in first." }, { status: 401 }) };
  if (!store || store.owner_user_id !== user.id) return { ok: false as const, response: NextResponse.json({ error: "Store not found or access denied." }, { status: 404 }) };
  const { data: domain, error } = await supabase.from("store_domains").select("id,domain,verification_status,ssl_status").eq("id", domainId).eq("store_id", storeId).maybeSingle();
  if (error || !domain) return { ok: false as const, response: NextResponse.json({ error: "Domain record not found." }, { status: 404 }) };
  if (domain.verification_status !== "verified" && domain.verification_status !== "active") return { ok: false as const, response: NextResponse.json({ error: "Verify domain ownership before activation." }, { status: 409 }) };
  return { ok: true as const, domain };
}

function vercelUrl(path: string) {
  const url = new URL("https://api.vercel.com" + path);
  url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID || "team_qv75Y71xEv7r4xjPQ2NohHtQ");
  return url;
}

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const body = await request.json().catch(() => null) as { domainId?: string } | null;
  if (!body?.domainId) return NextResponse.json({ error: "A domain record is required." }, { status: 400 });
  const supabase = await createClient();
  const result = await domainRecord(storeId, body.domainId, supabase);
  if (!result.ok) return result.response;
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID || "prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs";
  if (!token) return NextResponse.json({ error: "Custom-domain activation needs a Vercel API token. Add VERCEL_API_TOKEN to the Hub deployment environment." }, { status: 503 });

  const response = await fetch(vercelUrl("/v10/projects/" + encodeURIComponent(projectId) + "/domains"), {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ name: result.domain.domain }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({})) as { name?: string; error?: { message?: string } };
  if (!response.ok) {
    if (response.status !== 409) return NextResponse.json({ error: payload.error?.message || "Vercel could not attach this domain to the Hub project." }, { status: 502 });
    const existing = await fetch(vercelUrl("/v9/projects/" + encodeURIComponent(projectId) + "/domains/" + encodeURIComponent(result.domain.domain)), {
      headers: { Authorization: "Bearer " + token }, cache: "no-store",
    });
    if (!existing.ok) return NextResponse.json({ error: "This domain is already assigned elsewhere and could not be attached to the Hub project." }, { status: 409 });
  }
  const { error: updateError } = await supabase.from("store_domains").update({ ssl_status: "pending" }).eq("id", body.domainId).eq("store_id", storeId);
  if (updateError) return NextResponse.json({ error: "The domain was attached, but its status could not be saved." }, { status: 500 });
  return NextResponse.json({ success: true, domain: result.domain.domain, ssl_status: "pending", message: "The domain is attached to the Hub project. Add the DNS records shown in your Vercel domain settings; Vercel will provision HTTPS after DNS is correct." });
}

export async function GET(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const url = new URL(request.url);
  const domainId = url.searchParams.get("domainId") || "";
  const supabase = await createClient();
  const result = await domainRecord(storeId, domainId, supabase);
  if (!result.ok) return result.response;
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token) return NextResponse.json({ error: "Custom-domain activation needs a Vercel API token. Add VERCEL_API_TOKEN to the Hub deployment environment." }, { status: 503 });
  const projectId = process.env.VERCEL_PROJECT_ID || "prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs";

  const config = await fetch(vercelUrl("/v9/projects/" + encodeURIComponent(projectId) + "/domains/" + encodeURIComponent(result.domain.domain)), {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
  if (!config.ok) return NextResponse.json({ error: "Vercel has not confirmed this domain on the Hub project yet." }, { status: 409 });
  let sslActive = false;
  try {
    const httpsResponse = await fetch("https://" + result.domain.domain + "/", { method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(8000) });
    sslActive = httpsResponse.status > 0;
  } catch {
    sslActive = false;
  }
  if (sslActive) {
    await supabase.from("store_domains").update({ ssl_status: "active" }).eq("id", domainId).eq("store_id", storeId);
  }
  return NextResponse.json({ success: true, ssl_status: sslActive ? "active" : "pending", message: sslActive ? "HTTPS is responding successfully." : "Vercel has the domain, but HTTPS is not ready yet. Check DNS records and try again." });
}
