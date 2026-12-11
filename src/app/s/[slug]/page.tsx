import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildStoreMetadata, getStoreBaseUrl, storeJsonLd, type PublicStoreSeo } from "@/lib/store-seo";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: publicStore } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (publicStore) {
    const seo = (publicStore as typeof publicStore & { seo?: PublicStoreSeo }).seo;
    return buildStoreMetadata({ storeName: publicStore.name, storeSlug: slug, description: publicStore.description, seo });
  }
  const { data: previewStore } = await supabase.from("stores").select("id,name,slug,description,logo_url,favicon_url,currency,country_code,status,storefront_theme_id,storefront_appearance").eq("slug", slug).maybeSingle();
  if (!previewStore) return { title: "Store not found", robots: { index: false, follow: false } };
  const seo = (previewStore as typeof previewStore & { seo?: PublicStoreSeo }).seo;
  const metadata = buildStoreMetadata({ storeName: previewStore.name, storeSlug: slug, description: previewStore.description, seo });
  return { ...metadata, robots: { index: false, follow: false } };
}

export default async function PublicStorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: publicStore } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  const { data: previewStore } = publicStore ? { data: null } : await supabase.from("stores").select("id,name,slug,description,logo_url,favicon_url,currency,country_code,status,storefront_theme_id,storefront_appearance").eq("slug", slug).maybeSingle();
  const store = publicStore ?? previewStore;
  if (!store) notFound();

  const [{ data: products }, { data: collections }, { data: images }] = store.status === "published"
    ? await Promise.all([
        supabase.from("storefront_products").select("*").eq("store_id", store.id).order("name").limit(12),
        supabase.from("storefront_collections").select("*").eq("store_id", store.id).order("position"),
        supabase.from("storefront_product_images").select("*").eq("store_id", store.id).order("position"),
      ])
    : await Promise.all([
        supabase.from("products").select("id,store_id,name,slug,description,product_type,price,compare_at_price,category,is_taxable,weight_grams,status").eq("store_id", store.id).order("name").limit(12),
        supabase.from("collections").select("id,store_id,name,slug,description,position,is_published").eq("store_id", store.id).order("position"),
        supabase.from("product_images").select("id,product_id,store_id,storage_path,alt_text,position").eq("store_id", store.id).order("position"),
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

  const seo = (store as typeof store & { seo?: PublicStoreSeo }).seo;
  const structuredData = seo?.noindex === true ? null : storeJsonLd({
    name: store.name,
    description: seo?.description || store.description,
    url: getStoreBaseUrl(slug),
    logo: store.logo_url,
    currency: store.currency,
  });

  return (
    <StorefrontShell store={store as unknown as import("@/lib/storefront").PublicStore}>
      {structuredData ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} /> : null}
      {store.status !== "published" ? <div role="status" style={{ padding: "12px 20px", textAlign: "center", background: "#fff4d6", color: "#684b00", borderBottom: "1px solid #ead59b", fontSize: 14, fontWeight: 600 }}>Store preview · Only authorised store members can view this unpublished storefront. Customers cannot place orders until it is published.</div> : null}
      <StorefrontHero store={store as unknown as import("@/lib/storefront").PublicStore}/>
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(products as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store as unknown as import("@/lib/storefront").PublicStore} product={product as PublicProduct} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>
    </StorefrontShell>
  );
}
