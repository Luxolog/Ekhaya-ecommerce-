"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveShippingSettings(storeId:string,formData:FormData){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)throw new Error("Please sign in to manage shipping.");
 const [{data:store},{data:membership}]=await Promise.all([
  supabase.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle(),
  supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
 ]);
 if(!store|| (store.owner_user_id!==user.id && !["owner","admin"].includes(membership?.role??"")))throw new Error("You do not have permission to manage this store.");
 const enabled=formData.get("enabled")==="on";
 const method=String(formData.get("method")??"flat_rate");
 const fee=Number(formData.get("fee"));
 const thresholdRaw=String(formData.get("free_threshold")??"").trim();
 const threshold=thresholdRaw===""?null:Number(thresholdRaw);
 const deliveryName=String(formData.get("delivery_name")??"").trim().slice(0,60);
 const notes=String(formData.get("notes")??"").trim().slice(0,500);
 if(!["flat_rate","free_shipping","quote"].includes(method))throw new Error("Choose a valid delivery method.");
 if(method==="flat_rate"&&(!Number.isFinite(fee)||fee<0||fee>100000))throw new Error("Enter a valid delivery fee.");
 if(threshold!==null&&(!Number.isFinite(threshold)||threshold<0||threshold>1000000))throw new Error("Enter a valid free-delivery threshold.");
 const settings=(store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings:{}) as Record<string,unknown>;
 const shipping={enabled,method,fee:method==="flat_rate"?Math.round(fee*100)/100:0,free_threshold:threshold===null?null:Math.round(threshold*100)/100,delivery_name:deliveryName||"Standard delivery",notes};
 const {error}=await supabase.from("stores").update({settings:{...settings,shipping}}).eq("id",storeId);
 if(error)throw new Error("Could not save delivery settings: "+error.message);
 revalidatePath(`/dashboard/stores/${storeId}/settings/shipping`);
 revalidatePath(`/dashboard/stores/${storeId}`);
 redirect(`/dashboard/stores/${storeId}?notice=${encodeURIComponent("Delivery settings saved successfully.")}`);
}
