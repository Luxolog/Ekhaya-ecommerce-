import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveShippingSettings } from "./actions";

export default async function ShippingSettingsPage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,settings").eq("id",storeId).maybeSingle();
 if(!store)notFound();
 const websiteSettings=settings.website&&typeof settings.website==="object"&&!Array.isArray(settings.website)?settings.website as {industry?:string;businessType?:string}:{};\n const isDrivingSchool=websiteSettings.industry==="driving_school"||websiteSettings.industry==="driving";
 const isWebsiteBusiness=websiteSettings.businessType==="website"||websiteSettings.businessType==="website_shop"||isDrivingSchool;
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const shipping=settings.shipping&&typeof settings.shipping==="object"&&!Array.isArray(settings.shipping)?settings.shipping as Record<string,unknown>:{};
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
 <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div>{isWebsiteBusiness ? <><h1>Service fulfilment</h1><div className="empty-state"><strong>{isDrivingSchool?"No parcel delivery for driving lessons or learner services.":"This business website does not use standard retail shipping."}</strong><p>Customers arrange lessons, certificate support, appointments or other services directly with the business. No delivery or collection fee should be added to these offerings.</p><Link className="button button-outline" href={`/dashboard/stores/${storeId}`}>Back to website overview →</Link></div></> : <><h1>Delivery & shipping</h1><p className="dashboard-lead">Choose how delivery charges are handled for customer orders. These settings apply to new orders.</p>
 <form action={saveShippingSettings.bind(null,storeId)} className="shipping-settings-form">
 <label className="shipping-toggle"><input type="checkbox" name="enabled" defaultChecked={shipping.enabled===true}/><span><strong>Enable delivery charges</strong><small>When disabled, orders are submitted without a delivery charge. You can still arrange delivery separately.</small></span></label>
 <section className="product-form-section"><h2>Delivery method</h2><label className="shipping-field">How do you charge for delivery?<select name="method" defaultValue={String(shipping.method??"flat_rate")}><option value="flat_rate">Flat delivery fee</option><option value="free_shipping">Free delivery</option><option value="quote">Merchant confirms delivery fee</option></select></label>
 <div className="product-form-grid"><label>Delivery fee (ZAR)<input name="fee" type="number" min="0" max="100000" step="0.01" defaultValue={Number(shipping.fee??0)} /><small>Used for flat-fee delivery only.</small></label><label>Free delivery from (optional)<input name="free_threshold" type="number" min="0" max="1000000" step="0.01" defaultValue={shipping.free_threshold==null?"":String(shipping.free_threshold)}/><small>Orders at or above this amount receive free delivery.</small></label><label className="field-wide">Delivery name<input name="delivery_name" maxLength={60} defaultValue={String(shipping.delivery_name??"Standard delivery")} placeholder="e.g. Standard courier"/></label><label className="field-wide">Delivery notes for customers<textarea name="notes" rows={3} maxLength={500} defaultValue={String(shipping.notes??"")} placeholder="e.g. Delivery takes 2–5 business days."/></label></div></section>
 <p className="pricing-footnote">Delivery charges are calculated automatically for new checkout orders. Orders remain unpaid until a payment method is enabled and payment is confirmed.</p>
 <button className="button button-primary" type="submit">Save delivery settings</button></form></>}</section></main>;
}
