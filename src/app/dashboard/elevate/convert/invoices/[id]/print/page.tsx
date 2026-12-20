import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import InvoicePrint from "./invoice-print";
export default async function ElevateInvoicePrintPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=(await createClient()) as any;const {data:auth}=await supabase.auth.getUser();if(!auth.user)redirect("/login");
 const {data:invoice,error}=await supabase.from("elevate_invoices").select("id,store_id,owner_user_id,invoice_number,client_name,client_email,title,scope,terms,subtotal,tax_amount,total_amount,currency,status,issued_at,due_date").eq("id",id).eq("owner_user_id",auth.user.id).maybeSingle();if(error||!invoice)notFound();
 const {data:store}=await supabase.from("stores").select("name").eq("id",invoice.store_id).eq("owner_user_id",auth.user.id).maybeSingle();
 const {data:payments}=await supabase.from("elevate_invoice_payments").select("id,amount,payment_date,reference").eq("invoice_id",invoice.id).eq("owner_user_id",auth.user.id).order("payment_date",{ascending:true}).limit(1000);
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard/elevate/convert/invoices">Invoices & Sales</Link><span> / Invoice</span></nav></header><section className="dashboard-content"><InvoicePrint invoice={invoice} storeName={store?.name||"Business"} payments={payments??[]}/><p className="elevate-disclaimer">Print and choose “Save as PDF” to create a PDF copy. This document reflects merchant-entered records. It does not verify payments through a bank or payment gateway.</p></section></main>;
}
