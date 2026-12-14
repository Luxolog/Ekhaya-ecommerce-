import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import PreviewCheckoutClient from "./preview-checkout-client";

export const dynamic = "force-dynamic";

export default async function PreviewCheckoutPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("*").eq("owner_user_id", user.id).or(`id.eq.${storeId},slug.eq.${storeId}`).maybeSingle();
  if (!store) notFound();
  const previewBasePath = `/dashboard/stores/${store.id}/preview`;
  return <main>
    <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
      <span><strong>Store preview</strong> · Test checkout only; no real payment will be taken.</span>
      <a href={`${previewBasePath}/cart`} style={{color:"#fff",fontWeight:700}}>← Back to shopping bag</a>
    </div>
    <StorefrontShell store={store as never} previewBasePath={previewBasePath}>
      <section className="public-store-section" style={{paddingTop:50}}>
        <span className="public-store-eyebrow">SECURE CHECKOUT PREVIEW</span>
        <h1 className="checkout-title">Checkout</h1>
        <p className="checkout-intro">Review the payment step before publishing your store.</p>
        <PreviewCheckoutClient storeSlug={store.slug} currency={store.currency} previewBasePath={previewBasePath}/>
      </section>
    </StorefrontShell>
  </main>;
}
