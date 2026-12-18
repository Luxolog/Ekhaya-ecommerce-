import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VERCEL_API = "https://api.vercel.com";

function vercelConfig() {
  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!token || !projectId) return null;
  return { token, projectId, teamId };
}

function projectUrl(path: string, teamId?: string) {
  const url = new URL(path, VERCEL_API);
  if (teamId) url.searchParams.set("teamId", teamId);
  return url;
}

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null) as { domainId?: string } | null;
  if (!body?.domainId) return NextResponse.json({ error: "A domain record is required." }, { status: 400 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id,status").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  if (store.status !== "published") return NextResponse.json({ error: "Publish the storefront before attaching a custom domain." }, { status: 409 });

  const { data: domain } = await supabase.from("store_domains").select("id,domain,verification_status")
    .eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (!domain) return NextResponse.json({ error: "Domain record not found." }, { status: 404 });
  if (domain.verification_status !== "verified" && domain.verification_status !== "active") {
    return NextResponse.json({ error: "Verify domain ownership first. Hosting attachment is blocked until the TXT token is verified." }, { status: 409 });
  }

  const config = vercelConfig();
  if (!config) return NextResponse.json({
    error: "Hosting attachment is not configured. Set VERCEL_TOKEN and VERCEL_PROJECT_ID (and VERCEL_TEAM_ID if applicable) in the deployment environment, then retry.",
    providerConfigured: false,
  }, { status: 503 });

  const response = await fetch(projectUrl(`/v10/projects/${encodeURIComponent(config.projectId)}/domains`, config.teamId), {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name: domain.domain }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok && response.status !== 409) {
    const message = typeof result?.error?.message === "string" ? result.error.message : `Hosting provider returned HTTP ${response.status}.`;
    return NextResponse.json({ error: message, providerStatus: response.status }, { status: 502 });
  }
  return NextResponse.json({
    success: true,
    domain: domain.domain,
    attached: true,
    alreadyAttached: response.status === 409,
    provider: "vercel",
    note: "Domain is attached to the configured Vercel project. Check DNS configuration and provider domain status next; HTTPS becomes ready after provider validation and certificate issuance.",
    providerResponse: response.status === 409 ? "Already attached or existing domain record" : result,
  });
}
