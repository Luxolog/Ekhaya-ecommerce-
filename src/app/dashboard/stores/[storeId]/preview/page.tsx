import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStoreTheme } from "@/lib/store-themes";

export default async function StoreDraftPreviewPage({ params }: { params: Promise<{ storeId: string }> }) {
 const { storeId } = await params;
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login");
 const [{ data: store }, { data: membership }] = await Promise.all([
  supabase.from("stores").select("id,name,slug,description,logo_url,currency,storefront_theme_id,storefront_appearance,owner_user_id,status").eq("id",storeId).maybeSingle(),
  supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle(),
 ]);
 if (!store) notFound();
 if (store.owner_user_id !== user.id && !["owner","admin"].includes(membership?.role ?? "") && user.app_metadata?.platform_role !== "admin") notFound();
 const [{ data: products }, { data: images }] = await Promise.all([
  supabase.from("products").select("id,name,description,price,compare_at_price,category,status").eq("store_id",storeId).neq("status","archived").order("created_at",{ascending:false}),
  supabase.from("product_images").select("product_id,storage_path,position").eq("store_id",storeId).order("position"),
 ]);
 const theme=getStoreTheme(store.storefront_theme_id);
 const appearance=store.storefront_appearance && typeof store.storefront_appearance==="object" && !Array.isArray(store.storefront_appearance) ? store.storefront_appearance as Record<string,unknown> : {};
 const storefront=appearance.storefront && typeof appearance.storefront==="object" && !Array.isArray(appearance.storefront) ? appearance.storefront as Record<string,unknown> : {};
 const content=storefront.content && typeof storefront.content==="object" && !Array.isArray(storefront.content) ? storefront.content as Record<string,unknown> : {};
 const imageByProduct=new Map<string,string>();
 for(const image of images ?? []) if(!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id,supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
 const money=(v:number|string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:store.currency||"ZAR"}).format(Number(v)||0);
 return <main className="public-storefront" data-theme={theme.id} style={{background:theme.preview.background,color:theme.preview.ink,minHeight:"100vh"}}>
  <div role="status" style={{padding:12,textAlign:"center",background:"#17251f",color:"#fff",fontSize:12}}>PRIVATE MERCHANT PREVIEW · UNPUBLISHED · STORE MANAGER ONLY</div>
  <header className="public-store-header"><div className="public-store-brand">{store.logo_url?<img src={store.logo_url} alt=""/>:<span className="public-store-mark">{store.name.slice(0,1).toUpperCase()}</span>}<strong>{store.name}</strong></div><Link className="text-link" href={`/dashboard/stores/${storeId}`}>← Store workspace</Link></header>
  <section className="public-store-hero" style={{background:theme.preview.hero}}><div className="public-store-hero-copy"><span className="public-store-eyebrow">{String(content.tagline||theme.heroEyebrow||"YOUR ONLINE STORE")}</span><h1>{String(content.heroTitle||theme.heroHeadline||store.name)}</h1><p>{String(content.heroSubtitle||store.description||theme.heroDescription||"Explore our products and collections.")}</p><span className="public-store-button">{String(theme.heroCta||"Explore products")} ↓</span></div><div className="public-store-hero-art"><span>{store.name}</span><b>YOUR<br/>COLLECTION</b></div></section>
  {content.announcement?<div className="public-store-announcement">{String(content.announcement)}</div>:null}
  {content.aboutText?<section className="public-store-section"><div className="public-store-section-heading"><h2>{String(content.aboutTitle||"Our story")}</h2></div><p>{String(content.aboutText)}</p></section>:null}
  <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">STORE CATALOGUE</span><h2>Products & collections</h2></div><span>{products?.length??0} products</span></div>
  {products?.length?<div className="public-product-grid">{products.map(p=><article className="public-product-card" key={p.id}><div className="public-product-image">{imageByProduct.get(p.id)?<img src={imageByProduct.get(p.id)} alt={p.name} loading="lazy"/>:<span className="public-product-placeholder">◇</span>}</div><div className="public-product-info">{p.category&&<span className="public-product-category">{p.category}</span>}<span className="status-pill status-draft">{p.status==="published"?"PUBLISHED IN STORE":"DRAFT PRODUCT"}</span><h3>{p.name}</h3>{p.description&&<p>{p.description}</p>}<div className="public-product-price"><strong>{money(p.price)}</strong>{p.compare_at_price&&Number(p.compare_at_price)>Number(p.price)?<del>{money(p.compare_at_price)}</del>:null}</div></div></article>)}</div>:<div className="public-store-empty">Add products and mark them Published to display them in this preview.</div>}</section>
  <footer className="public-store-footer"><strong>{store.name}</strong><span>Draft preview powered by Ekhaya Hub</span>{content.contactEmail?<a href={`mailto:${String(content.contactEmail)}`}>{String(content.contactEmail)}</a>:null}{content.contactPhone?<span>{String(content.contactPhone)}</span>:null}</footer>
 </main>;
}