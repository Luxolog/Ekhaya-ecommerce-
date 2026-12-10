import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/api/platform/owner-merchants/v1";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

type DirectoryMerchant = {
  id: string;
  name: string;
  email: string | null;
  emailVerified: boolean;
  registeredAt: string;
  accountStatus: "active" | "suspended";
  lastActivityAt: string | null;
  plan: string;
  subscriptionStatus: string;
  subscriptionPeriodEnd: string | null;
};

type DirectoryPayload = {
  totalCount: number;
  page: number;
  pageSize: number;
  merchants: DirectoryMerchant[];
};

export async function GET(request: Request) {
  const secret = process.env.EKHAYA_OWNER_PORTAL_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });

  const requestUrl = new URL(request.url);
  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9-]{32,64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) return unauthorized();
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return unauthorized();

  const canonicalPath = `${API_PATH}${requestUrl.search}`;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${nonce}.GET.${canonicalPath}`).digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return unauthorized();

  const page = Math.max(1, Math.min(1_000_000, Number.parseInt(requestUrl.searchParams.get("page") ?? "1", 10) || 1));
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(requestUrl.searchParams.get("pageSize") ?? "25", 10) || 25));
  const search = (requestUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  const status = requestUrl.searchParams.get("status") ?? "";
  const plan = requestUrl.searchParams.get("plan") ?? "";
  const merchantId = requestUrl.searchParams.get("merchantId") ?? "";

  if (status && !["active", "suspended"].includes(status)) return NextResponse.json({ error: "Invalid account status filter." }, { status: 400 });
  if (plan && !["free", "growth", "business", "scale"].includes(plan)) return NextResponse.json({ error: "Invalid plan filter." }, { status: 400 });
  if (merchantId && !/^[0-9a-f-]{36}$/i.test(merchantId)) return NextResponse.json({ error: "Invalid merchant identifier." }, { status: 400 });

  try {
    const admin = createAdminClient();
    const now = new Date();
    const cleanup = await admin.from("owner_portal_api_nonces").delete().lt("expires_at", now.toISOString());
    if (cleanup.error) throw cleanup.error;
    const usedNonce = await admin.from("owner_portal_api_nonces").insert({
      nonce,
      expires_at: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
    });
    if (usedNonce.error?.code === "23505") return unauthorized();
    if (usedNonce.error) throw usedNonce.error;

    const directoryResult = await admin.rpc("owner_portal_merchant_page", {
      p_page: page,
      p_page_size: pageSize,
      p_search: search || null,
      p_status: status || null,
      p_plan: plan || null,
      p_merchant_id: merchantId || null,
    });
    if (directoryResult.error || !directoryResult.data) throw new Error("Merchant directory unavailable.");
    const directory = directoryResult.data as DirectoryPayload;
    if (!Array.isArray(directory.merchants)) throw new Error("Merchant directory response is invalid.");

    const profiles = directory.merchants;
    const merchantIds = profiles.map(profile => profile.id);
    const [storesResult, subscriptionsResult] = await Promise.all([
      merchantIds.length
        ? admin.from("stores").select("id,owner_user_id,name,slug,status,created_at").in("owner_user_id", merchantIds).order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      merchantIds.length
        ? admin.from("store_subscriptions").select("id,user_id,plan_code,status,billing_provider,current_period_start,current_period_end,cancel_at_period_end,created_at,updated_at").in("user_id", merchantIds).order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (storesResult.error || subscriptionsResult.error) throw new Error("Merchant store or subscription data unavailable.");

    const stores = storesResult.data ?? [];
    const storeIds = stores.map(store => store.id);
    const subscriptionIds = (subscriptionsResult.data ?? []).map(subscription => subscription.id);
    const [productsResult, domainsResult, paymentsResult, ownerActionsResult] = await Promise.all([
      storeIds.length
        ? admin.from("owner_portal_store_product_counts").select("store_id,product_count").in("store_id", storeIds)
        : Promise.resolve({ data: [], error: null }),
      storeIds.length
        ? admin.from("store_domains").select("store_id,domain,verification_status,ssl_status").in("store_id", storeIds)
        : Promise.resolve({ data: [], error: null }),
      subscriptionIds.length
        ? admin.from("platform_subscription_payments").select("id,subscription_id,provider,amount,currency,status,created_at,updated_at").in("subscription_id", subscriptionIds).order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      storeIds.length
        ? admin.from("owner_portal_admin_actions").select("target_id,action,created_at").eq("target_type", "store").eq("outcome", "success").in("action", ["store.unpublish", "store.restore"]).in("target_id", storeIds).order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (productsResult.error || domainsResult.error || paymentsResult.error || ownerActionsResult.error) {
      throw new Error("Merchant product, domain, payment or owner-action data unavailable.");
    }

    const productsByStore = new Map<string, number>();
    for (const product of productsResult.data ?? []) productsByStore.set(product.store_id, product.product_count);
    const domainsByStore = new Map<string, Array<{domain:string;verificationStatus:string;sslStatus:string}>>();
    for (const domain of domainsResult.data ?? []) {
      const current = domainsByStore.get(domain.store_id) ?? [];
      current.push({ domain: domain.domain, verificationStatus: domain.verification_status, sslStatus: domain.ssl_status });
      domainsByStore.set(domain.store_id, current);
    }
    const latestOwnerStoreAction = new Map<string, string>();
    for (const action of ownerActionsResult.data ?? []) {
      if (!latestOwnerStoreAction.has(action.target_id)) latestOwnerStoreAction.set(action.target_id, action.action);
    }
    const paymentsBySubscription = new Map<string, Array<{id:string;provider:string;amount:number;currency:string;status:string;createdAt:string;updatedAt:string}>>();
    for (const payment of paymentsResult.data ?? []) {
      const current = paymentsBySubscription.get(payment.subscription_id) ?? [];
      current.push({
        id: payment.id,
        provider: payment.provider,
        amount: Number(payment.amount),
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.created_at,
        updatedAt: payment.updated_at,
      });
      paymentsBySubscription.set(payment.subscription_id, current);
    }
    const storesByOwner = new Map<string, typeof stores>();
    for (const store of stores) {
      const current = storesByOwner.get(store.owner_user_id) ?? [];
      current.push(store);
      storesByOwner.set(store.owner_user_id, current);
    }
    type SubscriptionRow = {
      id: string;
      user_id: string;
      plan_code: string;
      status: string;
      billing_provider: string | null;
      current_period_start: string | null;
      current_period_end: string | null;
      cancel_at_period_end: boolean;
      created_at: string;
      updated_at: string;
    };
    const subscriptionsByUser = new Map<string, SubscriptionRow[]>();
    for (const subscription of (subscriptionsResult.data ?? []) as SubscriptionRow[]) {
      const current = subscriptionsByUser.get(subscription.user_id) ?? [];
      current.push(subscription);
      subscriptionsByUser.set(subscription.user_id, current);
    }

    const merchants = profiles.map(profile => ({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      emailVerified: profile.emailVerified,
      registeredAt: profile.registeredAt,
      accountStatus: profile.accountStatus,
      lastActivityAt: profile.lastActivityAt,
      plan: profile.plan,
      subscriptionStatus: profile.subscriptionStatus,
      subscriptionPeriodEnd: profile.subscriptionPeriodEnd,
      subscriptionHistory: (subscriptionsByUser.get(profile.id) ?? []).map(subscription => ({
        id: subscription.id,
        plan: subscription.plan_code,
        status: subscription.status,
        provider: subscription.billing_provider,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        createdAt: subscription.created_at,
        payments: paymentsBySubscription.get(subscription.id) ?? [],
      })),
      stores: (storesByOwner.get(profile.id) ?? []).map(store => ({
        id: store.id,
        name: store.name,
        slug: store.slug,
        status: store.status,
        createdAt: store.created_at,
        productCount: productsByStore.get(store.id) ?? 0,
        domains: domainsByStore.get(store.id) ?? [],
        canRestore: latestOwnerStoreAction.get(store.id) === "store.unpublish",
      })),
    }));

    return NextResponse.json({
      product: "ekhaya-hub",
      schemaVersion: 3,
      generatedAt: now.toISOString(),
      totalCount: directory.totalCount,
      page: directory.page,
      pageSize: directory.pageSize,
      truncated: false,
      merchants,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Hub merchant records are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
