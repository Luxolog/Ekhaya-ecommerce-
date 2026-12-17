import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { StorefrontShell } from "@/components/storefront";
import PaymentAction from "./payment-action";
import { formatStorePrice } from "@/lib/storefront";

export default async function StorePaymentPage({ params }: { params: Promise<{ slug: string; orderId: string }> }) {
  const { slug, orderId } = await params;
  const admin = createAdminClient();
  const { data: store } = await admin.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();
  const { data: order } = await admin.from("orders").select("id,order_number,grand_total,currency,payment_status,payment_method,fulfilment_details").eq("id", orderId).eq("store_id", store.id).maybeSingle();
  if (!order) notFound();
  if (order.payment_status === "paid") return <StorefrontShell store={store}><section className="public-store-section checkout-page"><h1>Payment received</h1><p>Order #{order.order_number} has been paid.</p><Link href={`/s/${slug}`}>Continue shopping →</Link></section></StorefrontShell>;
  const { data: eftRows } = order.payment_method === "eft" && order.payment_status === "unpaid"
    ? await admin.rpc("get_order_eft_payment_details", {
        p_order_id: order.id,
        p_store_id: store.id,
      })
    : { data: null };
  const eft = Array.isArray(eftRows) ? eftRows[0] ?? null : eftRows;
  return <StorefrontShell store={store}><section className="public-store-section checkout-page">
    <span className="public-store-eyebrow">PAYMENT</span><h1>Complete order #{order.order_number}</h1>
    <div className="checkout-success-total">Amount due <strong>{formatStorePrice(Number(order.grand_total), order.currency)}</strong></div>
    {order.payment_method === "eft" && eft ? <div className="product-form-section"><h2>Pay by EFT</h2><p><strong>Account name:</strong> {eft.account_name}</p><p><strong>Bank:</strong> {eft.bank_name}</p><p><strong>Account number:</strong> {eft.account_number}</p>{eft.branch_code && <p><strong>Branch code:</strong> {eft.branch_code}</p>}<p><strong>Reference:</strong> Ekhaya order #{order.order_number}</p>{eft.payment_instructions && <p>{eft.payment_instructions}</p>}<p>Your order remains unpaid until the merchant confirms the cleared deposit.</p></div>
      : order.payment_method === "payfast" ? <PaymentAction orderId={order.id} />
      : <p>This order does not have a payment method assigned. Please contact the store.</p>}
  </section></StorefrontShell>;
}
