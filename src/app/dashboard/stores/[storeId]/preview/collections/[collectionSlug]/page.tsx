import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function PreviewCollectionPage({ params }: { params: Promise<{ storeId: string; collectionSlug: string }> }) {
  const { storeId, collectionSlug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!store) notFound();
  const { data: collection } = await supabase.from("collections").select("*").eq("store_id", storeId).eq("slug", collectionSlug).maybeSingle();
  if (!collection) notFound();
  const { data: links } = await supabase.from("collection_products").select("product_id,position").eq("collection_id", collection.id).order("position");
  const ids = (links ?? []).map(link => link.product_id);
  const [{ data: products }, { data: images }] = await Promise.all([
    ids.length ? supabase.from("products").select("*").eq("store_id",storeId).in("id",ids) : Promise.resolve({data:[]}),
    ids.length ? supabase.from("product_images").select("*").eq("store_id",storeId).in("product_id",ids).order("position") : Promise.resolve({data:[]}),
  ]);
  const productRows = (products ?? []) as unknown as PublicProduct[];
  const imageRows = (images ?? []) as unknown as PublicImage[];
  const imageMap = new Map<string,string>();
  for (const image of imageRows) if (!imageMap.has(image.product_id)) imageMap.set(image.product_id,supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  const ordered = (links ?? []).map(link => productRows.find(product=>product.id===link.product_id)).filter((product): product is PublicProduct=>Boolean(product));
  const base = `/dashboard/stores/${storeId}/preview`;
  return <main>
    <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
      <span><strong>Store preview</strong> · Only you can see this draft preview.</span>
      <Link href={base} style={{color:"#fff",fontWeight:700}}>← Back to store</Link>
    </div>
    <StorefrontShell store={store as never} previewBasePath={base}>
      <section className="public-store-section" style={{paddingTop:50}}>
        <span className="public-store-eyebrow">COLLECTION</span>
        <h1 style={{font:"48px 'Playfair Display',serif",margin:"12px 0"}}>{collection.name}</h1>
        {collection.description?<p className="public-product-description">{collection.description}</p>:null}
        {ordered.length?<div className="public-product-grid">{ordered.map(product=><ProductCard key={product.id} store={store as never} product={product} imageUrl={imageMap.get(product.id)} hrefPrefix={base}/>)}</div>:<div className="public-store-empty">There are no products in this collection yet.</div>}
      </section>
    </StorefrontShell>
  </main>;
}
