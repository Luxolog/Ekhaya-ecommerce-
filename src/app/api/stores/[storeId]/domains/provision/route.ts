import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { data: store } = await supabase.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });

  const body = await _request.json().catch(() => null) as { domainId?: string } | null;
  if (!body?.domainId) return NextResponse.json({ error: "A domain record is required." }, { status: 400 });
  const { data: domain } = await supabase.from("store_domains").select("id,domain,verification_status,verification_token").eq("id", body.domainId).eq("store_id", storeId).maybeSingle();
  if (!domain || domain.verification_status !== "verified") return NextResponse.json({ error: "Verify DNS ownership before provisioning this domain." }, { status: 409 });

  const apiKey = process.env.RENDER_API_KEY;
  const serviceId = process.env.RENDER_SERVICE_ID;
  const renderHost = process.env.RENDER_SERVICE_HOST || "ekhaya-digital-preview.onrender.com";
  if (!apiKey || !serviceId) return NextResponse.json({ error: "Hosting integration is not configured yet. Ekhaya Digital support must add the Render API key and service ID securely." }, { status: 503 });

  const response = await fetch(`https://api.render.com/v1/services/${encodeURIComponent(serviceId)}/custom-domains`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name: domain.domain }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok && response.status !== 409) {
    return NextResponse.json({ error: typeof result.message === "string" ? result.message : "Render could not add this custom domain. Please retry or contact support." }, { status: response.status });
  }

  const { error: statusError } = await supabase.from("store_domains").update({ ssl_status: "pending" }).eq("id", domain.id).eq("store_id", storeId);
  if (statusError) return NextResponse.json({ error: "Render accepted the domain, but Ekhaya Digital could not save its hosting status. Refresh and retry or contact support." }, { status: 500 });
  return NextResponse.json({
    success: true,
    domain: domain.domain,
    dns: [
      { type: "A", host: "@", value: "216.24.57.1" },
      { type: "CNAME", host: "www", value: renderHost },
    ],
    status: "dns_pending",
    message: "Domain has been registered with Render. Keep the Ekhaya Digital ownership TXT record in place. Add the A record for the root domain and the www CNAME shown below, remove conflicting AAAA or duplicate routing records, then verify the domain in Render. Render provisions HTTPS after DNS verification succeeds.",
  });
}
