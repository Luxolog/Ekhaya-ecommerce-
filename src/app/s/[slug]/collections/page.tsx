import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";

export default async function CollectionsPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params; const supabase=await createClient();
 const {data:publicStore}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 const {data:previewStore}=publicStore?{data:null}:await supabase.from("stores").select("id,name,slug,description,logo_url,currency,status,storefront_theme_id,storefront_appearance").eq("slug",slug).maybeSingle();
 const store=publicStore??previewStore; if(!store) notFound();
 const isPreview=store.status!=="published";
 const {data:publicCollections}=isPreview?{data:null}:await supabase.from("storefront_collections").select("*").eq("store_id",store.id).order("position");
 const {data:previewCollections}=publicCollections||!isPreview?{data:null}:await supabase.from("collections").select("id,name,slug,description,position,is_published").eq("store_id",store.id).order("position");
 const collections=publicCollections??previewCollections??[];
 return <StorefrontShell store={store as any}>{isPreview?<div role="status" style={{padding:"12px 20px",textAlign:"center",background:"#fff4d6",color:"#684b00",borderBottom:"1px solid #ead59b",fontSize:14,fontWeight:600}}>Private store preview · Only authorised store members can view this unpublished storefront.</div>:null}<section className="public-store-section" style={{paddingTop:55}}><span className="public-store-eyebrow">DISCOVER THE STORE</span><h1 style={{font:"48px 'Playfair Display',serif",margin:"12px 0 28px"}}>Collections</h1>{collections.length?<div className="public-collection-grid">{collections.map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description||"Explore this collection."}</p></Link>)}</div>:<div className="public-store-empty">No collections have been added yet.</div>}</section></StorefrontShell>;
}
