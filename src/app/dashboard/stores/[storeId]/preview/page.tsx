import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BusinessWebsite, ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct, PublicStore } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

export const dynamic = "force-dynamic";

export default async function StorePreviewPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("*").eq("owner_user_id", user.id).or(`id.eq.${storeId},slug.eq.${storeId}`).maybeSingle();
  if (!store) notFound();

  const [{ data: products }, { data: collections }, { data: images }] = await Promise.all([
    supabase.from("products").select("*").eq("store_id", store.id).order("name").limit(24),
    supabase.from("collections").select("*").eq("store_id", store.id).order("position"),
    supabase.from("product_images").select("*").eq("store_id", store.id).order("position"),
  ]);

  const actualStoreId = store.id as string;
  const previewBasePath = `/dashboard/stores/${actualStoreId}/preview`;
  const publicStore = store as unknown as PublicStore;
  const publicProducts = (products ?? []) as unknown as PublicProduct[];
  const imageByProduct = new Map<string, string>();
  for (const image of (images ?? []) as unknown as PublicImage[]) {
    if (!imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }
  const theme = getStoreTheme(store.storefront_theme_id);

  return (
    <main>
      <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
        <span><strong>Store preview</strong> · Only you can see this draft preview.</span>
        <Link href={`/dashboard/stores/${actualStoreId}`} style={{color:"#fff",fontWeight:700}}>← Back to dashboard</Link>
      </div>
      <StorefrontShell store={publicStore} previewBasePath={previewBasePath}>
        {store.site_type && store.site_type !== "store" ? <BusinessWebsite store={publicStore} /> : <>
          <StorefrontHero store={publicStore} previewBasePath={`/dashboard/stores/${storeId}/preview`} />
          {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">BROWSE BY CATEGORY</span><h2>Explore collections</h2></div></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`${previewBasePath}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section> : null}
          <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{theme.heroEyebrow ?? "YOUR CATALOGUE"}</span><h2>Products and services</h2></div></div>
            {publicProducts.length ? <div className="public-product-grid">{publicProducts.map(product=><ProductCard key={product.id} store={publicStore} product={product} imageUrl={imageByProduct.get(product.id)} hrefPrefix={previewBasePath}/>)}</div> : <div className="public-store-empty">Your products will appear here when you add them.</div>}
          </section>
        </>}
      </StorefrontShell>
    </main>
  );
}
