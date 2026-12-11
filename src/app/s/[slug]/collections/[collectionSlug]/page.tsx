import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildStoreMetadata, type PublicStoreSeo } from "@/lib/store-seo";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";

export async function generateMetadata({params}:{params:Promise<{slug:string;collectionSlug:string}>}): Promise<Metadata> {
 const {slug,collectionSlug}=await params; const supabase=await createClient();
 const {data:publicStore}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 const {data:previewStore}=publicStore?{data:null}:await supabase.from("stores").select("id,name,slug,description,logo_url,status").eq("slug",slug).maybeSingle();
 const store=publicStore??previewStore; if(!store) return {title:"Collection not found",robots:{index:false,follow:false}};
 const isPreview=store.status!=="published";
 const {data:publicCollection}=isPreview?{data:null}:await supabase.from("storefront_collections").select("*").eq("store_id",store.id).eq("slug",collectionSlug).maybeSingle();
 const {data:previewCollection}=publicCollection||!isPreview?{data:null}:await supabase.from("collections").select("id,name,slug,description").eq("store_id",store.id).eq("slug",collectionSlug).maybeSingle();
 const collection=publicCollection??previewCollection; if(!collection) return {title:"Collection not found",robots:{index:false,follow:false}};
 const seo=(store as typeof store & {seo?:PublicStoreSeo}).seo;
 const metadata=buildStoreMetadata({storeName:store.name,storeSlug:slug,description:store.description,seo,pageTitle:collection.name,pageDescription:collection.description,path:"/collections/"+collectionSlug,image:store.logo_url});
 return isPreview?{...metadata,robots:{index:false,follow:false}}:metadata;
}

export default async function CollectionPage({params}:{params:Promise<{slug:string;collectionSlug:string}>}) {
 const {slug,collectionSlug}=await params; const supabase=await createClient();
 const {data:publicStore}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 const {data:previewStore}=publicStore?{data:null}:await supabase.from("stores").select("id,name,slug,description,logo_url,currency,status,storefront_theme_id,storefront_appearance").eq("slug",slug).maybeSingle();
 const store=publicStore??previewStore; if(!store) notFound(); const isPreview=store.status!=="published";
 const {data:publicCollection}=isPreview?{data:null}:await supabase.from("storefront_collections").select("*").eq("store_id",store.id).eq("slug",collectionSlug).maybeSingle();
 const {data:previewCollection}=publicCollection||!isPreview?{data:null}:await supabase.from("collections").select("id,name,slug,description,position,is_published").eq("store_id",store.id).eq("slug",collectionSlug).maybeSingle();
 const collection=publicCollection??previewCollection; if(!collection) notFound();
 let ordered: any[]=[]; let imageMap=new Map<string,string>();
 if(isPreview){
   const {data:links}=await supabase.from("collection_products").select("product_id,position").eq("collection_id",collection.id).order("position");
   const ids=(links??[]).map(item=>item.product_id);
   const [{data:products},{data:images}]=await Promise.all([
     ids.length?supabase.from("products").select("id,store_id,name,slug,description,product_type,price,compare_at_price,category").in("id",ids):Promise.resolve({data:[]}),
     ids.length?supabase.from("product_images").select("id,product_id,storage_path,alt_text,position").in("product_id",ids).order("position"):Promise.resolve({data:[]})
   ]);
   ordered=(links??[]).map(link=>products?.find(product=>product.id===link.product_id)).filter(Boolean);
   for(const image of images??[]) if(image.product_id&&!imageMap.has(image.product_id)) imageMap.set(image.product_id,supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
 } else {
   const {data:links}=await supabase.from("storefront_collection_products").select("product_id,position").eq("collection_id",collection.id).order("position");
   const ids=(links??[]).map(item=>item.product_id);
   const [{data:products},{data:images}]=await Promise.all([
     ids.length?supabase.from("storefront_products").select("*").in("id",ids):Promise.resolve({data:[]}),
     ids.length?supabase.from("storefront_product_images").select("*").in("product_id",ids).order("position"):Promise.resolve({data:[]})
   ]);
   ordered=(links??[]).map(link=>products?.find(product=>product.id===link.product_id)).filter(Boolean);
   for(const image of (images??[]) as PublicImage[]) if(image.product_id&&!imageMap.has(image.product_id)) imageMap.set(image.product_id,supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
 }
 return <StorefrontShell store={store as any}>{isPreview?<div role="status" style={{padding:"12px 20px",textAlign:"center",background:"#fff4d6",color:"#684b00",borderBottom:"1px solid #ead59b",fontSize:14,fontWeight:600}}>Private store preview · Shopping and checkout are disabled until you publish.</div>:null}<section className="public-store-section" style={{paddingTop:50}}><span className="public-store-eyebrow">COLLECTION</span><h1 style={{font:"48px 'Playfair Display',serif",margin:"12px 0"}}>{collection.name}</h1>{collection.description?<p className="public-product-description">{collection.description}</p>:null}{ordered.length?<div className="public-product-grid">{ordered.map(product=><ProductCard key={product.id} store={store as any} product={product as PublicProduct} imageUrl={imageMap.get(product.id)}/>)}</div>:<div className="public-store-empty">There are no products in this collection yet.</div>}</section></StorefrontShell>;
}
