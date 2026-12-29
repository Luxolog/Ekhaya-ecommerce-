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
 const {data:gateways}=await supabase.from("payment_provider_connections").select("provider,status").eq("store_id",store.id ?? "");
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 const {data:storeSettings}=await supabase.from("stores").select("settings").eq("id",store.id ?? "").maybeSingle();
 const settings=storeSettings?.settings&&typeof storeSettings.settings==="object"&&!Array.isArray(storeSettings.settings)?storeSettings.settings as Record<string,unknown>:{};
 const methods=settings.payment_methods&&typeof settings.payment_methods==="object"?settings.payment_methods as Record<string,unknown>:{};
 const eft=methods.eft&&typeof methods.eft==="object"?methods.eft as Record<string,unknown>:{};
 const paymentMethods={payfast:(gateways??[]).some(g=>g.provider==="payfast"&&["connected","pending"].includes(g.status)),eft:eft.enabled===true};
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">SECURE ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Complete your details to send your order to the store.</p><CheckoutClient storeSlug={slug} currency={store.currency ?? 'ZAR'} paymentMethods={paymentMethods} shipping={{enabled:delivery.enabled ?? false,method:delivery.method ?? 'quote',fee:delivery.fee ?? 0,free_threshold:delivery.free_threshold ?? null,delivery_name:delivery.delivery_name ?? 'Delivery',notes:delivery.notes ?? ''}}/></section></StorefrontShell>;
}
