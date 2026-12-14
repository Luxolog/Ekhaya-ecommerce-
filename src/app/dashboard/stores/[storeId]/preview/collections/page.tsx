import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";

export const dynamic = "force-dynamic";

export default async function PreviewCollectionsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!store) notFound();
  const { data: collections } = await supabase.from("collections").select("*").eq("store_id", storeId).order("position");
  const base = `/dashboard/stores/${storeId}/preview`;
  return <main>
    <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
      <span><strong>Store preview</strong> · Only you can see this draft preview.</span>
      <Link href={base} style={{color:"#fff",fontWeight:700}}>← Back to store</Link>
    </div>
    <StorefrontShell store={store as never} previewBasePath={base}>
      <section className="public-store-section" style={{paddingTop:55}}>
        <span className="public-store-eyebrow">DISCOVER THE STORE</span>
        <h1 style={{font:"48px 'Playfair Display',serif",margin:"12px 0 28px"}}>Collections</h1>
        {collections?.length ? <div className="public-collection-grid">{collections.map(collection=><Link className="public-collection-card" href={`${base}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description||"Explore this collection."}</p></Link>)}</div> : <div className="public-store-empty">No collections have been added yet.</div>}
      </section>
    </StorefrontShell>
  </main>;
}
