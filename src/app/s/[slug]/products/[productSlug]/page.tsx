import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import { formatStorePrice } from "@/lib/storefront";
import AddToCartButton from "./add-to-cart-button";
import RoboGirlsProductOptions from "@/components/robogirls-product-options";
import BookingEnquiryForm from "../../booking-enquiry-form";

export default async function PublicProductPage({ params }: { params: Promise<{ slug: string; productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();
  const { data: businessSettings } = await supabase.from("stores").select("settings").eq("id", store.id).maybeSingle();
  const commerceMode = businessSettings?.settings && typeof businessSettings.settings === "object" && !Array.isArray(businessSettings.settings) && (businessSettings.settings as Record<string,unknown>).commerce_mode === "website" ? "website" : "online_store";
  const { data: product } = await supabase.from("storefront_products").select("*").eq("store_id", store.id).eq("slug", productSlug).maybeSingle();
  if (!product) notFound();
  const { data: images } = await supabase.from("storefront_product_images").select("id,storage_path,alt_text,position").eq("product_id", product.id).order("position");
  const imageUrls = (images ?? []).map((image) => ({url:supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl,alt:image.alt_text || product.name}));
  const primaryImage = imageUrls[0]?.url;
  const driving = store.industry === "driving_school" || store.industry === "driving" || store.storefront_theme_id === "driving";
  const metadata = product.metadata && typeof product.metadata === "object" && !Array.isArray(product.metadata) ? product.metadata as Record<string,unknown> : {};
  const roboGirls = slug === "robogirls";
  const measurements = Array.isArray(metadata.measurements) ? metadata.measurements.filter((item): item is {label:string;value:string} => !!item && typeof item === "object" && typeof (item as {label?:unknown}).label === "string" && typeof (item as {value?:unknown}).value === "string") : [];
  return <StorefrontShell store={store} commerceMode={commerceMode}>
    <div className="public-breadcrumb">HOME / {product.category?.toUpperCase() || "SERVICES"} / {product.name.toUpperCase()}</div>
    <section className="public-product-detail">
      <div className="public-product-gallery">{imageUrls.length ? imageUrls.map((image,index)=><img key={index} src={image.url} alt={image.alt} />):<div className="public-product-image"><span className="public-product-placeholder">◇</span></div>}</div>
      <div>
        <span className="public-store-eyebrow">{product.category || product.product_type}</span>
        <h1 style={{font:"clamp(36px,5vw,58px)/1.05 'Playfair Display',serif",margin:"15px 0"}}>{product.name}</h1>
        <div className="public-detail-price"><strong>{driving ? "Contact Inganathi for pricing" : formatStorePrice(Number(product.price),store.currency)}</strong>{!driving && product.compare_at_price && product.compare_at_price>product.price?<del>{formatStorePrice(Number(product.compare_at_price),store.currency)}</del>:null}</div>
        {product.description?<p className="public-product-description">{product.description}</p>:<p className="public-product-description">{driving ? "Contact Inganathi Driving Academy to discuss requirements, availability and the right training option for you." : ""}</p>}
        {product.product_type === "service" || product.product_type === "booking" ? <p className="public-product-description">Contact the store for availability and booking details.</p>:null}
        {driving && metadata.driving_offering === "driving_lesson" && metadata.licence_code === "code_8" ? <p className="public-product-description"><strong>Code 8 lesson transmission:</strong> {String(metadata.transmission ?? "Manual or Automatic — confirm your preference in the enquiry form").replace(/^./, (c) => c.toUpperCase())}</p> : null}
        {driving ? <a className="public-store-button" href="#service-enquiry">Book / enquire about this service →</a> : commerceMode === "website" ? <a className="public-store-button" href={`/s/${slug}/contact`}>Contact this business →</a> : roboGirls ? <RoboGirlsProductOptions storeSlug={slug} product={{id:product.id,slug:product.slug,name:product.name,price:Number(product.price),imageUrl:primaryImage}} measurements={measurements}/> : <AddToCartButton storeSlug={slug} product={{id:product.id,slug:product.slug,name:product.name,price:Number(product.price),imageUrl:primaryImage}} />}
        <p className="public-product-category" style={{marginTop:18}}>{driving ? "No online payment required. Submit an enquiry and Inganathi will contact you to confirm pricing and arrange your booking." : commerceMode === "website" ? "This business showcases its offerings online. Contact the business directly for details, availability and pricing." : "Secure checkout will be available when this store enables payments."}</p>
      </div>
    </section>
    {driving ? <div id="service-enquiry"><BookingEnquiryForm storeSlug={slug} selectedProduct={product.name} /></div> : null}
  </StorefrontShell>;
}
