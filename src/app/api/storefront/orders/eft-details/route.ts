import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { orderId?: unknown; checkoutToken?: unknown } | null;
  if (!body || typeof body.orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.orderId) ||
      typeof body.checkoutToken !== "string" || !/^[0-9a-f]{64}$/.test(body.checkoutToken)) {
    return NextResponse.json({ error: "Invalid order authorisation." }, { status: 400 });
  }

  const admin = createAdminClient();
  const tokenHash = createHash("sha256").update(body.checkoutToken).digest("hex");
  const { data: capability } = await admin.from("order_checkout_tokens")
    .select("order_id")
    .eq("order_id", body.orderId)
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!capability) return NextResponse.json({ error: "This checkout session is invalid or has expired." }, { status: 403 });

  const { data: order } = await admin.from("orders")
    .select("id,store_id,payment_status,status")
    .eq("id", body.orderId)
    .maybeSingle();
  if (!order || order.payment_status !== "unpaid" || order.status !== "pending") {
    return NextResponse.json({ error: "This order is not eligible for EFT instructions." }, { status: 409 });
  }

  const { data: store } = await admin.from("stores")
    .select("settings,storefront_appearance")
    .eq("id", order.store_id)
    .maybeSingle();
  const appearance = store?.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance)
    ? store.storefront_appearance as Record<string, unknown> : {};
  if (appearance.eft_enabled !== true) {
    return NextResponse.json({ error: "This store is not currently accepting EFT payments." }, { status: 409 });
  }

  const settings = store?.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
    ? store.settings as Record<string, unknown> : {};
  const payment = settings.payment && typeof settings.payment === "object" && !Array.isArray(settings.payment)
    ? settings.payment as Record<string, unknown> : {};
  const eft = payment.eft && typeof payment.eft === "object" && !Array.isArray(payment.eft)
    ? payment.eft as Record<string, unknown> : {};
  const bankName = typeof eft.bank_name === "string" ? eft.bank_name : "";
  const accountName = typeof eft.account_name === "string" ? eft.account_name : "";
  const accountNumber = typeof eft.account_number === "string" ? eft.account_number : "";
  const accountType = typeof eft.account_type === "string" ? eft.account_type : "";
  if (!bankName || !accountName || !accountNumber || !accountType) {
    return NextResponse.json({ error: "The merchant has not completed EFT bank details. Contact the store for payment instructions." }, { status: 409 });
  }

  const proofToken = randomBytes(32).toString("hex");
  const proofTokenHash = createHash("sha256").update(proofToken).digest("hex");
  const { error: tokenError } = await admin.from("eft_proof_tokens").upsert({
    order_id: order.id, token_hash: proofTokenHash,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  }, { onConflict: "order_id" });
  if (tokenError) return NextResponse.json({ error: "Unable to prepare secure proof submission. Contact the store." }, { status: 500 });

  return NextResponse.json({
    proof_token: proofToken,
    bank_name: bankName,
    account_name: accountName,
    account_number: accountNumber,
    account_type: accountType,
    branch_code: typeof eft.branch_code === "string" ? eft.branch_code : "",
    reference: typeof eft.reference === "string" && eft.reference ? eft.reference : "Use your order number as payment reference",
    instructions: typeof eft.instructions === "string" ? eft.instructions : "",
  }, { headers: { "Cache-Control": "no-store, private" } });
}
