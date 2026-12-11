import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildStoreMetadata, type PublicStoreSeo } from "@/lib/store-seo";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";
import AddToCartButton from "./add-to-cart-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; productSlug: string }> }): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const supabase = await createClient();
  const { data: publicStore } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  const { data: previewStore } = publicStore ? { data: null } : await supabase.from("stores").select("id,name,slug,description,logo_url,status").eq("slug", slug).maybeSingle();
  const store = publicStore ?? previewStore;
  if (!store) return { title: "Product not found", robots: { index: false, follow: false } };
  const isPreview = store.status !== "published";
  const { data: publicProduct } = isPreview ? { data: null } : await supabase.from("storefront_products").select("*").eq("store_id", store.id).eq("slug", productSlug).maybeSingle();
  const { data: previewProduct } = publicProduct || !isPreview ? { data: null } : await supabase.from("products").select("id,name,slug,description").eq("store_id", store.id).eq("slug", productSlug).maybeSingle();
  const product = publicProduct ?? previewProduct;
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  const seo = (store as typeof store & { seo?: PublicStoreSeo }).seo;
  const metadata = buildStoreMetadata({ storeName: store.name, storeSlug: slug, description: store.description, seo, pageTitle: product.name, pageDescription: product.description, path: "/products/" + productSlug });
  return isPreview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function PublicProductPage({ params }: { params: Promise<{ slug: string; productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const supabase = await createClient();
  const { data: publicStore } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  const { data: previewStore } = publicStore ? { data: null } : await supabase.from("stores").select("id,name,slug,description,logo_url,favicon_url,currency,country_code,status,storefront_theme_id,storefront_appearance").eq("slug", slug).maybeSingle();
  const store = publicStore ?? previewStore;
  if (!store) notFound();
  const isPreview = store.status !== "published";
  let product: any = null;
  let images: any[] = [];
  if (isPreview) {
    const [{ data }, { data: imageRows }] = await Promise.all([
      supabase.from("products").select("id,store_id,name,slug,description,product_type,price,compare_at_price,category,status").eq("store_id", store.id).eq("slug", productSlug).maybeSingle(),
      supabase.from("product_images").select("id,product_id,storage_path,alt_text,position").eq("product_id", data?.id ?? "").order("position"),
    ]);
    product = data;
    images = (imageRows ?? []).filter((image) => image.product_id === data?.id);
  } else {
    const { data: planCode, error: planError } = await supabase.rpc("get_storefront_plan", { p_store_slug: slug });
    if (planError || !planCode) notFound();
    const { data } = await supabase.from("storefront_products").select("*").eq("store_id", store.id).eq("slug", productSlug).maybeSingle();
    product = data;
    const { data: imageRows } = product ? await supabase.from("storefront_product_images").select("id,storage_path,alt_text,position").eq("product_id", product.id).order("position") : { data: [] };
    images = imageRows ?? [];
  }
  if (!product) notFound();
  const imageUrls = images.map((image) => ({ url: supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl, alt: image.alt_text || product.name }));
  const primaryImage = imageUrls[0]?.url;
  return <StorefrontShell store={store as any}>
    {isPreview ? <div role="status" style={{padding:"12px 20px",textAlign:"center",background:"#fff4d6",color:"#684b00",borderBottom:"1px solid #ead59b",fontSize:14,fontWeight:600}}>Private store preview · Shopping and checkout are disabled until you publish.</div> : null}
    <div className="public-breadcrumb">HOME / {product.category?.toUpperCase() || "PRODUCTS"} / {product.name.toUpperCase()}</div>
    <section className="public-product-detail">
      <div className="public-product-gallery">{imageUrls.length ? imageUrls.map((image,index)=><img key={index} src={image.url} alt={image.alt} />):<div className="public-product-image"><span className="public-product-placeholder">◇</span></div>}</div>
      <div>
        <span className="public-store-eyebrow">{product.category || product.product_type}</span>
        <h1 style={{font:"clamp(36px,5vw,58px)/1.05 'Playfair Display',serif",margin:"15px 0"}}>{product.name}</h1>
        <div className="public-detail-price"><strong>{formatStorePrice(Number(product.price),store.currency)}</strong>{product.compare_at_price && product.compare_at_price>product.price?<del>{formatStorePrice(Number(product.compare_at_price),store.currency)}</del>:null}</div>
        {product.description?<p className="public-product-description">{product.description}</p>:null}
        {isPreview ? <p className="public-product-description">Preview only. Customers cannot order from this unpublished store.</p> : <AddToCartButton storeSlug={slug} product={{id:product.id,slug:product.slug,name:product.name,price:Number(product.price),imageUrl:primaryImage}} isFree={false} />}
      </div>
    </section>
  </StorefrontShell>;
}
