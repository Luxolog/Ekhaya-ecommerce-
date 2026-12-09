import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowed = new Set(["new","contacted","quoted","accepted","declined","converted","closed"]);

export async function POST(request: Request) {
  const url = new URL(request.url);
  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({error:"Invalid enquiry update."},{status:400}); }

  const storeId = String(form.get("storeId") || "");
  const enquiryId = String(form.get("enquiryId") || "");
  const status = String(form.get("status") || "");
  if (!/^[0-9a-f-]{36}$/i.test(storeId) || !/^[0-9a-f-]{36}$/i.test(enquiryId) || !allowed.has(status)) {
    return NextResponse.json({error:"Invalid enquiry update."},{status:400});
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return NextResponse.json({error:"Invalid request origin."},{status:403});
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({error:"Cross-site requests are not allowed."},{status:403});
  }

  const destination = new URL("/dashboard/stores/"+storeId+"/enquiries",url);
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login",url),{status:303});

  const {data:store} = await supabase.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle();
  if (!store) return NextResponse.json({error:"Store not found."},{status:404});
  const isOwner = store.owner_user_id === user.id;
  const {data:membership} = isOwner ? {data:null} : await supabase.from("store_members")
    .select("role").eq("store_id",storeId).eq("user_id",user.id).in("role",["owner","admin","manager"]).maybeSingle();
  if (!isOwner && !membership) return NextResponse.json({error:"You are not authorised to manage this store."},{status:403});

  const {data:updated,error} = await supabase.from("store_enquiries").update({status})
    .eq("id",enquiryId).eq("store_id",storeId).select("id").maybeSingle();
  if (error) return NextResponse.json({error:"Unable to update this enquiry."},{status:500});
  if (!updated) return NextResponse.json({error:"Enquiry not found or access denied."},{status:404});
  return NextResponse.redirect(destination,{status:303});
}
