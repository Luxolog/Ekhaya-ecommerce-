"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveStoreProfile(storeId:string,fd:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw new Error("Please sign in.");
 const [{data:store},{data:member}]=await Promise.all([s.from("stores").select("id,owner_user_id,logo_url").eq("id",storeId).maybeSingle(),s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);
 if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))throw new Error("You cannot manage this store.");
 const email=String(fd.get("email")??"").trim().toLowerCase(),phone=String(fd.get("phone")??"").trim(),whatsapp=String(fd.get("whatsapp")??"").trim(),address=String(fd.get("address")??"").trim(),collection=String(fd.get("collection_address")??"").trim(),instructions=String(fd.get("collection_instructions")??"").trim();
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Enter a valid customer contact email.");
 if(email.length>254||phone.length>40||whatsapp.length>40||address.length>500||collection.length>500||instructions.length>1000)throw new Error("One or more fields are too long.");
 const update:any={public_contact_email:email||null,public_contact_phone:phone||null,public_whatsapp:whatsapp||null,public_business_address:address||null,collection_address:collection||null,collection_instructions:instructions||null};
 const file=fd.get("logo");if(file instanceof File&&file.size>0){if(!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)||file.size>5*1024*1024)throw new Error("Upload a JPG, PNG, WebP or AVIF logo under 5 MB.");const ext=file.type==="image/jpeg"?"jpg":file.type.split("/")[1];const path=`${storeId}/store-logo.${ext}`;const {error:uploadError}=await s.storage.from("store-assets").upload(path,file,{upsert:true,contentType:file.type});if(uploadError)throw new Error("Logo upload failed. Please try again.");const {data}=s.storage.from("store-assets").getPublicUrl(path);update.logo_url=data.publicUrl;}
 const {error}=await s.from("stores").update(update).eq("id",storeId);if(error)throw new Error("Could not save store profile.");
 revalidatePath(`/dashboard/stores/${storeId}`);revalidatePath(`/s/${String(fd.get("slug")??"")}`);
 redirect(`/dashboard/stores/${storeId}/settings/profile?saved=1`);
}
