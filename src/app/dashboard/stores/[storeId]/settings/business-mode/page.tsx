import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {saveBusinessMode} from "./actions";
export default async function BusinessModePage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const [{data:store},{data:member}]=await Promise.all([supabase.from("stores").select("id,name,owner_user_id,settings").eq("id",storeId).maybeSingle(),supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);
 if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))notFound();
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const mode=settings.commerce_mode==="website"?"website":"online_store";
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> digital</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Business overview</Link></header><section className="dashboard-content narrow-content"><div className="eyebrow">{store.name.toUpperCase()} / BUSINESS SETTINGS</div><h1>Website or online store?</h1><p className="dashboard-lead">Choose how customers interact with your business. You can change this later without rebuilding your catalogue.</p><form action={saveBusinessMode.bind(null,storeId)} className="shipping-settings-form"><label><strong>Business experience</strong><select name="commerce_mode" defaultValue={mode}><option value="website">Business website — showcase products and services, receive enquiries, no cart or checkout</option><option value="online_store">Online store — shopping cart, checkout, orders and payment flow</option></select></label><p className="field-hint">Website mode removes checkout and delivery setup requirements. Online store mode retains commerce features. Your existing products and business details are preserved.</p><button className="button button-primary">Save business mode</button></form></section></main>;
}
