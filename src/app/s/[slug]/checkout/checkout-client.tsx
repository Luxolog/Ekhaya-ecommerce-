"use client";
import { useEffect,useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatStorePrice } from "@/lib/storefront";

type CartItem={productId:string;name:string;price:number;quantity:number};
type ShippingSettings={enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
type EftDetails={order_number:number;grand_total:number;currency:string;customer_email:string;bank_name:string;account_name:string;account_number:string;branch_code:string;account_type:string;payment_reference:string;instructions:string};
export default function CheckoutClient({storeSlug,currency,shipping,paymentMethods}:{storeSlug:string;currency:string;shipping:ShippingSettings;paymentMethods:{payfast:boolean;eft:boolean}}){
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
 const [coupon,setCoupon]=useState("");
 const [couponMessage,setCouponMessage]=useState("");
 const [couponDiscount,setCouponDiscount]=useState(0);
 const [error,setError]=useState("");
 const [paymentNotice,setPaymentNotice]=useState("");
 const [paymentStartMessage,setPaymentStartMessage]=useState("");
 const [retryOrderId,setRetryOrderId]=useState("");\n const [retryPaymentMethod,setRetryPaymentMethod]=useState<"payfast"|"eft">("payfast");
 const [paymentMethod,setPaymentMethod]=useState<"payfast"|"eft">(paymentMethods.payfast?"payfast":"eft");
 const [eftDetails,setEftDetails]=useState<EftDetails|null>(null);
 const [busy,setBusy]=useState(false);
 const [complete,setComplete]=useState<{number:number;total:number;shipping:number}|null>(null);
 const router=useRouter();
 const key=`ekhaya-cart:${storeSlug}`;
 const unpaidKey=`ekhaya-unpaid-order:${storeSlug}`;
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(key)||"[]") as CartItem[]);const saved=localStorage.getItem(unpaidKey);if(saved){const pending=JSON.parse(saved) as {orderId:string;number:number;total:number;shipping:number;email:string;paymentMethod?:"payfast"|"eft"};if(pending.orderId){setRetryOrderId(pending.orderId);setRetryPaymentMethod(pending.paymentMethod||"payfast");setEmail(pending.email||"");setComplete({number:pending.number,total:pending.total,shipping:pending.shipping});}}}catch{setItems([])}setReady(true)},[key,unpaidKey]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("payment")==="cancelled"){setPaymentNotice("Payment was cancelled before completion. Your order is saved; you can retry secure payment below.");return;}
  if(params.get("payment")!=="return")return;
  const ref=params.get("ref");
  if(!ref)return;
  let cancelled=false;
  (async()=>{
   for(let attempt=0;attempt<8&&!cancelled;attempt++){
    try{
     const savedOrder=JSON.parse(localStorage.getItem(unpaidKey)||"null") as {email?:string}|null;
     const statusEmail=savedOrder?.email||email;
     const response=await fetch(`/api/payments/payfast/status?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(statusEmail)}`,{cache:"no-store"});
     const result=await response.json();
     if(response.ok&&result.status==="succeeded"){localStorage.removeItem(unpaidKey);setRetryOrderId("");setPaymentNotice("Payment confirmed. Your order is paid and the store has been notified.");return;}
     if(response.ok&&result.status==="failed"){setPaymentNotice("PayFast did not complete this attempt. Your order remains saved and you can retry secure payment below.");return;}
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,2000));
   }
   if(!cancelled)setPaymentNotice("We have returned from PayFast, but confirmation is still pending. Please refresh this page shortly; do not pay again yet.");
  })();
  return()=>{cancelled=true};
 },[]);
 const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 const shippingFee=shipping.enabled&&shipping.method==="flat_rate"&&!(shipping.free_threshold!==null&&subtotal>=shipping.free_threshold)?Number(shipping.fee||0):0;
 const estimatedTotal=Math.max(0,subtotal-couponDiscount)+shippingFee;
 async function applyCoupon(){setCouponMessage("");setCouponDiscount(0);try{const response=await fetch("/api/storefront/discount/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeSlug,code:coupon,subtotal})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Coupon could not be applied.");setCouponDiscount(Number(result.discountAmount)||0);setCouponMessage("Code "+result.code+" applied: "+formatStorePrice(Number(result.discountAmount)||0,currency)+" off.");}catch(e){setCouponMessage(e instanceof Error?e.message:"Coupon could not be applied.");}}
 async function loadEftDetails(orderId:string,customerEmail:string){setBusy(true);setError("");try{const response=await fetch("/api/payments/eft/instructions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,storeSlug,customerEmail})});const result=await response.json();if(!response.ok||!result.eft)throw new Error(result.error||"EFT instructions unavailable.");setEftDetails(result.eft as EftDetails);setPaymentNotice("EFT order saved. Please make payment using the details below; the merchant must verify receipt.");}catch(err){setError(err instanceof Error?err.message:"Unable to load EFT details.");}finally{setBusy(false);}}
 async function retryPayFast(orderId:string,customerEmail:string){
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/payments/payfast/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,customerEmail})});
   const payment=await response.json();
   if(!response.ok||!payment.action||!payment.fields)throw new Error(payment.error||"PayFast could not be started. Please try again later.");
   const form=document.createElement("form");form.method="POST";form.action=payment.action;
   for(const [name,value] of Object.entries(payment.fields as Record<string,string>)){const input=document.createElement("input");input.type="hidden";input.name=name;input.value=value;form.appendChild(input);}
   document.body.appendChild(form);form.submit();
  }catch(err){setPaymentStartMessage(err instanceof Error?err.message:"Unable to start payment.");}
  finally{setBusy(false);}
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");
  if(!items.length){setError("Your shopping bag is empty.");return;}
  setBusy(true);
  try{
   const supabase=createClient();
   const {data,error:rpcError}=await supabase.rpc("place_storefront_order",{
    p_store_slug:storeSlug,
    p_customer:{first_name:firstName,last_name:lastName,email,phone},
    p_items:items.map(item=>({product_id:item.productId,quantity:item.quantity})),
    p_customer_note:note||undefined,
    p_discount_code:couponDiscount>0?coupon.trim().toUpperCase():null,
    p_shipping_address:{address_line1:addressLine1,address_line2:addressLine2,city,province,postal_code:postalCode,country}
   });
   if(rpcError)throw rpcError;
   const order=data?.[0];
   if(!order)throw new Error("We could not confirm your order. Please try again.");
   localStorage.removeItem(key);
   setRetryOrderId(order.order_id);
   const savedOrder={orderId:order.order_id,number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total),email,paymentMethod};\n   setRetryPaymentMethod(paymentMethod);
   localStorage.setItem(unpaidKey,JSON.stringify(savedOrder));
   setComplete({number:savedOrder.number,total:savedOrder.total,shipping:savedOrder.shipping});
   if(paymentMethod === "eft"){
    await loadEftDetails(order.order_id,email);
    return;
   }
   await retryPayFast(order.order_id,email);
   return;
  }catch(err){setError(err instanceof Error?err.message:"Unable to place your order. Please try again.");}
  finally{setBusy(false);}
 }
 if(!ready)return <div className="public-store-empty">Loading checkout…</div>;
 if(complete)return <div className="checkout-success"><span className="public-store-eyebrow">ORDER RECEIVED</span><h2>Thank you for your order.</h2><p>Your order <strong>#{complete.number}</strong> has been saved and sent to the store.</p><div className="checkout-success-total">Order total <strong>{formatStorePrice(complete.total,currency)}</strong></div><p className="public-cart-note">Delivery: {formatStorePrice(complete.shipping,currency)}. {paymentNotice || paymentStartMessage || "Payment is pending. Complete payment before the store fulfils your order."}</p>{retryOrderId&&retryPaymentMethod==="payfast"&&!eftDetails&&!paymentNotice.includes("Payment confirmed")&&<button className="public-store-button" disabled={busy} onClick={()=>retryPayFast(retryOrderId,email)}>{busy?"Opening PayFast…":"Continue / retry PayFast payment"}</button>}{eftDetails&&<section className="product-form-section"><h2>Pay by EFT</h2><p>Order #{eftDetails.order_number} · {formatStorePrice(Number(eftDetails.grand_total),eftDetails.currency)}</p><p><strong>Bank:</strong> {eftDetails.bank_name}<br/><strong>Account holder:</strong> {eftDetails.account_name}<br/><strong>Account number:</strong> {eftDetails.account_number}<br/><strong>Branch code:</strong> {eftDetails.branch_code}<br/><strong>Account type:</strong> {eftDetails.account_type}<br/><strong>Payment reference:</strong> {eftDetails.payment_reference} {eftDetails.order_number}</p>{eftDetails.instructions&&<p>{eftDetails.instructions}</p>}<p>After payment, send proof of payment to the merchant using their stated contact details. Your order remains unpaid until the merchant verifies the funds.</p></section>}<p><a className="text-link" href="/order-tracking">Track your order status →</a></p><button className="public-store-button" onClick={()=>router.push(`/s/${storeSlug}`)}>Continue shopping →</button></div>;
 if(!items.length)return <div className="public-store-empty">{paymentNotice?<><span className="public-store-eyebrow">PAYMENT UPDATE</span><h2>{paymentNotice.startsWith("Payment confirmed")?"Payment confirmed":"Payment status"}</h2><p>{paymentNotice}</p></>:<>Your shopping bag is empty.</>}<p><a href={`/s/${storeSlug}`}>Continue shopping →</a></p></div>;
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
  <div className="checkout-payment-note"><strong>Discount code</strong><div className="product-form-grid"><label>Coupon<input value={coupon} onChange={e=>setCoupon(e.target.value)} maxLength={40} placeholder="Enter code"/></label><button type="button" className="button button-secondary" onClick={applyCoupon}>Apply code</button></div>{couponMessage&&<p role="status">{couponMessage}</p>}<strong>Choose payment method</strong>{paymentMethods.payfast&&<label><input type="radio" name="payment-method" checked={paymentMethod==="payfast"} onChange={()=>setPaymentMethod("payfast")}/> Pay online with PayFast</label>}{paymentMethods.eft&&<label><input type="radio" name="payment-method" checked={paymentMethod==="eft"} onChange={()=>setPaymentMethod("eft")}/> EFT / bank transfer</label>}{!paymentMethods.payfast&&!paymentMethods.eft&&<p role="alert">This store has not enabled a payment method yet. Please contact the store before placing an order.</p>}<p>{shipping.enabled&&shipping.method==="quote"?"The merchant will confirm the delivery fee before dispatch.":shipping.enabled?"Delivery is calculated using the store delivery settings.":"Confirm fulfilment arrangements with the merchant."} EFT orders remain unpaid until the merchant confirms receipt.</p></div>
  {error&&<div className="form-error" role="alert">{error}</div>}
  <button className="public-store-button" disabled={busy||(!paymentMethods.payfast&&!paymentMethods.eft)}>{busy?"Placing order…": "Place order · "+formatStorePrice(estimatedTotal,currency)}</button>
 </form><aside className="checkout-summary"><h2>Your order</h2>{items.map(item=><div className="checkout-summary-item" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></div>)}<div className="checkout-summary-item"><span>{shipping.delivery_name||"Delivery"}{shipping.enabled&&shipping.method==="quote"?" · fee to be confirmed":shipping.enabled&&shipping.method==="flat_rate"&&shipping.free_threshold!==null&&subtotal>=shipping.free_threshold?" · free":""}</span><strong>{shipping.enabled&&shipping.method==="quote"?"To be confirmed":formatStorePrice(shippingFee,currency)}</strong></div>{shipping.enabled&&shipping.notes&&<p className="public-cart-note">{shipping.notes}</p>}<div className="checkout-summary-item"><span>Coupon discount</span><strong>-{formatStorePrice(couponDiscount,currency)}</strong></div><div className="checkout-summary-total"><span>Estimated total</span><strong>{formatStorePrice(estimatedTotal,currency)}</strong></div></aside></div>;
}
