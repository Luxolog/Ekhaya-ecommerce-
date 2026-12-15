"use server";
import "server-only";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {encryptSmtpPassword} from "@/lib/smtp-vault";
async function check(storeId:string){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw new Error("Please sign in.");const [{data:store},{data:member}]=await Promise.all([s.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle(),s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))throw new Error("You cannot manage this store's payments.");return s;}
export async function savePaymentCredentials(storeId:string,fd:FormData){const s=await check(storeId);const provider=String(fd.get("provider")??"");const environment=String(fd.get("environment")??"sandbox");if(!["payfast","paystack"].includes(provider)||!["sandbox","live"].includes(environment))throw new Error("Invalid gateway selection.");const fields=provider==="payfast"?["merchant_id","merchant_key","passphrase"]:["public_key","secret_key"];const creds:Record<string,string>={};for(const f of fields)creds[f]=String(fd.get(f)??"").trim();if(fields.some(f=>!creds[f]))throw new Error("Complete all required gateway credentials.");if(provider==="payfast"&&(!/^\d+$/.test(creds.merchant_id)||creds.merchant_key.length<8))throw new Error("Check the PayFast merchant ID and merchant key.");if(provider==="paystack"&&(!creds.public_key.startsWith(environment==="live"?"pk_live_":"pk_test_")||!creds.secret_key.startsWith(environment==="live"?"sk_live_":"sk_test_")))throw new Error("Your Paystack key prefixes do not match the selected environment.");const enc=encryptSmtpPassword(JSON.stringify(creds));const {error}=await (s as any).rpc("save_store_payment_secret",{p_store_id:storeId,p_provider:provider,p_ciphertext:enc.password_ciphertext,p_iv:enc.password_iv,p_tag:enc.password_auth_tag,p_environment:environment});if(error)throw new Error("Could not securely save payment credentials.");revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);redirect(`/dashboard/stores/${storeId}/settings/payments?saved=${provider}`);}

export async function saveOfflineEftSettings(storeId:string,fd:FormData){
 const s=await check(storeId);
 const enabled=fd.get("eft_enabled")==="on";
 const bankName=String(fd.get("bank_name")??"").trim();
 const accountName=String(fd.get("account_name")??"").trim();
 const accountNumber=String(fd.get("account_number")??"").replace(/\\s+/g,"");
 const branchCode=String(fd.get("branch_code")??"").trim();
 const accountType=String(fd.get("account_type")??"").trim();
 const instructions=String(fd.get("payment_instructions")??"").trim();
 if(enabled&&(!bankName||!accountName||!accountNumber||!branchCode||!accountType))throw new Error("Complete all bank details before enabling EFT.");
 if(bankName.length>80||accountName.length>120||accountNumber.length>40||branchCode.length>20||accountType.length>40||instructions.length>500)throw new Error("One or more EFT fields are too long.");
 const {error}=await (s as any).from("store_eft_settings").upsert({store_id:storeId,enabled,bank_name:bankName,account_name:accountName,account_number:accountNumber,branch_code:branchCode,account_type:accountType,payment_instructions:instructions},{onConflict:"store_id"});
 if(error)throw new Error("Could not save EFT settings: "+error.message);
 revalidatePath(`/dashboard/stores/${storeId}/settings/payments`);
 redirect(`/dashboard/stores/${storeId}/settings/payments?saved=eft`);
}
