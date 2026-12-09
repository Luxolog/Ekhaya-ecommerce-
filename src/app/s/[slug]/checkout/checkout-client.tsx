"use client";
import { useEffect,useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatStorePrice } from "@/lib/storefront";

type CartItem={productId:string;name:string;price:number;quantity:number};
type ShippingSettings={enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
type EftSettings={enabled:boolean};
type EftDetails={proof_token:string;bank_name:string;account_name:string;account_number:string;account_type:string;branch_code:string;reference:string;instructions:string};
export default function CheckoutClient({storeSlug,currency,shipping,eftSettings}:{storeSlug:string;currency:string;shipping:ShippingSettings;eftSettings:EftSettings}){
 const [items,setItems]=useState<CartItem[]>([]);
 const [ready,setReady]=useState(false);
 const [firstName,setFirstName]=useState("");
 const [lastName,setLastName]=useState("");
 const [email,setEmail]=useState("");
 const [phone,setPhone]=useState("");
 const [addressLine1,setAddressLine1]=useState("");
 const [addressLine2,setAddressLine2]=useState("");
 const [city,setCity]=useState("");
 const [province,setProvince]=useState("");
 const [postalCode,setPostalCode]=useState("");
 const [country,setCountry]=useState("South Africa");
 const [note,setNote]=useState("");
 const [error,setError]=useState("");
 const [paymentNotice,setPaymentNotice]=useState("");
 const [paymentStartMessage,setPaymentStartMessage]=useState("");
 const [retryCheckout,setRetryCheckout]=useState<{orderId:string;checkoutToken:string;ref:string|null}|null>(null);
 const [retryBusy,setRetryBusy]=useState(false);
 const [busy,setBusy]=useState(false);
 const [complete,setComplete]=useState<{number:number;total:number;shipping:number}|null>(null);
 const [eftCompleted,setEftCompleted]=useState(false);
 const [eftDetails,setEftDetails]=useState<EftDetails|null>(null);
 const [eftProofAuth,setEftProofAuth]=useState<{orderId:string;checkoutToken:string}|null>(null);
 const [proofBusy,setProofBusy]=useState(false);
 const [proofMessage,setProofMessage]=useState("");
 const [proofError,setProofError]=useState("");
 const router=useRouter();
 const key=`ekhaya-cart:${storeSlug}`;
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(key)||"[]") as CartItem[])}catch{setItems([])}setReady(true)},[key]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  const paymentState=params.get("payment");
  if(paymentState!=="return"&&paymentState!=="cancelled")return;
  const savedKey=`ekhaya-payfast-retry:${storeSlug}`;
  let saved:{orderId:string;checkoutToken:string;ref:string|null}|null=null;
  try{saved=JSON.parse(sessionStorage.getItem(savedKey)||"null")}catch{}
  const ref=params.get("ref");
  if(!ref){
   setPaymentNotice(paymentState==="cancelled"
    ?"PayFast returned without a payment reference. Check your order status with the store before trying again."
    :"We have returned from PayFast, but no payment reference was provided. Please contact the store before paying again.");
   return;
  }
  let cancelled=false;
  (async()=>{
   for(let attempt=0;attempt<15&&!cancelled;attempt++){
    try{
     const response=await fetch(`/api/payments/payfast/status?ref=${encodeURIComponent(ref)}`,{cache:"no-store"});
     const result=await response.json();
     if(response.ok&&result.status==="succeeded"){
      sessionStorage.removeItem(savedKey);setRetryCheckout(null);
      setPaymentNotice("Payment confirmed. Your order is paid and the store has been notified.");
      return;
     }
     if(response.ok&&result.status==="failed"){
      sessionStorage.removeItem(savedKey);
      setRetryCheckout(null);
      setPaymentNotice("PayFast confirmed that this payment attempt failed and the order is closed. Please return to the store and place a new order if you still wish to purchase.");
      return;
     }
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,2000));
   }
   if(!cancelled)setPaymentNotice(paymentState==="cancelled"
    ?"You returned from PayFast, but its final status has not arrived yet. Do not retry or pay again until the payment status is confirmed. Refresh this page shortly."
    :"We have returned from PayFast, but confirmation is still pending. Please refresh this page shortly; do not pay again yet.");
  })();
  return()=>{cancelled=true};
 },[]);
 const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 const shippingFee=shipping.enabled&&shipping.method==="flat_rate"&&!(shipping.free_threshold!==null&&subtotal>=shipping.free_threshold)?Number(shipping.fee||0):0;
 const estimatedTotal=subtotal+shippingFee;
 async function submitEftProof(event:FormEvent<HTMLFormElement>){
  event.preventDefault(); if(!eftProofAuth||proofBusy)return;
  const form=event.currentTarget; const fileInput=form.elements.namedItem("eft-proof");
  const file=fileInput instanceof HTMLInputElement?fileInput.files?.[0]:undefined;
  if(!file){setProofError("Choose your EFT proof of payment first.");return;}
  const data=new FormData();data.set("orderId",eftProofAuth.orderId);data.set("proofToken",eftProofAuth.proofToken);data.set("proof",file);
  setProofBusy(true);setProofError("");setProofMessage("");
  try{const response=await fetch("/api/storefront/orders/eft-proof",{method:"POST",body:data,cache:"no-store"});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to submit proof of payment.");setProofMessage("Proof of payment submitted. The merchant will review it and confirm once the funds reflect.");form.reset();}
  catch(err){setProofError(err instanceof Error?err.message:"Unable to submit proof of payment.");}
  finally{setProofBusy(false);}
 }
 async function retryPayFast(){
  if(!retryCheckout||retryBusy)return;
  setRetryBusy(true);setError("");
  try{
   const response=await fetch("/api/payments/payfast/start",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({orderId:retryCheckout.orderId,checkoutToken:retryCheckout.checkoutToken})});
   const payment=await response.json();
   if(!response.ok||!payment.action||!payment.fields)throw new Error(payment.error||"Unable to restart PayFast.");
   const next={...retryCheckout,ref:String(payment.fields.m_payment_id||"")};
   sessionStorage.setItem(`ekhaya-payfast-retry:${storeSlug}`,JSON.stringify(next));
   const form=document.createElement("form");form.method="POST";form.action=payment.action;
   for(const [name,value] of Object.entries(payment.fields as Record<string,string>)){const input=document.createElement("input");input.type="hidden";input.name=name;input.value=value;form.appendChild(input);}
   document.body.appendChild(form);form.submit();
  }catch(err){setError(err instanceof Error?err.message:"Unable to restart PayFast.");}
  finally{setRetryBusy(false);}
 }

 // Flat-rate and free-shipping totals are calculated by the database RPC.
 // Quote delivery is blocked until a merchant confirms the fee.
 const shippingNeedsServerCalculation=shipping.enabled&&shipping.method==="quote";
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");
  if(!items.length){setError("Your shopping bag is empty.");return;}
  if(shippingNeedsServerCalculation){setError("Checkout is temporarily unavailable because this store has a delivery charge that is not yet included in the server-calculated order total. This safety check prevents you from being charged the wrong amount. Please contact the store to confirm delivery.");return;}
  setBusy(true);
  try{
   const orderResponse=await fetch("/api/storefront/orders",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    cache:"no-store",
    body:JSON.stringify({
     storeSlug,
     customer:{first_name:firstName,last_name:lastName,email,phone},
     items:items.map(item=>({productId:item.productId,quantity:item.quantity})),
     customerNote:note||null,
     shippingAddress:{address_line1:addressLine1,address_line2:addressLine2,city,province,postal_code:postalCode,country}
    })
   });
   const placed=await orderResponse.json();
   if(!orderResponse.ok)throw new Error(placed.error||"Unable to place your order.");
   const order=placed.order;
   const checkoutToken=placed.checkoutToken;
   if(!order?.order_id||typeof checkoutToken!=="string")throw new Error("We could not confirm your order. Please try again.");
   // Stop before payment if current database prices or delivery totals differ
   // from the estimate displayed from the customer's cart snapshot.
   const authoritativeTotal=Number(order.grand_total);
   if(!Number.isFinite(authoritativeTotal)||Math.round(authoritativeTotal*100)!==Math.round(estimatedTotal*100)){
    localStorage.removeItem(key);
    setPaymentStartMessage("The store price or delivery total changed while you were checking out. Your order was saved as unpaid. Please contact the store to confirm the correct total before making payment.");
    setComplete({number:order.order_number,total:authoritativeTotal,shipping:Number(order.shipping_total)});
    return;
   }
   if(eftSettings.enabled){
    localStorage.removeItem(key);
    setEftCompleted(true);
    const eftResponse=await fetch("/api/storefront/orders/eft-details",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({orderId:order.order_id,checkoutToken})});
    const eftResult=await eftResponse.json().catch(()=>({}));
    if(eftResponse.ok){setEftDetails(eftResult as EftDetails);if(typeof eftResult.proof_token==="string")setEftProofAuth({orderId:order.order_id,proofToken:eftResult.proof_token});}
    setPaymentStartMessage(eftResponse.ok
      ?"Your order is recorded as unpaid. Transfer the exact amount and use the order number as your payment reference. The merchant will confirm payment after the funds reflect."
      :"Your order is recorded as unpaid. Please contact the store for its bank details and use your order number as the payment reference.");
    setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
    return;
   }
   // Payment initiation remains PayFast-only until a complete merchant Paystack
   // flow and webhook verifier are implemented. Never imply Paystack is active.
   const retryCapability={orderId:order.order_id,checkoutToken,ref:null as string|null};
   setRetryCheckout(retryCapability);
   sessionStorage.setItem(`ekhaya-payfast-retry:${storeSlug}`,JSON.stringify(retryCapability));
   const paymentResponse = await fetch("/api/payments/payfast/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ orderId: order.order_id, checkoutToken })
   });
   const payment = await paymentResponse.json();
   if (paymentResponse.ok && payment.action && payment.fields) {
    sessionStorage.setItem(`ekhaya-payfast-retry:${storeSlug}`,JSON.stringify({orderId:order.order_id,checkoutToken,ref:String(payment.fields.m_payment_id||"")}));
    localStorage.removeItem(key);
    const form = document.createElement("form");
    form.method = "POST";
    form.action = payment.action;
    for (const [name, value] of Object.entries(payment.fields as Record<string,string>)) {
     const input = document.createElement("input");
     input.type = "hidden"; input.name = name; input.value = value;
     form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
    return;
   }
   localStorage.removeItem(key);
   setPaymentStartMessage(payment.error || "Your order was saved, but PayFast could not be started. You can retry securely without placing another order.");
   setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
  }catch(err){setError(err instanceof Error?err.message:"Unable to place your order. Please try again.");}
  finally{setBusy(false);}
 }
 if(!ready)return <div className="public-store-empty">Loading checkout…</div>;
 if(complete)return <div className="checkout-success"><span className="public-store-eyebrow">ORDER RECEIVED</span><h2>Thank you for your order.</h2><p>Your order <strong>#{complete.number}</strong> has been sent to the store.</p><div className="checkout-success-total">Order total <strong>{formatStorePrice(complete.total,currency)}</strong></div><p className="public-cart-note">Delivery: {formatStorePrice(complete.shipping,currency)}. {paymentStartMessage || "Your order is recorded as unpaid because the payment could not be started."}</p>{eftCompleted&&eftSettings.enabled&&eftDetails&&<section className="checkout-payment-note"><strong>Pay by bank transfer / EFT</strong><p><b>Bank:</b> {eftDetails.bank_name}</p><p><b>Account holder:</b> {eftDetails.account_name}</p><p><b>Account number:</b> {eftDetails.account_number}</p><p><b>Account type:</b> {eftDetails.account_type}</p>{eftDetails.branch_code&&<p><b>Branch code:</b> {eftDetails.branch_code}</p>}<p><b>Payment reference:</b> Order #{complete.number}</p><p>{eftDetails.reference}</p>{eftDetails.instructions&&<p>{eftDetails.instructions}</p>}<p>Your order will only be processed after the merchant confirms cleared funds.</p></section>}{eftCompleted&&eftProofAuth&&<section className="checkout-payment-note"><strong>Submit proof of payment</strong><p>Upload a bank payment confirmation so the merchant can match it to this order. Accepted formats: PDF, JPG or PNG (maximum 5 MB).</p><form onSubmit={submitEftProof}><label>Proof of payment<input name="eft-proof" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required/></label><button className="public-store-button" disabled={proofBusy}>{proofBusy?"Submitting proof…":"Submit proof of payment"}</button></form>{proofMessage&&<p role="status">{proofMessage}</p>}{proofError&&<p role="alert" className="form-error">{proofError}</p>}</section>}{retryCheckout&&<button className="public-store-button" disabled={retryBusy} onClick={retryPayFast}>{retryBusy?"Connecting to PayFast…":"Retry payment securely"}</button>}{error&&<div className="form-error" role="alert">{error}</div>}<button className="public-store-button" onClick={()=>router.push(`/s/${storeSlug}`)}>Continue shopping →</button></div>;
 if(!items.length)return <div className="public-store-empty">{paymentNotice?<><span className="public-store-eyebrow">PAYMENT UPDATE</span><h2>{paymentNotice.startsWith("Payment confirmed")?"Payment confirmed":"Payment status"}</h2><p>{paymentNotice}</p>{retryCheckout&&<button className="public-store-button" disabled={retryBusy} onClick={retryPayFast}>{retryBusy?"Connecting to PayFast…":"Retry payment securely"}</button>}{error&&<div className="form-error" role="alert">{error}</div>}</>:<>Your shopping bag is empty.</>}<p><a href={`/s/${storeSlug}`}>Continue shopping →</a></p></div>;
 return <div className="checkout-layout"><form className="checkout-form" onSubmit={submit}>
  <section className="product-form-section"><h2>Contact details</h2><div className="product-form-grid">
   <label>First name<input required maxLength={80} value={firstName} onChange={e=>setFirstName(e.target.value)}/></label>
   <label>Last name<input required maxLength={80} value={lastName} onChange={e=>setLastName(e.target.value)}/></label>
   <label className="field-wide">Email address<input required type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
   <label className="field-wide">Phone number (optional)<input type="tel" maxLength={40} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
   <label className="field-wide">Order note (optional)<textarea rows={3} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Any details the store should know?"/></label>
  </div></section>
  <section className="product-form-section"><h2>Delivery address</h2><div className="product-form-grid">
   <label className="field-wide">Street address<input required maxLength={160} autoComplete="address-line1" value={addressLine1} onChange={e=>setAddressLine1(e.target.value)}/></label>
   <label className="field-wide">Apartment, unit or complex (optional)<input maxLength={120} autoComplete="address-line2" value={addressLine2} onChange={e=>setAddressLine2(e.target.value)}/></label>
   <label>City / town<input required maxLength={80} autoComplete="address-level2" value={city} onChange={e=>setCity(e.target.value)}/></label>
   <label>Province<input required maxLength={80} autoComplete="address-level1" value={province} onChange={e=>setProvince(e.target.value)}/></label>
   <label>Postal code<input required maxLength={16} autoComplete="postal-code" value={postalCode} onChange={e=>setPostalCode(e.target.value)}/></label>
   <label>Country<input required maxLength={80} autoComplete="country-name" value={country} onChange={e=>setCountry(e.target.value)}/></label>
  </div></section>
  {shippingNeedsServerCalculation&&<div className="form-error" role="status">This store confirms delivery fees individually. Please contact the merchant for a delivery quote before placing an online order. No payment will be taken.</div>}
  <div className="checkout-payment-note"><strong>{eftSettings.enabled?"Pay by bank transfer / EFT":"Secure payment with PayFast."}</strong><p>{eftSettings.enabled?"You will receive the merchant bank details after placing your order. Your order stays unpaid until the merchant confirms the funds.":"You will be redirected to PayFast to complete your payment. PayFast will confirm your payment securely before the order is marked as paid."}</p></div>
  {error&&<div className="form-error" role="alert">{error}</div>}
  <button className="public-store-button" disabled={busy||shippingNeedsServerCalculation}>{busy?"Placing order…": (eftSettings.enabled?"Place order · Pay by EFT · ":"Continue to PayFast · ")+formatStorePrice(estimatedTotal,currency)}</button>
 </form><aside className="checkout-summary"><h2>Your order</h2>{items.map(item=><div className="checkout-summary-item" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></div>)}<div className="checkout-summary-item"><span>{shipping.delivery_name||"Delivery"}{shipping.enabled&&shipping.method==="quote"?" · fee to be confirmed":shipping.enabled&&shipping.method==="flat_rate"&&shipping.free_threshold!==null&&subtotal>=shipping.free_threshold?" · free":""}</span><strong>{shipping.enabled&&shipping.method==="quote"?"To be confirmed":formatStorePrice(shippingFee,currency)}</strong></div>{shipping.enabled&&shipping.notes&&<p className="public-cart-note">{shipping.notes}</p>}<div className="checkout-summary-total"><span>Estimated total</span><strong>{formatStorePrice(estimatedTotal,currency)}</strong></div></aside></div>;
}
