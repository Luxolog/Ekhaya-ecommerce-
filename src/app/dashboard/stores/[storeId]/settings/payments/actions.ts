"use server";
import "server-only";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import type {SupabaseClient} from "@supabase/supabase-js";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {encryptSmtpPassword} from "@/lib/smtp-vault";
async function check(storeId:string){
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)throw new Error("Please sign in.");
 const [{data:store},{data:member}]=await Promise.all([
  s.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle(),
  s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
 ]);
 if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))throw new Error("You cannot manage this store's payments.");
 const admin=createAdminClient();
 const {data:subscription}=await admin.from("store_subscriptions").select("plan_code").eq("user_id",store.owner_user_id).in("status",["active","trialing","past_due"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
 return {s,planCode:subscription?.plan_code??"free"};
}
export async function savePaymentCredentials(storeId:string,fd:FormData){
 const {s,planCode}=await check(storeId);
 const provider=String(fd.get("provider")??"");
 const environment=String(fd.get("environment")??"sandbox");
 if(!["growth","business","scale"].includes(planCode))throw new Error("Online payment gateways are not available on the Free plan. Free stores can accept offline EFT/offline payments only.");
 if(!["payfast","paystack"].includes(provider)||!["sandbox","live"].includes(environment))throw new Error("Invalid gateway selection.");
 const fields=provider==="payfast"?["merchant_id","merchant_key","passphrase"]:["public_key","secret_key"];
 const creds:Record<string,string>={};
 for(const f of fields)creds[f]=String(fd.get(f)??"").trim();
 if(fields.some(f=>!creds[f]))throw new Error("Complete all required gateway credentials.");
 if(provider==="payfast"&&(!/^\d+$/.test(creds.merchant_id)||creds.merchant_key.length<8))throw new Error("Check the PayFast merchant ID and merchant key.");
 if(provider==="paystack"&&(!creds.public_key.startsWith(environment==="live"?"pk_live_":"pk_test_")||!creds.secret_key.startsWith(environment==="live"?"sk_live_":"sk_test_")))throw new Error("Your Paystack key prefixes do not match the selected environment.");
 const enc=encryptSmtpPassword(JSON.stringify(creds));
 const db=s as unknown as SupabaseClient;
 const {error}=await db.rpc("save_store_payment_secret",{p_store_id:storeId,p_provider:provider,p_ciphertext:enc.password_ciphertext,p_iv:enc.password_iv,p_tag:enc.password_auth_tag,p_environment:environment});
 if(error)throw new Error("Could not securely save payment credentials.");
 revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
}


export async function saveOfflinePaymentDetails(storeId:string,fd:FormData){
 const {s}=await check(storeId);
 const details={
  bank_name:String(fd.get("bank_name")??"").trim().slice(0,80),
  account_name:String(fd.get("account_name")??"").trim().slice(0,100),
  account_number:String(fd.get("account_number")??"").replace(/\s+/g,"").slice(0,24),
  branch_code:String(fd.get("branch_code")??"").replace(/\s+/g,"").slice(0,8),
  account_type:String(fd.get("account_type")??"").trim(),
  reference_instruction:String(fd.get("reference_instruction")??"").trim().slice(0,200),
  additional_instructions:String(fd.get("additional_instructions")??"").trim().slice(0,500)
 };
 const hasAny=Boolean(details.bank_name||details.account_name||details.account_number||details.branch_code);
 if(hasAny){
  if(!details.bank_name||!details.account_name||!details.account_number||!details.branch_code)
   throw new Error("Complete the bank name, account holder, account number and branch code.");
  if(!/^[0-9]{5,24}$/.test(details.account_number))
   throw new Error("Enter a valid account number using 5 to 24 digits.");
  if(!/^[0-9]{4,8}$/.test(details.branch_code))
   throw new Error("Enter a valid branch code using 4 to 8 digits.");
  if(!["cheque","savings","transmission","business"].includes(details.account_type))
   throw new Error("Choose a valid account type.");
 }
 const db=s as unknown as SupabaseClient;
 const {data:store,error:readError}=await db.from("stores").select("settings,storefront_appearance,slug").eq("id",storeId).single();
 if(readError||!store)throw new Error("Could not load store settings.");
 const current=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const payment=current.payment&&typeof current.payment==="object"&&!Array.isArray(current.payment)?current.payment as Record<string,unknown>:{};
 const eft=hasAny?{bank_name:details.bank_name,account_name:details.account_name,account_number:details.account_number,branch_code:details.branch_code,account_type:details.account_type,reference:details.reference_instruction,instructions:details.additional_instructions}:null;
 const nextSettings={...current,offline_payment:hasAny?details:null,payment:{...payment,eft}};
 const admin=createAdminClient();
 const appearance=store.storefront_appearance&&typeof store.storefront_appearance==="object"&&!Array.isArray(store.storefront_appearance)?store.storefront_appearance as Record<string,unknown>:{};
 const {error}=await admin.from("stores").update({settings:nextSettings,storefront_appearance:{...appearance,eft_enabled:hasAny}}).eq("id",storeId).eq("owner_user_id",(await s.auth.getUser()).data.user?.id);
 if(error)throw new Error("Could not save offline EFT details. Please try again.");
 const {data:verified,error:verifyError}=await admin.from("stores").select("settings").eq("id",storeId).maybeSingle();
 const saved=verified?.settings&&typeof verified.settings==="object"&&!Array.isArray(verified.settings)?(verified.settings as Record<string,unknown>).offline_payment:null;
 const savedDetails=saved&&typeof saved==="object"&&!Array.isArray(saved)?saved as Record<string,unknown>:null;
 const matches=hasAny?Boolean(savedDetails&&Object.entries(details).every(([key,value])=>savedDetails[key]===value)):saved===null;
 if(verifyError||!matches)throw new Error("EFT details could not be verified after saving. Please try again.");
 revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
 revalidatePath(`/s/${store.slug}/checkout`);
 redirect(`/dashboard/stores/${storeId}/settings/payments?saved=offline`);
}

export async function saveEftPaymentDetails(storeId:string,fd:FormData){
 const {s,planCode}=await check(storeId);
 if(!["growth","business","scale"].includes(planCode))throw new Error("EFT checkout is available on paid plans only. Free stores can continue using offline payment details.");
 const enabled=fd.get("eft_enabled")==="on";
 const details={
  bank_name:String(fd.get("eft_bank_name")??"").trim().slice(0,80),
  account_name:String(fd.get("eft_account_name")??"").trim().slice(0,100),
  account_number:String(fd.get("eft_account_number")??"").replace(/\s+/g,"").slice(0,24),
  account_type:String(fd.get("eft_account_type")??"").trim(),
  branch_code:String(fd.get("eft_branch_code")??"").replace(/\s+/g,"").slice(0,8),
  reference:String(fd.get("eft_reference")??"").trim().slice(0,200),
  instructions:String(fd.get("eft_instructions")??"").trim().slice(0,500)
 };
 if(enabled){
  if(!details.bank_name||!details.account_name||!details.account_number||!details.account_type)
   throw new Error("Complete the bank name, account holder, account number and account type before enabling EFT checkout.");
  if(!/^[0-9]{5,24}$/.test(details.account_number))throw new Error("Enter a valid account number using 5 to 24 digits.");
  if(!["cheque","savings","transmission","business"].includes(details.account_type))throw new Error("Choose a valid account type.");
  if(details.branch_code&&!/^[0-9]{4,8}$/.test(details.branch_code))throw new Error("Enter a valid branch code using 4 to 8 digits.");
 }
 const db=s as unknown as SupabaseClient;
 const {data:store,error:readError}=await db.from("stores").select("settings,storefront_appearance,slug").eq("id",storeId).single();
 if(readError||!store)throw new Error("Could not load store settings.");
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const payment=settings.payment&&typeof settings.payment==="object"&&!Array.isArray(settings.payment)?settings.payment as Record<string,unknown>:{};
 const appearance=store.storefront_appearance&&typeof store.storefront_appearance==="object"&&!Array.isArray(store.storefront_appearance)?store.storefront_appearance as Record<string,unknown>:{};
 const nextSettings={...settings,payment:{...payment,eft:enabled?details:null}};
 const nextAppearance={...appearance,eft_enabled:enabled};
 const {error}=await db.from("stores").update({settings:nextSettings,storefront_appearance:nextAppearance}).eq("id",storeId);
 if(error)throw new Error("Could not save EFT checkout settings.");
 revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
 revalidatePath(`/s/${store.slug}/checkout`);
 redirect(`/dashboard/stores/${storeId}/settings/payments?saved=eft`);
}
