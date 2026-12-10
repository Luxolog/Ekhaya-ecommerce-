import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/api/platform/owner-summary/v1";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

function saDayStart(now: Date) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(now);
  return new Date(`${date}T00:00:00+02:00`).toISOString();
}

export async function GET(request: Request) {
  const secret = process.env.EKHAYA_OWNER_PORTAL_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9-]{32,64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return unauthorized();
  }

  const timestampSeconds = Number(timestamp);
  if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) >= 300) {
    return unauthorized();
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.GET.${API_PATH}`)
    .digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return unauthorized();
  }

  try {
    const admin = createAdminClient();
    const now = new Date();
    const todayStart = saDayStart(now);

    const cleanup = await admin.from("owner_portal_api_nonces").delete().lt("expires_at", now.toISOString());
    if (cleanup.error) throw cleanup.error;

    const nonceResult = await admin.from("owner_portal_api_nonces").insert({
      nonce,
      expires_at: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
    });
    if (nonceResult.error?.code === "23505") return unauthorized();
    if (nonceResult.error) throw nonceResult.error;

    const [
      merchants, registrationsToday, stores, publishedStores, draftStores, suspendedStores,
      subscriptions, products, enquiries,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("platform_role", "merchant"),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("platform_role", "merchant").gte("created_at", todayStart),
      admin.from("stores").select("id", { count: "exact", head: true }),
      admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "published"),
      admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "draft"),
      admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "suspended"),
      admin.from("store_subscriptions").select("status,plan_code"),
      admin.from("products").select("id", { count: "exact", head: true }),
      admin.from("store_enquiries").select("id", { count: "exact", head: true }),
    ]);

    const results = [merchants, registrationsToday, stores, publishedStores, draftStores, suspendedStores, subscriptions, products, enquiries];
    if (results.some(result => result.error)) throw new Error("Could not build the Hub owner summary.");

    const subscriptionRows = subscriptions.data ?? [];
    const subscriptionCounts = {
      active: subscriptionRows.filter(row => row.status === "active").length,
      trialing: subscriptionRows.filter(row => row.status === "trialing").length,
      pending: subscriptionRows.filter(row => row.status === "pending").length,
      pastDue: subscriptionRows.filter(row => row.status === "past_due").length,
      expired: subscriptionRows.filter(row => row.status === "expired").length,
      cancelled: subscriptionRows.filter(row => row.status === "cancelled").length,
    };
    const planDistribution = Object.fromEntries(
      [...new Set(subscriptionRows.map(row => row.plan_code))].map(plan => [
        plan,
        subscriptionRows.filter(row => row.plan_code === plan).length,
      ]),
    );

    return NextResponse.json({
      product: "ekhaya-hub",
      schemaVersion: 1,
      generatedAt: now.toISOString(),
      health: "healthy",
      summary: {
        merchantCount: merchants.count ?? 0,
        registrationsToday: registrationsToday.count ?? 0,
        storeCount: stores.count ?? 0,
        publishedStoreCount: publishedStores.count ?? 0,
        draftStoreCount: draftStores.count ?? 0,
        suspendedStoreCount: suspendedStores.count ?? 0,
        subscriptionCounts,
        planDistribution,
        productCount: products.count ?? 0,
        customerEnquiryCount: enquiries.count ?? 0,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Hub owner summary is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
