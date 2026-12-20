import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=(await createClient()) as any;const {data:auth}=await supabase.auth.getUser();if(!auth.user)return NextResponse.json({error:"Unauthorized"},{status:401});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 const dueDate=body.due_date;if(dueDate!==null&&(typeof dueDate!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)||Number.isNaN(Date.parse(dueDate))))return NextResponse.json({error:"Due date must be YYYY-MM-DD or null."},{status:400});
 const {data:invoice,error:lookupError}=await supabase.from("elevate_invoices").select("id,store_id,status").eq("id",id).eq("owner_user_id",auth.user.id).maybeSingle();if(lookupError||!invoice)return NextResponse.json({error:"Invoice not found or access denied."},{status:404});if(invoice.status==="cancelled")return NextResponse.json({error:"Cancelled invoices cannot be updated."},{status:400});
 const {data,error}=await supabase.from("elevate_invoices").update({due_date:dueDate}).eq("id",id).eq("owner_user_id",auth.user.id).eq("store_id",invoice.store_id).select("id,due_date").maybeSingle();if(error||!data)return NextResponse.json({error:"Could not save invoice due date."},{status:500});return NextResponse.json({invoice:data});
}
