"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function EftPaymentControl({orderId,storeId,initialPaid}:{orderId:string;storeId:string;initialPaid:boolean}){
 const [paid,setPaid]=useState(initialPaid);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function confirm(){
  if(!window.confirm("Confirm that the EFT deposit is visible and cleared in the store bank account? Do not rely on proof of payment alone."))return;
  setBusy(true);setError("");setMessage("");
  const supabase=createClient();
  const {data,error}=await supabase.rpc("confirm_store_eft_payment",{p_order_id:orderId,p_store_id:storeId});
  if(error||data!==true)setError(error?.message||"Payment could not be verified.");
  else{setPaid(true);setMessage("EFT payment verified and recorded.");}
  setBusy(false);
 }
 if(paid)return <p role="status">EFT payment has been verified.</p>;
 return <div className="product-form-section">
  <p>Only verify this order after the deposit is visible and cleared in your bank account. A proof-of-payment screenshot is not confirmation.</p>
  <button type="button" className="button button-primary" disabled={busy} onClick={confirm}>{busy?"Verifying…":"Confirm EFT payment received"}</button>
  {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
 </div>;
}
