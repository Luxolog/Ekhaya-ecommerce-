import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";

export default async function CheckoutConfirmation({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ order?: string; total?: string }> }) {
  const { slug } = await params; const query = await searchParams;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store || !query.order) notFound();
  return <StorefrontShell store={store}><section className="public-store-section" style={{ padding: "70px 20px", textAlign: "center" }}>
    <span className="public-store-eyebrow">ORDER RECEIVED</span><h1 style={{ font: "48px 'Playfair Display',serif" }}>Thank you for your order.</h1>
    <p>Your order number is <strong>#{query.order}</strong>.</p>
    <p>Total: <strong>{formatStorePrice(Number(query.total || 0), store.currency || "ZAR")}</strong></p>
    <p className="public-cart-note">Your order is awaiting payment. No payment has been taken yet.</p>
    <Link className="public-store-button" href={`/s/${slug}`}>Continue shopping</Link>
  </section></StorefrontShell>;
}
