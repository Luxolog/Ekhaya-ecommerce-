import {NextResponse} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
export async function POST(request:Request){
 try{const body=await request.json();const orderId=body.orderId,slug=body.storeSlug,email=body.customerEmail;
 if(typeof orderId!=="string"||!/^[0-9a-f-]{36}$/i.test(orderId)||typeof slug!=="string"||slug.length>100||typeof email!=="string"||email.length>254)return NextResponse.json({error:"Enter the saved order details to view EFT instructions."},{status:400});
 const admin=createAdminClient();const {data,error}=await admin.rpc("get_storefront_order_eft_details",{p_order_id:orderId,p_store_slug:slug,p_customer_email:email});
 if(error||!data?.length)return NextResponse.json({error:error?.message||"EFT instructions are unavailable for this order."},{status:404});
 return NextResponse.json({eft:data[0]});
 }catch{return NextResponse.json({error:"Unable to load EFT instructions."},{status:500});}
}
