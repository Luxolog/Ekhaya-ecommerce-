import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import CartClient from "@/app/s/[slug]/cart/cart-client";

export const dynamic = "force-dynamic";

export default async function PreviewCartPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!store) notFound();
  const previewBasePath = `/dashboard/stores/${storeId}/preview`;
  return <main>
    <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
      <span><strong>Store preview</strong> · Checkout is disabled until publishing.</span>
      <a href={previewBasePath} style={{color:"#fff",fontWeight:700}}>← Back to store</a>
    </div>
    <StorefrontShell store={store as never} previewBasePath={previewBasePath}>
      <section className="public-store-section" style={{paddingTop:50}}>
        <span className="public-store-eyebrow">YOUR SHOPPING BAG</span>
        <h1 style={{font:"48px 'Playfair Display',serif",margin:"12px 0 25px"}}>Shopping bag</h1>
        <CartClient storeSlug={store.slug} currency={store.currency} isFree={false} previewMode previewBasePath={previewBasePath}/>
      </section>
    </StorefrontShell>
  </main>;
}
