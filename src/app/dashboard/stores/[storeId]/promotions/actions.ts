"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireStoreManager(storeId:string){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Please sign in.");
 const [{data:store},{data:membership}]=await Promise.all([supabase.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle(),supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);
 if(!store||(store.owner_user_id!==user.id&&![ "owner","admin"].includes(membership?.role??"")))throw new Error("You do not have permission to manage this store.");return supabase;
}
export async function createDiscountCode(storeId:string,formData:FormData){
 const supabase=await requireStoreManager(storeId);const code=String(formData.get("code")??"").trim().toUpperCase().replace(/\\s+/g,"").slice(0,40);const type=String(formData.get("discount_type")??"percentage");const value=Number(formData.get("discount_value"));const minimum=Number(formData.get("minimum_subtotal")??0);const limitRaw=String(formData.get("usage_limit")??"").trim();const limit=limitRaw===""?null:Number(limitRaw);const startRaw=String(formData.get("starts_at")??"").trim();const endRaw=String(formData.get("expires_at")??"").trim();
 if(!/^[A-Z0-9_-]{3,40}$/.test(code))throw new Error("Code must be 3–40 letters, numbers, hyphens or underscores.");if(!["percentage","fixed"].includes(type))throw new Error("Choose percentage or fixed amount.");if(!Number.isFinite(value)||value<=0||(type==="percentage"&&value>100)||(type==="fixed"&&value>100000))throw new Error("Enter a valid discount amount.");if(!Number.isFinite(minimum)||minimum<0||minimum>1000000)throw new Error("Enter a valid minimum basket amount.");if(limit!==null&&(!Number.isInteger(limit)||limit<1||limit>1000000))throw new Error("Usage limit must be a positive whole number.");const starts=startRaw?new Date(startRaw).toISOString():null;const expires=endRaw?new Date(endRaw).toISOString():null;if((starts&&Number.isNaN(Date.parse(starts)))||(expires&&Number.isNaN(Date.parse(expires)))||(starts&&expires&&Date.parse(expires)<=Date.parse(starts)))throw new Error("Check the promotion start and expiry dates.");
 const db = supabase as unknown as { from: (table: string) => any };
 const {error}=await db.from("store_discount_codes").insert({store_id:storeId,code,discount_type:type,discount_value:value,minimum_subtotal:minimum,usage_limit:limit,starts_at:starts,expires_at:expires,active:true});if(error)throw new Error(error.code==="23505"?"That code already exists for this store.":"Could not save coupon: "+error.message);revalidatePath("/dashboard/stores/"+storeId+"/promotions");redirect("/dashboard/stores/"+storeId+"/promotions?notice="+encodeURIComponent("Discount code created."));
}
export async function toggleDiscountCode(storeId:string,id:string,active:boolean){const supabase=await requireStoreManager(storeId);const db = supabase as unknown as { from: (table: string) => any };const {error}=await db.from("store_discount_codes").update({active,updated_at:new Date().toISOString()}).eq("id",id).eq("store_id",storeId);if(error)throw new Error("Could not update code: "+error.message);revalidatePath("/dashboard/stores/"+storeId+"/promotions");}
