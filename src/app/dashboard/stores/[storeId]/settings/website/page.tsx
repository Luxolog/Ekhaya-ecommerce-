import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WebsiteConfigForm from "./website-config-form";

export default async function WebsiteSettingsPage({params}:{params:Promise<{storeId:string}>}) {
 const {storeId}=await params; const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,slug,owner_user_id,industry,settings,description,logo_url,support_email,support_phone").eq("id",storeId).maybeSingle();
 if(!store || store.owner_user_id!==user.id) notFound();
 const settings=store.settings && typeof store.settings==="object" && !Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const website=settings.website && typeof settings.website==="object" && !Array.isArray(settings.website)?settings.website as Record<string,unknown>:{};
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / WEBSITE CONFIGURATION</div><h1>Configure your business website</h1><p className="dashboard-lead">Set the business experience, website identity, brand details, page copy and homepage section order in one workspace.</p><WebsiteConfigForm storeId={storeId} storeSlug={store.slug} initial={{businessType:String(website.businessType??"online_shop"),industry:String(store.industry??"general"),siteName:String(website.siteName??store.name),tagline:String(website.tagline??""),description:String(website.description??store.description??""),logoUrl:String(website.logoUrl??store.logo_url??""),primaryColor:String(website.primaryColor??"#1b1b1b"),accentColor:String(website.accentColor??"#c59b53"),contactEmail:String(website.contactEmail??store.support_email??""),contactPhone:String(website.contactPhone??store.support_phone??""),pages:Array.isArray(website.pages)?website.pages:[],sections:Array.isArray(website.sections)?website.sections:[]}}/><p className="field-hint">Saving updates this store’s configuration only. It does not publish the site, connect DNS, or expose private Hub settings.</p></section></main>;
}
