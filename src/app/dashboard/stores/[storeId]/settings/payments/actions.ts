"use server";
import "server-only";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {encryptSmtpPassword} from "@/lib/smtp-vault";
async function check(storeId:string){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw new Error("Please sign in.");const [{data:store},{data:member}]=await Promise.all([s.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle(),s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))throw new Error("You cannot manage this store's payments.");return s;}
export async function savePaymentCredentials(storeId:string,fd:FormData){const s=await check(storeId);const provider=String(fd.get("provider")??"");const environment=String(fd.get("environment")??"sandbox");if(!["payfast","paystack"].includes(provider)||!["sandbox","live"].includes(environment))throw new Error("Invalid gateway selection.");const fields=provider==="payfast"?["merchant_id","merchant_key","passphrase"]:["public_key","secret_key"];const creds:Record<string,string>={};for(const f of fields)creds[f]=String(fd.get(f)??"").trim();if(fields.some(f=>!creds[f]))throw new Error("Complete all required gateway credentials.");if(provider==="payfast"&&(!/^\d+$/.test(creds.merchant_id)||creds.merchant_key.length<8))throw new Error("Check the PayFast merchant ID and merchant key.");if(provider==="paystack"&&(!creds.public_key.startsWith(environment==="live"?"pk_live_":"pk_test_")||!creds.secret_key.startsWith(environment==="live"?"sk_live_":"sk_test_")))throw new Error("Your Paystack key prefixes do not match the selected environment.");const enc=encryptSmtpPassword(JSON.stringify(creds));const {error}=await (s as any).rpc("save_store_payment_secret",{p_store_id:storeId,p_provider:provider,p_ciphertext:enc.password_ciphertext,p_iv:enc.password_iv,p_tag:enc.password_auth_tag,p_environment:environment});if(error)throw new Error("Could not securely save payment credentials.");revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);}

export async function saveEftDetails(storeId:string,fd:FormData){
  const s=await check(storeId);
  const bank_name=String(fd.get("bank_name")??"").trim().slice(0,100);
  const account_name=String(fd.get("account_name")??"").trim().slice(0,120);
  const account_number=String(fd.get("account_number")??"").trim().replace(/\s/g,"").slice(0,40);
  const branch_code=String(fd.get("branch_code")??"").trim().slice(0,20);
  const account_type=String(fd.get("account_type")??"").trim().slice(0,40);
  const payment_reference=String(fd.get("payment_reference")??"").trim().slice(0,120);
  const instructions=String(fd.get("instructions")??"").trim().slice(0,500);
  if(!bank_name||!account_name||!account_number||!branch_code||!payment_reference) throw new Error("Complete bank name, account holder, account number, branch code and payment reference.");
  const {data:store}=await s.from("stores").select("settings").eq("id",storeId).maybeSingle();
  const settings=store?.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
  const existing=settings.payment_methods&&typeof settings.payment_methods==="object"?settings.payment_methods as Record<string,unknown>:{};
  const {error}=await s.from("stores").update({settings:{...settings,payment_methods:{...existing,eft:{enabled:true,bank_name,account_name,account_number,branch_code,account_type,payment_reference,instructions}}}}).eq("id",storeId);
  if(error) throw new Error("Could not save EFT details.");
  revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
  revalidatePath(`/dashboard/stores/${storeId}`);
}
