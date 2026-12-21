import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CustomerStatementPrint from "./statement-print";

export default async function ElevateCustomerStatementPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const supabase=(await createClient()) as any;
 const {data:auth}=await supabase.auth.getUser(); if(!auth.user) redirect("/login");
 const {data:customer,error}=await supabase.from("elevate_customer_account_summary").select("customer_id,store_id,owner_user_id,full_name,email,phone,billing_address,invoice_count,invoiced_total,paid_total,outstanding_balance").eq("customer_id",id).eq("owner_user_id",auth.user.id).maybeSingle();
 if(error||!customer)notFound();
 const {data:store}=await supabase.from("stores").select("name").eq("id",customer.store_id).eq("owner_user_id",auth.user.id).maybeSingle();
 const {data:invoices}=await supabase.from("elevate_invoices").select("id,invoice_number,title,total_amount,currency,status,issued_at,due_date").eq("store_id",customer.store_id).eq("owner_user_id",auth.user.id).ilike("client_email",customer.email).neq("status","cancelled").order("issued_at",{ascending:true}).limit(500);
 const invoiceIds=(invoices??[]).map((i:any)=>i.id);
 let payments:any[]=[];\n if(invoiceIds.length){const paymentResult=await supabase.from("elevate_invoice_payments").select("id,invoice_id,amount,payment_date,reference").eq("store_id",customer.store_id).eq("owner_user_id",auth.user.id).in("invoice_id",invoiceIds).order("payment_date",{ascending:true}).limit(1000);payments=paymentResult.data??[];}
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard/elevate/convert/customers">Customer Accounts</Link><span> / Statement</span></nav></header><section className="dashboard-content"><CustomerStatementPrint customer={customer} storeName={store?.name||"Business"} invoices={invoices??[]} payments={payments??[]}/><p className="elevate-disclaimer">This statement reflects merchant-entered invoices and payment records. It is not a tax invoice or bank reconciliation. Use Print and choose “Save as PDF” in your browser to create a PDF copy.</p></section></main>;
}
