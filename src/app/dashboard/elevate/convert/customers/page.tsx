import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CustomerAccounts from "./customer-accounts";

export default async function ElevateCustomersPage() {
 const supabase=(await createClient()) as any;
 const {data:auth}=await supabase.auth.getUser(); if(!auth.user) redirect("/login");
 const {data:stores,error:storeError}=await supabase.from("stores").select("id,name").eq("owner_user_id",auth.user.id);
 if(storeError)return <main className="dashboard-shell"><section className="dashboard-card"><h1>Customer Accounts</h1><p>Could not load your businesses.</p></section></main>;
 const ids=(stores??[]).map((s:{id:string})=>s.id);
 const {data:customers,error:customerError}=ids.length?await supabase.from("elevate_customer_account_summary").select("customer_id,store_id,full_name,email,phone,billing_address,notes,invoice_count,invoiced_total,paid_total,outstanding_balance,latest_invoice_at").eq("owner_user_id",auth.user.id).in("store_id",ids).order("full_name").limit(500):{data:[],error:null};
 const {data:invoices,error:invoiceError}=ids.length?await supabase.from("elevate_invoices").select("id,store_id,invoice_number,client_name,client_email,title,total_amount,currency,status,issued_at,due_date").eq("owner_user_id",auth.user.id).in("store_id",ids).order("issued_at",{ascending:false}).limit(500):{data:[],error:null};
 const {data:payments,error:paymentError}=ids.length?await supabase.from("elevate_invoice_payments").select("id,invoice_id,amount,payment_date,reference").eq("owner_user_id",auth.user.id).in("store_id",ids).order("payment_date",{ascending:false}).limit(1000):{data:[],error:null};
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard">Dashboard</Link><span> / </span><Link href="/dashboard/elevate">Elevate</Link><span> / </span><Link href="/dashboard/elevate/convert">Convert</Link><span> / Customer Accounts</span></nav></header><section className="dashboard-content"><div className="dashboard-section-heading"><div><p className="eyebrow">ELEVATE · CUSTOMER RECORDS</p><h1>Customer Accounts</h1><p>Customer profiles, invoice history, payments and balances across your businesses.</p></div><Link className="button-primary" href="/dashboard/elevate/convert/invoices">Invoices & Sales</Link></div>{customerError||invoiceError||paymentError?<section className="dashboard-card"><p>Customer accounts migration may not be applied yet. Apply the Elevate customer and invoice payment migrations, then refresh.</p></section>:<CustomerAccounts customers={customers??[]} invoices={invoices??[]} payments={payments??[]} stores={stores??[]}/>}<p className="elevate-disclaimer">Customer statements are account summaries for merchant records. They are not tax invoices, and customer details must be handled in line with applicable privacy obligations.</p></section></main>;
}
