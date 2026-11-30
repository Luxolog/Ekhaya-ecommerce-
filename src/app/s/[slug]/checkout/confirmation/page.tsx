import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";

export default async function CheckoutConfirmation({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ order_id?: string }> }) {
  const { slug } = await params;
  const query = await searchParams;
  const orderId = query.order_id;
  if (!orderId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) notFound();

  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();

  const { data: order, error } = await (supabase as any).rpc("get_storefront_order_confirmation", {
    p_store_slug: slug,
    p_order_id: orderId,
  });
  if (error || !order) notFound();

  const paid = order.payment_status === "paid";
  return <StorefrontShell store={store}><section className="public-store-section" style={{ padding: "70px 20px", textAlign: "center" }}>
    <span className="public-store-eyebrow">ORDER RECEIVED</span><h1 style={{ font: "48px 'Playfair Display',serif" }}>Thank you for your order.</h1>
    <p>Your order number is <strong>#{order.order_number}</strong>.</p>
    <p>Total: <strong>{formatStorePrice(Number(order.grand_total), order.currency || store.currency || "ZAR")}</strong></p>
    <p className="public-cart-note">{paid ? "Your payment has been confirmed." : "Your order is awaiting payment. No payment has been taken yet."}</p>
    <Link className="public-store-button" href={`/s/${slug}`}>Continue shopping</Link>
  </section></StorefrontShell>;
}
