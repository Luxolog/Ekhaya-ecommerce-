import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WebsiteContentEditor from "./editor";

export default async function WebsiteContentPage({params}:{params:Promise<{storeId:string}>}) {
 const {storeId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle();if(!store||store.owner_user_id!==user.id)notFound();
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const initial=settings.websiteContent&&typeof settings.websiteContent==="object"&&!Array.isArray(settings.websiteContent)?settings.websiteContent as Record<string,string>:{};
 return <WebsiteContentEditor storeId={storeId} initial={initial}/>;
}
