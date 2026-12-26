"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
export default function EftConfirmation({orderId}:{orderId:string}){
 const [reference,setReference]=useState("");const [note,setNote]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");try{const s=createClient();const {error}=await s.rpc("confirm_store_eft_payment",{p_order_id:orderId,p_payment_reference:reference,p_note:note||null});if(error)throw error;setMessage("EFT marked paid. Order moved to processing and confirmation was recorded.");window.location.reload();}catch(err){setMessage(err instanceof Error?err.message:"Could not confirm EFT payment.");}finally{setBusy(false);}}
 return <form className="shipping-settings-form" onSubmit={submit}><label>Bank / POP reference<input required minLength={3} maxLength={120} value={reference} onChange={e=>setReference(e.target.value)} placeholder="Bank transaction reference"/></label><label>Internal note (optional)<textarea rows={2} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Payment verification notes"/></label><button className="button button-primary" disabled={busy}>{busy?"Confirming…":"Confirm EFT received"}</button>{message&&<p role="status">{message}</p>}<p className="field-hint">Only confirm after matching the payment in your bank account. This action records who confirmed it and decrements tracked stock.</p></form>;
}
