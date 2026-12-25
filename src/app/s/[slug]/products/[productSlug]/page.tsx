import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";
import AddToCartButton from "./add-to-cart-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("stores").select("id,name,slug,status").eq("slug", slug).maybeSingle();
  if (!store || store.status !== "published") return { title: "Store not found", robots: { index: false, follow: false } };
  const { data: product } = await supabase.from("products").select("name,slug,description,status").eq("store_id", store.id).eq("slug", productSlug).eq("status", "published").maybeSingle();
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const canonical = siteUrl ? `${siteUrl}/s/${store.slug}/products/${product.slug}` : undefined;
  const description = (product.description?.trim() || `${product.name} from ${store.name} on Ekhaya Digital.`).slice(0, 160);
  return {
    title: product.name,
    description,
    alternates: canonical ? { canonical } : undefined,
    robots: { index: Boolean(canonical), follow: Boolean(canonical) },
    openGraph: { type: "website", title: product.name, description, url: canonical, siteName: store.name },
  };
}

export default async function PublicProductPage({ params }: { params: Promise<{ slug: string; productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const supabase = await createClient();
  const { data: publication } = await supabase.from("stores").select("id,status").eq("slug", slug).maybeSingle();
  if (!publication || publication.status !== "published") notFound();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("id", publication.id).maybeSingle();
  if (!store) notFound();
  const { data: product } = await supabase.from("products").select("*").eq("store_id", store.id ?? "").eq("slug", productSlug).eq("status", "published").maybeSingle();
  if (!product) notFound();
  const { data: images } = await supabase.from("storefront_product_images").select("id,storage_path,alt_text,position").eq("product_id", product.id ?? "").order("position");
  const imageUrls = (images ?? []).map((image) => ({url:supabase.storage.from("store-assets").getPublicUrl(image.storage_path ?? "").data.publicUrl,alt:image.alt_text || product.name || 'Product'}));
  const primaryImage = imageUrls[0]?.url;
  return <StorefrontShell store={store}>
    <div className="public-breadcrumb">HOME / {product.category?.toUpperCase() || "PRODUCTS"} / {(product.name ?? 'Product').toUpperCase()}</div>
    <section className="public-product-detail">
      <div className="public-product-gallery">{imageUrls.length ? imageUrls.map((image,index)=><img key={index} src={image.url} alt={image.alt} />):<div className="public-product-image"><span className="public-product-placeholder">◇</span></div>}</div>
      <div>
        <span className="public-store-eyebrow">{product.category || product.product_type}</span>
        <h1 style={{font:"clamp(36px,5vw,58px)/1.05 'Playfair Display',serif",margin:"15px 0"}}>{product.name ?? 'Product'}</h1>
        <div className="public-detail-price"><strong>{formatStorePrice(Number(product.price ?? 0),store.currency ?? 'ZAR')}</strong>{product.compare_at_price && product.compare_at_price>(product.price ?? 0)?<del>{formatStorePrice(Number(product.compare_at_price),store.currency ?? 'ZAR')}</del>:null}</div>
        {product.description?<p className="public-product-description">{product.description}</p>:null}
        {product.product_type === "service" || product.product_type === "booking" ? <p className="public-product-description">Contact the store for availability and booking details.</p>:null}
        <AddToCartButton storeSlug={slug} product={{id:product.id ?? '',slug:product.slug ?? productSlug,name:product.name ?? 'Product',price:Number(product.price ?? 0),imageUrl:primaryImage}} />
        <p className="public-product-category" style={{marginTop:18}}>Secure checkout will be available when this store enables payments.</p>
      </div>
    </section>
  </StorefrontShell>;
}
