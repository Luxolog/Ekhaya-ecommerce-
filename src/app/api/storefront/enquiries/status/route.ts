import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowed = new Set(["new","contacted","quoted","accepted","declined","converted","closed"]);
export async function POST(request: Request) {
 const form = await request.formData();
 const storeId = String(form.get("storeId") || "");
 const enquiryId = String(form.get("enquiryId") || "");
 const status = String(form.get("status") || "");
 const destination = new URL("/dashboard/stores/"+storeId+"/enquiries",request.url);
 const origin = request.headers.get("origin");
 if (origin && origin !== new URL(request.url).origin) return NextResponse.json({error:"Invalid request origin."},{status:403});
 if (!/^[0-9a-f-]{36}$/i.test(storeId) || !/^[0-9a-f-]{36}$/i.test(enquiryId) || !allowed.has(status))
  return NextResponse.redirect(destination,{status:303});
 const supabase = await createClient();
 const {data:{user}} = await supabase.auth.getUser();
 if (!user) return NextResponse.redirect(new URL("/login",request.url),{status:303});
 const {data:store} = await supabase.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle();
 if (!store || store.owner_user_id !== user.id) return NextResponse.redirect(destination,{status:303});
 await supabase.from("store_enquiries").update({status}).eq("id",enquiryId).eq("store_id",storeId);
 return NextResponse.redirect(destination,{status:303});
}
