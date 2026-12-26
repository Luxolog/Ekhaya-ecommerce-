import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {saveBusinessProfile} from "./actions";
export default async function BusinessProfilePage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;
 const sb=await createClient();
 const {data:{user}}=await sb.auth.getUser();
 if(!user)redirect("/login");
 const [{data:store},{data:member}]=await Promise.all([
  sb.from("stores").select("id,name,owner_user_id,settings").eq("id",storeId).maybeSingle(),
  sb.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
 ]);
 if(!store||(store.owner_user_id!==user.id&& !["owner","admin","manager"].includes(member?.role??"")))notFound();
 const [{data:subscription}]=await Promise.all([
  sb.from("store_subscriptions").select("plan_code,status").eq("user_id",store.owner_user_id).in("status",["active","trialing"]).order("created_at",{ascending:false}).limit(1).maybeSingle()
 ]);
 const {data:plan}=subscription?.plan_code?await sb.from("plans").select("monthly_price_zar").eq("code",subscription.plan_code).maybeSingle():{data:null};
 const paid=Number(plan?.monthly_price_zar??0)>0;
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const b=settings.business_profile&&typeof settings.business_profile==="object"&&!Array.isArray(settings.business_profile)?settings.business_profile as Record<string,unknown>:{};
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> digital</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / BUSINESS SETUP</div><h1>Business profile</h1><p className="dashboard-lead">Save your business identity and contact details here. These details belong to this merchant store.</p><form action={saveBusinessProfile.bind(null,storeId)} className="shipping-settings-form"><label>Business / store name<input name="name" required maxLength={120} defaultValue={store.name}/></label><label>Business email<input name="contact_email" type="email" required maxLength={254} defaultValue={String(b.contact_email??"")}/></label><label>Phone number<input name="phone" maxLength={40} defaultValue={String(b.phone??"")}/></label><label>Website URL<input name="website" type="url" maxLength={500} defaultValue={String(b.website??"")} placeholder="https://yourbusiness.co.za"/></label><label>Business address<input name="address" maxLength={300} defaultValue={String(b.address??"")}/></label><label>Business description<textarea name="description" rows={5} maxLength={1000} required defaultValue={String(b.description??"")}/></label><div className="plan-branding-setting"><strong>Storefront branding</strong><p>{paid?"Your paid plan allows you to hide Ekhaya Digital attribution from your public storefront.":"Starter stores must display the Ekhaya Digital watermark. Upgrade to a paid plan to remove it."}</p><label><input type="checkbox" name="hide_ekhaya_branding" defaultChecked={paid&&settings.hide_ekhaya_branding===true} disabled={!paid}/> Hide “Powered by Ekhaya Digital” watermark (paid plans only)</label></div><button className="button button-primary" type="submit">Save business profile</button></form></section></main>
}