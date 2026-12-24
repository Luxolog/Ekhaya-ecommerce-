import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import BookingEnquiryForm from "../booking-enquiry-form";
export default async function StoreContactPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();if(!store)notFound();
 const {data:settings}=await supabase.from("stores").select("settings").eq("id",store.id).maybeSingle();
 const mode=settings?.settings&&typeof settings.settings==="object"&&!Array.isArray(settings.settings)&&(settings.settings as Record<string,unknown>).commerce_mode==="website";
 const driving=store.industry==="driving_school"||store.industry==="driving"||store.storefront_theme_id==="driving";
 if(!mode&&!driving)notFound();
 return <StorefrontShell store={store} commerceMode={mode?"website":"online_store"}><section className="public-store-section"><span className="public-store-eyebrow">VISIT · CALL · CONNECT</span><h1 style={{fontSize:"clamp(36px,5vw,58px)",margin:"16px 0"}}>Contact {store.name}</h1><p>Get in touch with {store.name} about products, services, pricing or availability.</p></section><BookingEnquiryForm storeSlug={slug}/></StorefrontShell>;
}