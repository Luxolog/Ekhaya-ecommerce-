import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell, ProductCard } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string }>;
};

function categorySlug(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default async function CollectionsPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { category: selectedCategory } = await searchParams;
  const supabase = await createClient();
  const { data: publication } = await supabase.from("stores").select("id,status").eq("slug", slug).maybeSingle();
  if (!publication || publication.status !== "published") notFound();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("id", publication.id).maybeSingle();
  if (!store) notFound();

  const theme = getStoreTheme(store.storefront_theme_id);
  // Inganathi's Packages navigation should display the actual academy website,
  // not the generic ecommerce collection/category browser.
  if (slug === "inganathi-driving-academy") redirect(`/s/${slug}`);

  const [{ data: collections }, { data: products }, { data: images }] = await Promise.all([
    supabase.from("storefront_collections").select("*").eq("store_id", store.id ?? "").eq("is_published", true).order("position"),
    supabase.from("products").select("*").eq("store_id", store.id ?? "").eq("status", "published").order("name"),
    supabase.from("storefront_product_images").select("*").eq("store_id", store.id ?? "").order("position"),
  ]);

  const publishedProducts = (products ?? []) as unknown as PublicProduct[];
  const categoryNames = Array.from(new Set(publishedProducts
    .map((product) => product.category?.trim())
    .filter((category): category is string => Boolean(category))))
    .sort((a, b) => a.localeCompare(b));
  const activeCategory = categoryNames.find((name) => categorySlug(name) === selectedCategory) ?? null;
  const categoryProducts = activeCategory
    ? publishedProducts.filter((product) => product.category?.trim() === activeCategory)
    : publishedProducts;

  const imageByProduct = new Map<string, string>();
  for (const image of (images ?? []) as PublicImage[]) {
    if (image.product_id && image.storage_path && !imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  return <StorefrontShell store={store}>
    <section className="public-store-section">
      <div className="public-store-section-heading">
        <div><span className="public-store-eyebrow">DISCOVER THE STORE</span><h1>{activeCategory ?? "Collections & Categories"}</h1>
          <p>Choose a category to browse this merchant’s published products and listings.</p>
        </div>
      </div>

      {categoryNames.length ? <section aria-label="Browse product categories">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">SHOP BY CATEGORY</span><h2>Browse categories</h2></div></div>
        <div className="public-collection-grid">
          <Link className={`public-collection-card ${!activeCategory ? "active" : ""}`} href={`/s/${slug}/collections`}><h3>All listings</h3><p>Browse every published product and listing.</p></Link>
          {categoryNames.map((category) => <Link className="public-collection-card" href={`/s/${slug}/collections?category=${encodeURIComponent(categorySlug(category))}`} key={category}>
            <h3>{category}</h3><p>Browse {publishedProducts.filter((product) => product.category?.trim() === category).length} published listing(s).</p><span className="driving-card-link">VIEW CATEGORY ↗</span>
          </Link>)}
        </div>
      </section> : <div className="public-store-empty"><strong>Categories will appear here as the merchant adds products.</strong><p>Published products with a category are automatically grouped for customers to browse.</p></div>}

      {collections?.length ? <section className="public-store-section">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">CURATED BY THE MERCHANT</span><h2>Collections</h2></div></div>
        <div className="public-collection-grid">{collections.map((collection) => <Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug ?? collection.id}`} key={collection.id}><h3>{collection.name ?? "Collection"}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div>
      </section> : null}

      <section className="public-store-section">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">{activeCategory ? "CATEGORY LISTINGS" : "ALL CATEGORIES"}</span><h2>{activeCategory ? `Listings in ${activeCategory}` : "Published products & listings"}</h2></div></div>
        {categoryProducts.length ? <div className="public-product-grid">{categoryProducts.map((product) => <ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id ?? "")}/>)}</div> : <div className="public-store-empty">{activeCategory ? `No published listings in ${activeCategory} yet.` : "This store is getting its products ready. Please check back soon."}</div>}
      </section>
    </section>
  </StorefrontShell>;
}
