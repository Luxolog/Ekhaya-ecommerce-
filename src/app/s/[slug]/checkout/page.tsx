import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const {data:shipping}=await supabase.from("storefront_shipping_settings").select("*").eq("store_id",store.id ?? "").maybeSingle();
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">SECURE ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Complete your details to send your order to the store.</p><CheckoutClient storeSlug={slug} currency={store.currency ?? 'ZAR'} shipping={{enabled:delivery.enabled ?? false,method:delivery.method ?? 'quote',fee:delivery.fee ?? 0,free_threshold:delivery.free_threshold ?? null,delivery_name:delivery.delivery_name ?? 'Delivery',notes:delivery.notes ?? ''}}/></section></StorefrontShell>;
}
