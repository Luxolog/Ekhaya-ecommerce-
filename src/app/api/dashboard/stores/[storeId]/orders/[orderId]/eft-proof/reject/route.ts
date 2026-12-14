import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{storeId:string;orderId:string}>}){
 const origin=request.headers.get("origin");
 if(!origin)return NextResponse.json({error:"A same-origin request is required."},{status:403});
 try{if(new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"Cross-origin proof actions are not allowed."},{status:403});}
 catch{return NextResponse.json({error:"Invalid request origin."},{status:403});}
 const {storeId,orderId}=await params;
 const body=await request.json().catch(()=>null) as {reason?:unknown}|null;
 const reason=typeof body?.reason==="string"?body.reason.trim():"";
 if(!/^[0-9a-f-]{36}$/i.test(storeId)||!/^[0-9a-f-]{36}$/i.test(orderId)||reason.length<5||reason.length>500)
  return NextResponse.json({error:"Provide a clear rejection reason."},{status:400});
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {data:store}=await supabase.from("stores").select("id,owner_user_id").eq("id",storeId).maybeSingle();
 if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 const {data:member}=await supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle();
 if(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??""))return NextResponse.json({error:"Not authorised."},{status:403});
 const admin=createAdminClient();
 const {data:proof}=await admin.from("eft_payment_proofs").select("id,status").eq("order_id",orderId).eq("store_id",storeId).maybeSingle();
 if(!proof||proof.status!=="submitted")return NextResponse.json({error:"There is no submitted proof awaiting review."},{status:409});
 const {data:updatedProof,error}=await admin.from("eft_payment_proofs").update({status:"rejected",rejection_reason:reason,reviewed_at:new Date().toISOString(),reviewed_by:user.id,updated_at:new Date().toISOString()}).eq("id",proof.id).eq("status","submitted").select("id").maybeSingle();
 if(error)return NextResponse.json({error:"Could not update proof status."},{status:500});
 if(!updatedProof)return NextResponse.json({error:"This proof has already been reviewed. Refresh the order and try again."},{status:409});
 return NextResponse.json({ok:true,status:"rejected"});
}
