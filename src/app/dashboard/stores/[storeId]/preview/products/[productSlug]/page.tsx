import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";
import AddToCartButton from "@/app/s/[slug]/products/[productSlug]/add-to-cart-button";

export const dynamic = "force-dynamic";

export default async function PreviewProductPage({ params }: { params: Promise<{ storeId: string; productSlug: string }> }) {
  const { storeId, productSlug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!store) notFound();
  const { data: product } = await supabase.from("products").select("*").eq("store_id", storeId).eq("slug", productSlug).maybeSingle();
  if (!product) notFound();
  const { data: images } = await supabase.from("product_images").select("storage_path,alt_text,position").eq("store_id", storeId).eq("product_id", product.id).order("position");
  const imageUrls = (images ?? []).map(image => ({ url: supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl, alt: image.alt_text || product.name }));
  const previewBasePath = `/dashboard/stores/${storeId}/preview`;
  return <main>
    <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"12px 20px",background:"#071b2d",color:"#fff"}}>
      <span><strong>Store preview</strong> · Product preview only; checkout is disabled until publishing.</span>
      <a href={previewBasePath} style={{color:"#fff",fontWeight:700}}>← Back to store</a>
    </div>
    <StorefrontShell store={store as never} previewBasePath={previewBasePath}>
      <div className="public-breadcrumb">HOME / {product.category?.toUpperCase() || "PRODUCTS"} / {product.name.toUpperCase()}</div>
      <section className="public-product-detail">
        <div className="public-product-gallery">{imageUrls.length ? imageUrls.map((image,index)=><img key={index} src={image.url} alt={image.alt} />):<div className="public-product-image"><span className="public-product-placeholder">◇</span></div>}</div>
        <div>
          <span className="public-store-eyebrow">{product.category || product.product_type}</span>
          <h1 style={{font:"clamp(36px,5vw,58px)/1.05 'Playfair Display',serif",margin:"15px 0"}}>{product.name}</h1>
          <div className="public-detail-price"><strong>{formatStorePrice(Number(product.price),store.currency)}</strong>{product.compare_at_price && product.compare_at_price>product.price?<del>{formatStorePrice(Number(product.compare_at_price),store.currency)}</del>:null}</div>
          {product.description?<p className="public-product-description">{product.description}</p>:null}
          <AddToCartButton storeSlug={store.slug} product={{id:product.id,slug:product.slug,name:product.name,price:Number(product.price),imageUrl:imageUrls[0]?.url}} isFree={false} cartHref={`/dashboard/stores/${storeId}/preview/cart`}/>
          <p className="public-product-category" style={{marginTop:18}}>This is a private preview. Add items to test the shopping bag; checkout is enabled after the store is published.</p>
        </div>
      </section>
    </StorefrontShell>
  </main>;
}
