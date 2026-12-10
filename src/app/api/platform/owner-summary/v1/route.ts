import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/api/platform/owner-summary/v1";
const subscriptionStatuses = ["active", "trialing", "pending", "past_due", "expired", "cancelled"] as const;
const planCodes = ["free", "growth", "business", "scale"] as const;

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
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9-]{32,64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) return unauthorized();

  const timestampSeconds = Number(timestamp);
  if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) >= 300) return unauthorized();

  const expected = createHmac("sha256", secret).update(`${timestamp}.${nonce}.GET.${API_PATH}`).digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return unauthorized();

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

    const [baseResults, statusResults, planResults, operationalSummaryResult] = await Promise.all([
      Promise.all([
        admin.from("profiles").select("id", { count: "exact", head: true }).eq("platform_role", "merchant").gte("created_at", todayStart),
        admin.from("stores").select("id", { count: "exact", head: true }),
        admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "published"),
        admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "draft"),
        admin.from("stores").select("id", { count: "exact", head: true }).eq("status", "suspended"),
        admin.from("products").select("id", { count: "exact", head: true }),
        admin.from("store_enquiries").select("id", { count: "exact", head: true }),
      ]),
      Promise.all(subscriptionStatuses.map(status =>
        admin.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", status)
      )),
      Promise.all(planCodes.map(plan =>
        admin.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("plan_code", plan)
      )),
      admin.rpc("owner_portal_operational_summary"),
    ]);

    if ([...baseResults, ...statusResults, ...planResults].some(result => result.error) || operationalSummaryResult.error || !operationalSummaryResult.data) {
      throw new Error("Could not build the Hub owner summary.");
    }

    const [
      registrationsToday, stores, publishedStores, draftStores,
      suspendedStores, products, enquiries,
    ] = baseResults;
    const operationalSummary = operationalSummaryResult.data as {
      merchantCounts: { total: number; verified: number; unverified: number; active: number; suspended: number };
      subscriptionPayments: { succeededCount: number; pendingCount: number; failedCount: number; confirmedRevenueZar: number };
    };
    const subscriptionCounts = {
      active: statusResults[0].count ?? 0,
      trialing: statusResults[1].count ?? 0,
      pending: statusResults[2].count ?? 0,
      pastDue: statusResults[3].count ?? 0,
      expired: statusResults[4].count ?? 0,
      cancelled: statusResults[5].count ?? 0,
    };
    const planDistribution = Object.fromEntries(
      planCodes.map((plan, index) => [plan, planResults[index].count ?? 0]),
    );

    return NextResponse.json({
      product: "ekhaya-hub",
      schemaVersion: 2,
      generatedAt: now.toISOString(),
      health: "healthy",
      summary: {
        merchantCount: operationalSummary.merchantCounts.total,
        verifiedMerchantCount: operationalSummary.merchantCounts.verified,
        unverifiedMerchantCount: operationalSummary.merchantCounts.unverified,
        activeMerchantCount: operationalSummary.merchantCounts.active,
        suspendedMerchantCount: operationalSummary.merchantCounts.suspended,
        subscriptionPayments: operationalSummary.subscriptionPayments,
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
