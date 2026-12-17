import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const supabase=await createClient();
 const {data:store}=await supabase.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const {data:shipping}=await supabase.from("storefront_shipping_settings").select("*").eq("store_id",store.id).maybeSingle();
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 const {data:configStore}=await supabase.from("stores").select("settings").eq("id",store.id).maybeSingle();\n const storeSettings=configStore?.settings&&typeof configStore.settings==="object"&&!Array.isArray(configStore.settings)?configStore.settings as Record<string,unknown>:{};\n const websiteSettings=storeSettings.website&&typeof storeSettings.website==="object"&&!Array.isArray(storeSettings.website)?storeSettings.website as {industry?:string}:{};\n const isDrivingSchool=websiteSettings.industry==="driving_school"||websiteSettings.industry==="driving";
 const eft = { bankName: process.env.INGANATHI_EFT_BANK_NAME || "Bank details to be supplied by Inganathi Academy", accountHolder: process.env.INGANATHI_EFT_ACCOUNT_HOLDER || "Account holder to be configured", accountNumber: process.env.INGANATHI_EFT_ACCOUNT_NUMBER || "Account number to be configured", branchCode: process.env.INGANATHI_EFT_BRANCH_CODE || "Branch code to be configured", accountType: process.env.INGANATHI_EFT_ACCOUNT_TYPE || "Account type to be configured", popEmail: process.env.INGANATHI_POP_EMAIL || "POP email address to be configured" };
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">{isDrivingSchool ? "EFT PAYMENT INSTRUCTIONS" : "SECURE ORDER DETAILS"}</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">{isDrivingSchool ? "Review your selected service and follow the academy’s manual EFT payment instructions." : "Complete your details to send your order to the store."}</p><CheckoutClient storeSlug={slug} currency={store.currency} shipping={delivery} isDrivingSchool={isDrivingSchool} eft={eft}/></section></StorefrontShell>;
}
