import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";\nimport type { Tables } from "@/types/database";
import { getStoreTheme } from "@/lib/store-themes";
import { getStorefrontContent } from "@/lib/storefront";

export default async function PublicStorePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { slug } = await params;
  const { q, category } = await searchParams;
  const searchQuery = q?.trim().slice(0, 100) ?? "";
  const selectedCategory = category?.trim().slice(0, 100) ?? "";
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();

  const isScentsStore = getStoreTheme(store.storefront_theme_id).id === "scents";
  // Supabase/PostgREST applies a configurable server row cap even without
  // an explicit .limit(). Page in stable batches so larger merchant catalogues
  // are not silently truncated before client-side search/category filtering.
  const pageSize = 1000;
  async function fetchAllProducts() {
    const rows: Awaited<ReturnType<typeof supabase.from<"storefront_products">>> = [] as never;
    const all: Tables<"storefront_collections">[] = [];
    for (let start = 0; ; start += pageSize) {
      const { data, error } = await supabase.from("storefront_products").select("*").eq("store_id", store.id).order("name").range(start, start + pageSize - 1);
      if (error) throw error;
      all.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }
    return all;
  }
  async function fetchAllCollections() {
    const all: PublicImage[] = [];
    for (let start = 0; ; start += pageSize) {
      const { data, error } = await supabase.from("storefront_collections").select("*").eq("store_id", store.id).order("position").range(start, start + pageSize - 1);
      if (error) throw error;
      all.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }
    return all;
  }
  async function fetchAllImages() {
    const all: Array<Record<string, unknown>> = [];
    for (let start = 0; ; start += pageSize) {
      const { data, error } = await supabase.from("storefront_product_images").select("*").eq("store_id", store.id).order("position").range(start, start + pageSize - 1);
      if (error) throw error;
      all.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }
    return all;
  }
  const [products, collections, images] = await Promise.all([fetchAllProducts(), fetchAllCollections(), fetchAllImages()]);

  const theme = getStoreTheme(store.storefront_theme_id);
  const storefrontContent = getStorefrontContent(store);
  const sectionLabels = theme.id === "driving"
    ? { browse: "LESSON CATEGORIES", collections: "Explore lesson packages", featured: "POPULAR LESSONS", products: "Driving lessons & learner resources" }
    : theme.id === "insurance"
      ? { browse: "COVER OPTIONS", collections: "Explore cover options", featured: "PROTECTION OPTIONS", products: "Explore available cover" }
      : theme.id === "household"
        ? { browse: "SHOP BY CATEGORY", collections: "Explore home collections", featured: "EVERYDAY FAVOURITES", products: "Household essentials" }
        : theme.id === "scents"
          ? { browse: "FIND YOUR SIGNATURE", collections: "Explore the scent collections", featured: "THE COLLECTION", products: "Signature fragrances & home scents" }
          : { browse: "BROWSE BY CATEGORY", collections: "Explore collections", featured: "CURATED FOR YOU", products: "Featured products" };

  const imageByProduct = new Map<string,string>();
  for (const image of (images ?? []) as PublicImage[]) {
    if (!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  }

  return (
    <StorefrontShell store={store}>
      {storefrontContent.announcement ? <div className="public-store-announcement" role="status">{storefrontContent.announcement}</div> : null}
      <StorefrontHero store={store}/>
      {storefrontContent.aboutText ? <section className="public-store-section public-store-about"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">ABOUT OUR BUSINESS</span><h2>{storefrontContent.aboutTitle || "Our story"}</h2></div></div><p>{storefrontContent.aboutText}</p></section> : null}
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className={`public-store-section${theme.id === "scents" ? " public-store-section-scents" : ""}`}><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {theme.id === "scents" ? <form className="public-scents-discovery" action={`/s/${slug}`} method="get"><label htmlFor="scents-search">Search fragrances and home scents</label><input id="scents-search" type="search" name="q" defaultValue={searchQuery} placeholder="Search by product, scent name or category" maxLength={100}/><button type="submit">Search</button></form> : null}{(() => {
          const catalogue = (products as PublicProduct[] | null) ?? [];
          const visibleProducts = catalogue.filter((product) =>
            (!searchQuery || [product.name, product.description, product.category].some((value) => value?.toLowerCase().includes(searchQuery.toLowerCase()))) &&
            (!selectedCategory || product.category?.toLowerCase() === selectedCategory.toLowerCase())
          );
          const categories = [...new Set(catalogue.map((product) => product.category).filter((value): value is string => Boolean(value)))].sort();
          return visibleProducts.length ? <>
            {theme.id === "scents" && categories.length > 0 ? <nav className="public-scents-categories" aria-label="Fragrance categories"><Link href={`/s/${slug}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`}>All</Link>{categories.map((item) => <Link key={item} href={`/s/${slug}?${searchQuery ? `q=${encodeURIComponent(searchQuery)}&` : ""}category=${encodeURIComponent(item)}`}>{item}</Link>)}</nav> : null}
            <div className="public-product-grid">{visibleProducts.map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>
          </> : <div className="public-store-empty">{searchQuery || selectedCategory ? "No products match your search or category. Try another term or browse all products." : "This store is getting its products ready. Please check back soon."}</div>;
        })()}
      </section>
    </StorefrontShell>
  );
}
