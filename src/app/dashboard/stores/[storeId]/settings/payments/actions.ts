"use server";
import "server-only";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {encryptSmtpPassword} from "@/lib/smtp-vault";
async function check(storeId:string){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw new Error("Please sign in.");const [{data:store},{data:member}]=await Promise.all([s.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle(),s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))throw new Error("You cannot manage this store's payments.");return s;}
export async function savePaymentCredentials(storeId:string,fd:FormData){const s=await check(storeId);const provider=String(fd.get("provider")??"");const environment=String(fd.get("environment")??"sandbox");if(!["payfast","paystack"].includes(provider)||!["sandbox","live"].includes(environment))throw new Error("Invalid gateway selection.");const fields=provider==="payfast"?["merchant_id","merchant_key","passphrase"]:["public_key","secret_key"];const creds:Record<string,string>={};for(const f of fields)creds[f]=String(fd.get(f)??"").trim();if(fields.some(f=>!creds[f]))throw new Error("Complete all required gateway credentials.");if(provider==="payfast"&&(!/^\d+$/.test(creds.merchant_id)||creds.merchant_key.length<8))throw new Error("Check the PayFast merchant ID and merchant key.");if(provider==="paystack"&&(!creds.public_key.startsWith(environment==="live"?"pk_live_":"pk_test_")||!creds.secret_key.startsWith(environment==="live"?"sk_live_":"sk_test_")))throw new Error("Your Paystack key prefixes do not match the selected environment.");const enc=encryptSmtpPassword(JSON.stringify(creds));const rpc = s.rpc as unknown as (name: string, args: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
const {error}=await rpc("save_store_payment_secret",{p_store_id:storeId,p_provider:provider,p_ciphertext:enc.password_ciphertext,p_iv:enc.password_iv,p_tag:enc.password_auth_tag,p_environment:environment});if(error)throw new Error("Could not securely save payment credentials.");revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);}

export async function saveEftSettings(storeId:string,formData:FormData){
 const supabase=await check(storeId);
 const enabled=formData.get("enabled")==="on";
 const bankName=String(formData.get("bank_name")??"").trim().slice(0,80);
 const accountName=String(formData.get("account_name")??"").trim().slice(0,100);
 const accountNumber=String(formData.get("account_number")??"").replace(/\s/g,"").slice(0,34);
 const accountType=String(formData.get("account_type")??"").trim().slice(0,40);
 const branchCode=String(formData.get("branch_code")??"").replace(/\s/g,"").slice(0,12);
 const reference=String(formData.get("reference")??"").trim().slice(0,120);
 const instructions=String(formData.get("instructions")??"").trim().slice(0,500);
 if(enabled&&(!bankName||!accountName||!accountNumber||!accountType))throw new Error("Complete the bank name, account holder, account number and account type before enabling EFT.");
 const {data:store,error:readError}=await supabase.from("stores").select("storefront_appearance,settings").eq("id",storeId).single();
 if(readError)throw new Error("Could not load store settings.");
 const appearance=store.storefront_appearance&&typeof store.storefront_appearance==="object"&&!Array.isArray(store.storefront_appearance)?store.storefront_appearance as Record<string,unknown>:{};
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const payment=settings.payment&&typeof settings.payment==="object"&&!Array.isArray(settings.payment)?settings.payment as Record<string,unknown>:{};
 const eft={bank_name:bankName,account_name:accountName,account_number:accountNumber,account_type:accountType,branch_code:branchCode,reference,instructions};
 const {error}=await supabase.from("stores").update({
  storefront_appearance:{...appearance,eft_enabled:enabled},
  settings:{...settings,payment:{...payment,eft}}
 }).eq("id",storeId);
 if(error)throw new Error("Could not save EFT details: "+error.message);
 revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
 revalidatePath(`/dashboard/stores/${storeId}`);
}
