import { NextResponse } from "next/server";
import { authorizeOwnerPortalGet } from "@/lib/owner-portal-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await authorizeOwnerPortalGet(request);
  if (denied) return denied;

  try {
    const db = createAdminClient();
    const [
      merchants, stores, published, drafts, suspended, products,
      activeSubs, trialingSubs, pastDueSubs, cancelledSubs, expiredSubs,
      planRows, ordersPaid, ordersPending, ordersFailed,
    ] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }).eq("platform_role", "merchant"),
      db.from("stores").select("id", { count: "exact", head: true }),
      db.from("stores").select("id", { count: "exact", head: true }).eq("status", "published"),
      db.from("stores").select("id", { count: "exact", head: true }).eq("status", "draft"),
      db.from("stores").select("id", { count: "exact", head: true }).eq("status", "suspended"),
      db.from("products").select("id", { count: "exact", head: true }),
      db.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      db.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", "trialing"),
      db.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", "past_due"),
      db.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", "cancelled"),
      db.from("store_subscriptions").select("id", { count: "exact", head: true }).eq("status", "expired"),
      db.from("store_subscriptions").select("plan_code,status"),
      db.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "paid"),
      db.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "pending"),
      db.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "failed"),
    ]);

    const results = [merchants, stores, published, drafts, suspended, products, activeSubs, trialingSubs,
      pastDueSubs, cancelledSubs, expiredSubs, planRows, ordersPaid, ordersPending, ordersFailed];
    if (results.some((result) => result.error)) {
      return NextResponse.json({ error: "Hub owner summary could not be assembled from the source database." }, { status: 503 });
    }

    const planDistribution: Record<string, number> = {};
    for (const row of planRows.data ?? []) {
      planDistribution[row.plan_code] = (planDistribution[row.plan_code] ?? 0) + 1;
    }

    return NextResponse.json({
      product: "ekhaya-hub",
      generatedAt: new Date().toISOString(),
      health: "healthy",
      summary: {
        merchantCount: merchants.count ?? 0,
        registrationsToday: null,
        storeCount: stores.count ?? 0,
        publishedStoreCount: published.count ?? 0,
        draftStoreCount: drafts.count ?? 0,
        suspendedStoreCount: suspended.count ?? 0,
        subscriptionCounts: {
          active: activeSubs.count ?? 0,
          trialing: trialingSubs.count ?? 0,
          pending: 0,
          pastDue: pastDueSubs.count ?? 0,
          expired: expiredSubs.count ?? 0,
          cancelled: cancelledSubs.count ?? 0,
        },
        planDistribution,
        productCount: products.count ?? 0,
        customerEnquiryCount: null,
        orderPaymentSummary: {
          paidOrders: ordersPaid.count ?? 0,
          pendingOrders: ordersPending.count ?? 0,
          failedOrders: ordersFailed.count ?? 0,
        },
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Hub owner summary is temporarily unavailable." }, { status: 503 });
  }
}
