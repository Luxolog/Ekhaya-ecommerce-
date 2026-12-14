import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
export const runtime="nodejs";
const MAX=5*1024*1024;
export async function POST(request:Request){
 try{
  const declared=Number(request.headers.get("content-length")||"0");
  if(declared>5.5*1024*1024)return NextResponse.json({error:"Proof must be no larger than 5 MB."},{status:413});
  const form=await request.formData();
  const orderId=form.get("orderId"),token=form.get("proofToken"),file=form.get("proof");
  if(typeof orderId!=="string"||!/^[0-9a-f-]{36}$/i.test(orderId)||typeof token!=="string"||!/^[0-9a-f]{64}$/.test(token)||!(file instanceof File))
   return NextResponse.json({error:"Invalid proof submission."},{status:400});
  if(file.size<1||file.size>MAX) return NextResponse.json({error:"Proof must be no larger than 5 MB."},{status:400});
  const allowed=new Map([["application/pdf","pdf"],["image/jpeg","jpg"],["image/png","png"]]);
  const ext=allowed.get(file.type); if(!ext) return NextResponse.json({error:"Only PDF, JPG or PNG files are accepted."},{status:415});
  const bytes=new Uint8Array(await file.arrayBuffer());
  const valid=file.type==="application/pdf"?new TextDecoder().decode(bytes.slice(0,5))==="%PDF-":
   file.type==="image/jpeg"?bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff:
   bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47;
  if(!valid) return NextResponse.json({error:"The file content does not match its selected format."},{status:415});
  const admin=createAdminClient(),hash=createHash("sha256").update(token).digest("hex");
  const {data:cap}=await admin.from("eft_proof_tokens").select("order_id").eq("order_id",orderId).eq("token_hash",hash).gt("expires_at",new Date().toISOString()).maybeSingle();
  if(!cap)return NextResponse.json({error:"Checkout authorisation expired. Contact the store for help."},{status:403});
  const {data:order}=await admin.from("orders").select("id,store_id,status,payment_status").eq("id",orderId).maybeSingle();
  if(!order||order.payment_status!=="unpaid"||!["pending","payment_pending"].includes(order.status))return NextResponse.json({error:"This order is not awaiting EFT payment."},{status:409});
  const {data:store}=await admin.from("stores").select("storefront_appearance").eq("id",order.store_id).maybeSingle();
  const appearance=store?.storefront_appearance&&typeof store.storefront_appearance==="object"?store.storefront_appearance as Record<string,unknown>:{};
  if(appearance.eft_enabled!==true)return NextResponse.json({error:"EFT is not enabled for this store."},{status:409});
  const {data:existing}=await admin.from("eft_payment_proofs").select("id,status,storage_path").eq("order_id",orderId).maybeSingle();
  if(existing&&existing.status!=="rejected")return NextResponse.json({error:"A proof has already been submitted for this order."},{status:409});
  const path=`${order.store_id}/${orderId}/${randomUUID()}.${ext}`;
  const {error:uploadError}=await admin.storage.from("eft-payment-proofs").upload(path,bytes,{contentType:file.type,upsert:false});
  if(uploadError)return NextResponse.json({error:"Could not securely store your proof. Please try again."},{status:500});
  const row={order_id:orderId,store_id:order.store_id,storage_path:path,original_filename:file.name.replace(/[\\/\\\\]/g,"_").slice(0,180)||`eft-proof.${ext}`,mime_type:file.type,file_size:file.size,status:"submitted",rejection_reason:null,submitted_at:new Date().toISOString(),reviewed_at:null,reviewed_by:null,updated_at:new Date().toISOString()};
  if (existing) {
    const { data: updated, error: updateError } = await admin
      .from("eft_payment_proofs")
      .update(row)
      .eq("id", existing.id)
      .eq("status", "rejected")
      .select("id")
      .maybeSingle();
    if (updateError || !updated) {
      await admin.storage.from("eft-payment-proofs").remove([path]);
      return NextResponse.json(
        { error: updateError ? "Could not record your proof. Please try again." : "This proof is no longer awaiting resubmission." },
        { status: updateError ? 500 : 409 }
      );
    }
  } else {
    const { error: insertError } = await admin.from("eft_payment_proofs").insert(row);
    if (insertError) {
      await admin.storage.from("eft-payment-proofs").remove([path]);
      return NextResponse.json(
        { error: insertError.code === "23505" ? "A proof has already been submitted for this order." : "Could not record your proof. Please try again." },
        { status: insertError.code === "23505" ? 409 : 500 }
      );
    }
  }
  if(existing?.storage_path)await admin.storage.from("eft-payment-proofs").remove([existing.storage_path]);
  return NextResponse.json({ok:true,status:"submitted"},{headers:{"Cache-Control":"no-store, private"}});
 }catch{return NextResponse.json({error:"Unable to submit proof of payment."},{status:500});}
}
