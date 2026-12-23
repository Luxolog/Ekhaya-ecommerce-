"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveBusinessMode(storeId:string,formData:FormData){
 const mode=String(formData.get("commerce_mode")??"");
 if(!["website","online_store"].includes(mode))throw new Error("Choose website or online store.");
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)throw new Error("Please sign in to manage this business.");
 const [{data:store},{data:membership}]=await Promise.all([
  supabase.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle(),
  supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
 ]);
 if(!store||(store.owner_user_id!==user.id&&!["owner","admin"].includes(membership?.role??"")))throw new Error("You do not have permission to manage this business.");
 const settings=(store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings:{}) as Record<string,unknown>;
 const {error}=await supabase.from("stores").update({settings:{...settings,commerce_mode:mode}}).eq("id",storeId);
 if(error)throw new Error("Could not save business mode: "+error.message);
 revalidatePath(`/dashboard/stores/${storeId}`);
 revalidatePath(`/dashboard/stores/${storeId}/settings/business-mode`);
 revalidatePath(`/s/${String((store as {slug?:string}).slug??"")}`);
}
