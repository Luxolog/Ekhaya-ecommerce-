import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavigationEditor from "./navigation-editor";
import { STORE_THEMES } from "@/lib/store-themes";

function getTemplateMenu(theme: (typeof STORE_THEMES)[number] | undefined) {
  if (!theme) return ["Home", "Shop", "Collections", "About", "Contact"];
  const industry = theme.category.toLowerCase();
  if (industry.includes("perfume") || industry.includes("fragrance") || industry.includes("scent")) return ["Home", "Fragrances", "Collections", "Our Story", "Contact"];
  if (industry.includes("fashion")) return ["Home", "New Arrivals", "Shop", "Collections", "About"];
  if (industry.includes("food") || industry.includes("beverage")) return ["Home", "Menu", "Order", "About Us", "Contact"];
  if (industry.includes("driving") || industry.includes("education")) return ["Home", "Courses", "Lessons", "About Us", "Contact"];
  if (industry.includes("beauty")) return ["Home", "Shop", "Collections", "Beauty Advice", "Contact"];
  return ["Home", "Shop", "Categories", "About Us", "Contact"];
}

function getMenuLabel(item: unknown): string {
  if (typeof item === "string") return item;
  if (item && typeof item === "object" && "label" in item && typeof item.label === "string") return item.label;
  return "";
}

export default async function NavigationPage({params}:{params:Promise<{storeId:string}>}) {
  const {storeId}=await params;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const [{data:store},{data:member}]=await Promise.all([
    supabase.from("stores").select("id,name,slug,owner_user_id,settings").eq("id",storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
  ]);
  if(!store||(store.owner_user_id!==user.id&&![ "owner","admin","manager"].includes(member?.role??"")))notFound();
  const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,any>:{};
  const storefront=settings.storefront&&typeof settings.storefront==="object"?settings.storefront as Record<string,any>:{};
  const menu=Array.isArray(storefront.navigation)?storefront.navigation:[];
  const themeId=typeof storefront.themeId==="string"?storefront.themeId:"minimal";
  const selectedTheme=STORE_THEMES.find(t=>t.id===themeId);
  const templateMenu=selectedTheme?.menu?.length?selectedTheme.menu:getTemplateMenu(selectedTheme);\n  const templateItems=templateMenu.map((item)=>{if(typeof item==="string")return {label:item,type:item.toLowerCase()==="home"?"home" as const:"collections" as const,value:item.toLowerCase()==="home"?"/":"/collections"};return {label:item.label,type:item.type,value:item.value};});\n  const editorItems=menu.length?menu:templateItems;
  const {data:products}=await supabase.from("products").select("id,name,category,slug,status").eq("store_id",storeId).order("name");
  const categories=Array.from(new Set((products??[]).map(p=>p.category?.trim()).filter((x):x is string=>Boolean(x)))).sort((a,b)=>a.localeCompare(b));
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> digital</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / NAVIGATION</div><h1>Store navigation</h1>
      <p className="dashboard-lead">Rename menu labels, add links, set destinations and arrange your storefront menu.</p>
      <section style={{padding:20,border:"1px solid #d7dce4",borderRadius:16,margin:"22px 0",background:"#fff"}}>
        <div className="eyebrow">STOREFRONT MENU PREVIEW</div>
        <h2 style={{margin:"8px 0"}}>{selectedTheme?.name??themeId}</h2>
        <p style={{margin:"8px 0 16px"}}>This preview shows the menu currently saved for your storefront. Edit the items below and save to update it.</p>
        <div style={{display:"flex",gap:0,alignItems:"center",flexWrap:"wrap",padding:"12px 18px",border:"1px solid #d7dce4",borderRadius:12,background:selectedTheme?.preview.background??"#f7f6f1",color:selectedTheme?.preview.ink??"#1d2923"}}>
          <strong style={{marginRight:24}}>{store.name}</strong>
          {editorItems.map((item,i)=>{const label=getMenuLabel(item);return label?<span key={`${label}-${i}`} style={{padding:"8px 14px",borderRight:i===editorItems.length-1?"none":"1px solid #cbd5df",fontWeight:500}}>{label}</span>:null;})}
        </div>
        <div style={{display:"flex",gap:8,marginTop:12}}><Link href={`/s/${store.slug}`} target="_blank" className="signout-button">Preview storefront ↗</Link><Link href={`/dashboard/stores/${storeId}/design`} className="signout-button">Change theme</Link></div>
      </section>
      <h2>Customise your menu</h2>
      <p>Use the controls below to edit the navigation that appears on your storefront.</p>
      <NavigationEditor storeId={storeId} initialItems={editorItems} categories={categories}/>
    </section>
  </main>;
}
