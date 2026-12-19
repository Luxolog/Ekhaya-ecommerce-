"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Invoice = { id:string; proposal_id:string; store_id:string; invoice_number:number; client_name:string; client_email:string; title:string; total_amount:number; currency:string; status:string; issued_at:string; due_date:string|null; created_at:string };
type Sale = { id:string; invoice_id:string; proposal_id:string; store_id:string; client_name:string; sale_title:string; amount:number; currency:string; status:string; recorded_at:string };
type Store = { id:string; name:string };
const labels: Record<string,string> = { issued:"Issued", partially_paid:"Partially paid", paid:"Paid", overdue:"Overdue", cancelled:"Cancelled" };
const money=(amount:number,currency:string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:currency||"ZAR"}).format(Number(amount)||0);

export default function InvoiceRegister({invoices,sales,stores}:{invoices:Invoice[];sales:Sale[];stores:Store[]}) {
  const router=useRouter(); const [filter,setFilter]=useState("all"); const [busy,setBusy]=useState<string|null>(null); const [message,setMessage]=useState("");
  const filtered=invoices.filter(i=>filter==="all"||i.status===filter);
  const issued=invoices.filter(i=>i.status!=="cancelled").reduce((sum,i)=>sum+Number(i.total_amount||0),0);
  const paid=invoices.filter(i=>i.status==="paid").reduce((sum,i)=>sum+Number(i.total_amount||0),0);
  const outstanding=invoices.filter(i=>["issued","partially_paid","overdue"].includes(i.status)).reduce((sum,i)=>sum+Number(i.total_amount||0),0);
  async function updateStatus(id:string,status:string){setBusy(id);setMessage("");try{const response=await fetch("/api/dashboard/elevate/convert/invoices/"+id+"/status",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});const result=await response.json();if(!response.ok){setMessage(result.error||"Status update failed.");return;}setMessage("Invoice status saved.");router.refresh();}catch{setMessage("Could not connect to save invoice status.");}finally{setBusy(null);}}
  return <div className="elevate-invoice-register">
    <div className="elevate-finance-summary"><article><small>Total invoiced</small><strong>{money(issued,"ZAR")}</strong></article><article><small>Marked paid</small><strong>{money(paid,"ZAR")}</strong></article><article><small>Outstanding / open</small><strong>{money(outstanding,"ZAR")}</strong></article></div>
    <section className="dashboard-card"><div className="elevate-register-heading"><div><h2>Invoices</h2><p>Invoices are generated from accepted proposals.</p></div><label>Filter<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
      {message&&<p role="status">{message}</p>}
      {filtered.length===0?<p className="elevate-register-empty">No invoices match this view yet. Accept a client proposal and convert it to create an invoice.</p>:<div className="elevate-invoice-list">{filtered.map(invoice=><article key={invoice.id} className="elevate-invoice-row"><div className="elevate-invoice-details"><div><strong>Invoice #{invoice.invoice_number}</strong><p>{invoice.title}</p><small>{invoice.client_name} · {invoice.client_email}</small><small>{stores.find(s=>s.id===invoice.store_id)?.name||"Business"} · Issued {new Date(invoice.issued_at).toLocaleDateString("en-ZA")}{invoice.due_date?" · Due "+new Date(invoice.due_date+"T00:00:00").toLocaleDateString("en-ZA"):""}</small></div><strong>{money(invoice.total_amount,invoice.currency)}</strong></div><div className="elevate-invoice-actions"><span className={"elevate-invoice-status invoice-"+invoice.status}>{labels[invoice.status]||invoice.status}</span><label>Update status<select disabled={busy===invoice.id} value={invoice.status} onChange={e=>updateStatus(invoice.id,e.target.value)}>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>{busy===invoice.id&&<small>Saving…</small>}</div></article>)}</div>}
    </section>
    <section className="dashboard-card"><h2>Sales records</h2><p>Each converted proposal creates one linked sales record.</p>{sales.length===0?<p className="elevate-register-empty">No sales recorded yet.</p>:<div className="elevate-sales-list">{sales.map(sale=><article key={sale.id}><div><strong>{sale.sale_title}</strong><small>{sale.client_name} · {stores.find(s=>s.id===sale.store_id)?.name||"Business"}</small><small>Recorded {new Date(sale.recorded_at).toLocaleDateString("en-ZA")} · {sale.status}</small></div><strong>{money(sale.amount,sale.currency)}</strong></article>)}</div>}</section>
  </div>;
}
