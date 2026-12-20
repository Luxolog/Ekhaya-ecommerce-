import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import InvoiceRegister from "./invoice-register";

export default async function ElevateInvoicesPage() {
  const supabase = (await createClient()) as any;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: stores, error: storesError } = await supabase.from("stores").select("id,name").eq("owner_user_id", auth.user.id);
  if (storesError) return <main className="dashboard-shell"><section className="dashboard-card"><h1>Invoices & Sales</h1><p>Could not load your businesses. Please refresh.</p></section></main>;
  const storeIds = (stores ?? []).map((store: { id: string }) => store.id);
  const { data: invoices, error: invoiceError } = storeIds.length ? await supabase.from("elevate_invoices").select("id,proposal_id,store_id,invoice_number,client_name,client_email,title,total_amount,currency,status,issued_at,due_date,created_at").eq("owner_user_id",auth.user.id).in("store_id",storeIds).order("created_at",{ascending:false}).limit(200) : { data: [], error: null };
  const { data: sales, error: salesError } = storeIds.length ? await supabase.from("elevate_sales").select("id,invoice_id,proposal_id,store_id,client_name,sale_title,amount,currency,status,recorded_at").eq("owner_user_id",auth.user.id).in("store_id",storeIds).order("recorded_at",{ascending:false}).limit(200) : { data: [], error: null };
  const { data: payments, error: paymentsError } = storeIds.length ? await supabase.from("elevate_invoice_payments").select("id,invoice_id,amount,payment_date,reference,created_at").eq("owner_user_id",auth.user.id).in("store_id",storeIds).order("payment_date",{ascending:false}).limit(500) : { data: [], error: null };
  return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard">Dashboard</Link><span> / </span><Link href="/dashboard/elevate">Elevate</Link><span> / </span><Link href="/dashboard/elevate/convert">Convert</Link><span> / Invoices & Sales</span></nav></header><section className="dashboard-content"><div className="dashboard-section-heading"><div><p className="eyebrow">ELEVATE · BUSINESS RECORDS</p><h1>Invoices & Sales</h1><p>Review accepted-proposal invoices, log payments, and track outstanding balances.</p></div><Link className="button-primary" href="/dashboard/elevate/convert">Back to proposals</Link></div>{invoiceError || salesError || paymentsError ? <section className="dashboard-card"><p>We couldn’t load your financial records. Confirm the Elevate invoice and payment migrations have been applied, then refresh.</p></section> : <InvoiceRegister invoices={invoices ?? []} sales={sales ?? []} payments={payments ?? []} stores={stores ?? []} />}<p className="elevate-disclaimer">Payment entries are merchant-maintained records. This does not collect online payments, reconcile bank transactions, or send invoices to clients.</p></section></main>;
}