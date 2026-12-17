"use client";
import { useState } from "react";

export default function EftPaymentControl({orderId,storeId,initialPaid}:{orderId:string;storeId:string;initialPaid:boolean}){
 const [paid,setPaid]=useState(initialPaid);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function confirm(){
  if(!window.confirm("Confirm that the EFT deposit is visible and cleared in the store bank account? Do not rely on proof of payment alone."))return;
  setBusy(true);setError("");setMessage("");
  try {
   const response=await fetch(`/api/stores/${storeId}/orders/${orderId}/confirm-eft`,{method:"POST"});
   const result=await response.json();
   if(!response.ok||result.success!==true)setError(result.error||"Payment could not be verified.");
   else{setPaid(true);setMessage(result.emailSent?"EFT payment verified; customer notified.":"EFT payment verified. Customer email could not be sent.");}
  } catch { setError("Payment confirmation service is temporarily unavailable."); }
  setBusy(false);
 }
 if(paid)return <p role="status">EFT payment has been verified.</p>;
 return <div className="product-form-section">
  <p>Only verify this order after the deposit is visible and cleared in your bank account. A proof-of-payment screenshot is not confirmation.</p>
  <button type="button" className="button button-primary" disabled={busy} onClick={confirm}>{busy?"Verifying…":"Confirm EFT payment received"}</button>
  {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
 </div>;
}
