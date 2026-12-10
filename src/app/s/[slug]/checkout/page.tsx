import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { StorefrontShell } from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const admin=createAdminClient();
 const [{data:shipping},{data:ownerStore}]=await Promise.all([
  supabase.from("storefront_shipping_settings").select("*").eq("store_id",store.id).maybeSingle(),
  admin.from("stores").select("owner_user_id,settings,storefront_appearance").eq("id",store.id).maybeSingle()
 ]);
 let planCode="free";
 if(ownerStore?.owner_user_id){
  const {data:subscription}=await admin.from("store_subscriptions").select("plan_code").eq("user_id",ownerStore.owner_user_id).in("status",["active","trialing"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
  planCode=subscription?.plan_code??"free";
 }
 const offlineOnly=planCode==="free";
 const rawSettings=ownerStore?.settings&&typeof ownerStore.settings==="object"&&!Array.isArray(ownerStore.settings)?ownerStore.settings as Record<string,unknown>:{};
 const rawOffline=rawSettings.offline_payment&&typeof rawSettings.offline_payment==="object"&&!Array.isArray(rawSettings.offline_payment)?rawSettings.offline_payment as Record<string,unknown>:{};
 const offlinePaymentDetails=rawOffline.bank_name&&rawOffline.account_name&&rawOffline.account_number&&rawOffline.branch_code?{
  bankName:String(rawOffline.bank_name),
  accountName:String(rawOffline.account_name),
  accountNumber:String(rawOffline.account_number),
  branchCode:String(rawOffline.branch_code),
  accountType:String(rawOffline.account_type??"cheque"),
  referenceInstruction:String(rawOffline.reference_instruction??"Use your order number as the payment reference."),
  additionalInstructions:String(rawOffline.additional_instructions??"")
 }:null;
 const appearance=ownerStore?.storefront_appearance&&typeof ownerStore.storefront_appearance==="object"&&!Array.isArray(ownerStore.storefront_appearance)?ownerStore.storefront_appearance as Record<string,unknown>:{};
 const eftEnabled=!offlineOnly&&appearance.eft_enabled===true;
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Complete your details to send your order to the store.</p><CheckoutClient storeSlug={slug} currency={store.currency} shipping={delivery} offlineOnly={offlineOnly} offlinePaymentDetails={offlinePaymentDetails} eftEnabled={eftEnabled}/></section></StorefrontShell>;
}
