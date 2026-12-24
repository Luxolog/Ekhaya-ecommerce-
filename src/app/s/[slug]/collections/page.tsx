import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell, ProductCard } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

export default async function CollectionsPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params; const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store) notFound();
 const theme=getStoreTheme(store.storefront_theme_id);
 // Inganathi's Packages navigation should display the actual academy website,
 // not the empty generic ecommerce collection placeholder.
 if(slug==="inganathi-driving-academy") redirect(`/s/${slug}`);
 const [{data:collections},{data:products},{data:images}]=await Promise.all([
  supabase.from("storefront_collections").select("*").eq("store_id",store.id ?? "").order("position"),
  supabase.from("storefront_products").select("*").eq("store_id",store.id ?? "").order("name").limit(24),
  supabase.from("storefront_product_images").select("*").eq("store_id",store.id ?? "").order("position"),
 ]);
 const imageByProduct=new Map<string,string>();
 for(const image of (images??[]) as PublicImage[]){if(image.product_id && image.storage_path && !imageByProduct.has(image.product_id))imageByProduct.set(image.product_id,supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl)}
 const driving=slug==="inganathi-driving-academy";
 return <StorefrontShell store={store}>
  <section className={`public-store-section ${driving?"driving-packages-page":""}`}>
   <div className="public-store-section-heading driving-packages-heading">
    <div><span className="public-store-eyebrow">{driving?"INGANATHI DRIVING ACADEMY · LEARNER SUPPORT":"DISCOVER THE STORE"}</span>
     <h1>{driving?"Packages & Driving Services":"Collections"}</h1>
     {driving?<p className="driving-packages-intro">Explore learner’s licence support, driver training lessons and academy packages. Choose the service you need and enquire with our team to take your next step.</p>:null}
    </div>
   </div>
   {collections?.length?<div className="public-collection-grid">{collections.map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug ?? collection.id}`} key={collection.id}><h3>{collection.name ?? 'Collection'}</h3><p>{collection.description||(driving?"Enquire with Inganathi about this driving academy package.":"Explore this collection.")}</p>{driving?<span className="driving-card-link">VIEW PACKAGE ↗</span>:null}</Link>)}</div>:<div className={`public-store-empty ${driving?"driving-packages-empty":""}`}>{driving?<><strong>Our packages are being prepared for online display.</strong><p>Contact Inganathi Driving Academy for current lesson packages, learner support and pricing.</p><a className="public-store-button" href="https://wa.me/27713264047?text=Hi%20Inganathi%20Driving%20Academy%2C%20please%20send%20me%20your%20current%20lesson%20packages." target="_blank" rel="noopener noreferrer">Enquire about packages ↗</a></>:"No collections have been published yet."}</div>}
   {products?.length?<section className="driving-packages-products"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{driving?"AVAILABLE ACADEMY SERVICES":"FEATURED PRODUCTS"}</span><h2>{driving?"Explore our services":"Featured products"}</h2></div></div><div className="public-product-grid">{(products as PublicProduct[]).map(product=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id ?? "")}/>)}</div></section>:null}
  </section>
 </StorefrontShell>;
}
