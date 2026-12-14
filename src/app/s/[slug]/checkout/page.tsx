import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const {data:shippingData}=await supabase.rpc("get_public_store_shipping_settings",{p_store_slug:slug});
 const delivery=(shippingData??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""}) as {enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">SECURE ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Complete your details to send your order to the store.</p><CheckoutClient storeSlug={slug} currency={store.currency} shipping={delivery}/></section></StorefrontShell>;
}
