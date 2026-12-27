import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StoreSetup from "./store-setup";
type Settings={storefront?:{themeId?:string;appearance?:Record<string,unknown>}};
export default async function StoreSetupPage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const [{data:store},{data:member}]=await Promise.all([supabase.from("stores").select("id,name,owner_user_id,settings").eq("id",storeId).maybeSingle(),supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);
 if(!store||(store.owner_user_id!==user.id&&![ "owner","admin","manager"].includes(member?.role??"")))notFound();
 const settings=(store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings:{}) as Settings;const storefront=settings.storefront??{};
 const {data:subscription}=await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id",store.owner_user_id).in("status",["active","trialing"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
 const {data:plan}=subscription?await supabase.from("plans").select("advanced_theme_customization").eq("code",subscription.plan_code).maybeSingle():{data:null};
 return <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / STORE SETUP</div><StoreSetup storeId={storeId} themeId={storefront.themeId??"minimal"} initialAppearance={storefront.appearance??{}} advancedCustomization={plan?.advanced_theme_customization??false}/></section>;
}