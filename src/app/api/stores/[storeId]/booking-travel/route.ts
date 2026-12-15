import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function authorisedStore(storeId:string) {
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user)return {response:NextResponse.json({error:"Please sign in first."},{status:401})};
  const [{data:store},{data:membership}]=await Promise.all([
    db.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle(),
    db.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
  ]);
  if(!store || (store.owner_user_id!==user.id && !["owner","admin"].includes(membership?.role??"")))
    return {response:NextResponse.json({error:"You do not have permission to manage this store."},{status:403})};
  const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
  const travel=settings.booking_travel&&typeof settings.booking_travel==="object"&&!Array.isArray(settings.booking_travel)?settings.booking_travel as Record<string,unknown>:{};
  return {db,store,settings,travel};
}

export async function GET(_request:Request,{params}:{params:Promise<{storeId:string}>}) {
  const {storeId}=await params; const result=await authorisedStore(storeId);
  if("response" in result)return result.response;
  return NextResponse.json({settings:{enabled:result.travel.enabled===true,origin_address:typeof result.travel.origin_address==="string"?result.travel.origin_address:"",origin_label:typeof result.travel.origin_label==="string"?result.travel.origin_label:"Office / business address"}});
}

export async function PUT(request:Request,{params}:{params:Promise<{storeId:string}>}) {
  const {storeId}=await params; const result=await authorisedStore(storeId);
  if("response" in result)return result.response;
  const body=await request.json().catch(()=>null) as {enabled?:boolean;origin_address?:string;origin_label?:string}|null;
  if(!body||typeof body.enabled!=="boolean"||typeof body.origin_address!=="string"||body.origin_address.trim().length<8||body.origin_address.trim().length>300)
    return NextResponse.json({error:"Enter a complete office or business starting address (8–300 characters)."}, {status:400});
  const origin_label=typeof body.origin_label==="string"?body.origin_label.trim().slice(0,80):"Office / business address";
  const booking_travel={...result.travel,enabled:body.enabled,origin_address:body.origin_address.trim(),origin_label:origin_label||"Office / business address",updated_at:new Date().toISOString()};
  const {error}=await result.db.from("stores").update({settings:{...result.settings,booking_travel}}).eq("id",storeId);
  if(error)return NextResponse.json({error:"Could not save the booking travel address."},{status:400});
  return NextResponse.json({success:true,settings:{enabled:booking_travel.enabled,origin_address:booking_travel.origin_address,origin_label:booking_travel.origin_label}});
}
