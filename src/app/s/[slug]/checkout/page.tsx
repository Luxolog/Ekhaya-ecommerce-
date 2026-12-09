import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const {data:planCode,error:planError}=await supabase.rpc("get_storefront_plan",{p_store_slug:slug});
 if(planError||!planCode)notFound();
 if(planCode==="free")redirect("/s/"+slug+"/cart");
 const {data:shipping}=await supabase.from("storefront_shipping_settings").select("*").eq("store_id",store.id).maybeSingle();
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 const appearance=store.storefront_appearance&&typeof store.storefront_appearance==="object"&&!Array.isArray(store.storefront_appearance)?store.storefront_appearance as Record<string,unknown>:{};
 const rawEft=appearance.eft&&typeof appearance.eft==="object"&&!Array.isArray(appearance.eft)?appearance.eft as Record<string,unknown>:{};
 const eftSettings={enabled:rawEft.enabled===true,bank_name:String(rawEft.bank_name??""),account_name:String(rawEft.account_name??""),account_number:String(rawEft.account_number??""),account_type:String(rawEft.account_type??""),branch_code:String(rawEft.branch_code??""),reference:String(rawEft.reference??"Use your order number as payment reference"),instructions:String(rawEft.instructions??"")};
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">SECURE ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Complete your details to send your order to the store.</p><CheckoutClient storeSlug={slug} currency={store.currency} shipping={delivery} eftSettings={eftSettings}/></section></StorefrontShell>;
}
