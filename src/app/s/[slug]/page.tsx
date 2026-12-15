import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import { buildStoreMetadata, getStoreBaseUrl, storeJsonLd } from "@/lib/store-seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) return { title: "Store not found" };
  return buildStoreMetadata({ storeName: store.name, storeSlug: slug, description: store.description });
}

export default async function PublicStorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();
  const [{ data: products }, { data: collections }, { data: images }] = await Promise.all([
    supabase.from("storefront_products").select("*").eq("store_id", store.id).order("name").limit(12),
    supabase.from("storefront_collections").select("*").eq("store_id", store.id).order("position"),
    supabase.from("storefront_product_images").select("*").eq("store_id", store.id).order("position"),
  ]);
  const theme = getStoreTheme(store.storefront_theme_id);
  const sectionLabels = theme.id === "driving"
    ? { browse: "LESSON CATEGORIES", collections: "Explore lesson packages", featured: "POPULAR LESSONS", products: "Driving lessons & learner resources" }
    : theme.id === "insurance"
      ? { browse: "COVER OPTIONS", collections: "Explore cover options", featured: "PROTECTION OPTIONS", products: "Explore available cover" }
      : theme.id === "household"
        ? { browse: "SHOP BY CATEGORY", collections: "Explore home collections", featured: "EVERYDAY FAVOURITES", products: "Household essentials" }
        : { browse: "BROWSE BY CATEGORY", collections: "Explore collections", featured: "CURATED FOR YOU", products: "Featured products" };
  const imageByProduct = new Map<string,string>();
  for (const image of (images ?? []) as PublicImage[]) {
    if (!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  }
  const structuredData = storeJsonLd({ name: store.name, description: store.description, url: getStoreBaseUrl(slug), logo: store.logo_url, currency: store.currency });
  return (
    <StorefrontShell store={store}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <StorefrontHero store={store}/>
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(products as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>
    </StorefrontShell>
  );
}
