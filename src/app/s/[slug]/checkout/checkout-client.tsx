"use client";
import { useEffect,useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatStorePrice } from "@/lib/storefront";

type CartItem={productId:string;name:string;price:number;quantity:number};
type ShippingSettings={enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
export default function CheckoutClient({storeSlug,currency,shipping}:{storeSlug:string;currency:string;shipping:ShippingSettings}){
 const [items,setItems]=useState<CartItem[]>([]);
 const [ready,setReady]=useState(false);
 const [fulfilment,setFulfilment]=useState<"delivery"|"collection">("delivery");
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
 const [busy,setBusy]=useState(false);
 const [complete,setComplete]=useState<{number:number;total:number;shipping:number}|null>(null);
 const router=useRouter();
 const key=`ekhaya-cart:${storeSlug}`;
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(key)||"[]") as CartItem[])}catch{setItems([])}setReady(true)},[key]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("payment")==="cancelled"){
   setPaymentNotice("You cancelled the PayFast payment. Your order may still be saved as unpaid; contact the store before placing another order.");
   return;
  }
  if(params.get("payment")!=="return")return;
  const ref=params.get("ref");
  if(!ref)return;
  let cancelled=false;
  (async()=>{
   for(let attempt=0;attempt<8&&!cancelled;attempt++){
    try{
     const response=await fetch(`/api/payments/payfast/status?ref=${encodeURIComponent(ref)}`,{cache:"no-store"});
     const result=await response.json();
     if(response.ok&&result.status==="succeeded"){setPaymentNotice("Payment confirmed. Your order is paid and the store has been notified.");return;}
     if(response.ok&&result.status==="failed"){setPaymentNotice("The payment was not completed. Please contact the store before trying again.");return;}
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,2000));
   }
   if(!cancelled)setPaymentNotice("We have returned from PayFast, but confirmation is still pending. Please refresh this page shortly; do not pay again yet.");
  })();
  return()=>{cancelled=true};
 },[]);
 const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 const shippingFee=fulfilment==="delivery"&&shipping.enabled&&shipping.method==="flat_rate"&&!(shipping.free_threshold!==null&&subtotal>=shipping.free_threshold)?Number(shipping.fee||0):0;
 const estimatedTotal=subtotal+shippingFee;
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
    p_customer_note:note||null,
    p_shipping_address:{fulfilment_method:fulfilment,address_line1:fulfilment==="delivery"?addressLine1:"",address_line2:fulfilment==="delivery"?addressLine2:"",city:fulfilment==="delivery"?city:"",province:fulfilment==="delivery"?province:"",postal_code:fulfilment==="delivery"?postalCode:"",country:fulfilment==="delivery"?country:""}
   });
   if(rpcError)throw rpcError;
   const order=data?.[0];
   if(!order)throw new Error("We could not confirm your order. Please try again.");
   if(fulfilment==="delivery"&&shipping.enabled&&shipping.method==="quote"){
    localStorage.removeItem(key);
    setPaymentStartMessage("Your order is saved as unpaid. The merchant will confirm the delivery fee and send payment instructions. Please wait for their confirmation before paying.");
    setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
    return;
   }
   const paymentResponse = await fetch("/api/payments/payfast/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId: order.order_id, checkoutToken: order.checkout_token })
   });
   const payment = await paymentResponse.json();
   if (paymentResponse.ok && payment.action && payment.fields) {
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
   setPaymentStartMessage(payment.error || "Your order was saved, but PayFast could not be started. Please contact the store before placing another order.");
   setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
  }catch(err){setError(err instanceof Error?err.message:"Unable to place your order. Please try again.");}
  finally{setBusy(false);}
 }
 if(!ready)return <div className="public-store-empty">Loading checkout…</div>;
 if(complete)return <div className="checkout-success"><span className="public-store-eyebrow">ORDER RECEIVED</span><h2>Thank you for your order.</h2><p>Your order <strong>#{complete.number}</strong> has been sent to the store.</p><div className="checkout-success-total">Order total <strong>{formatStorePrice(complete.total,currency)}</strong></div><p className="public-cart-note">Delivery: {formatStorePrice(complete.shipping,currency)}. {paymentStartMessage || "Your order is recorded as unpaid because the payment could not be started."}</p><button className="public-store-button" onClick={()=>router.push(`/s/${storeSlug}`)}>Continue shopping →</button></div>;
 if(!items.length)return <div className="public-store-empty">{paymentNotice?<><span className="public-store-eyebrow">PAYMENT UPDATE</span><h2>{paymentNotice.startsWith("Payment confirmed")?"Payment confirmed":"Payment status"}</h2><p>{paymentNotice}</p></>:<>Your shopping bag is empty.</>}<p><a href={`/s/${storeSlug}`}>Continue shopping →</a></p></div>;
 return <div className="checkout-layout"><form className="checkout-form" onSubmit={submit}>
  <section className="product-form-section"><h2>Contact details</h2><div className="product-form-grid">
   <label>First name<input required maxLength={80} value={firstName} onChange={e=>setFirstName(e.target.value)}/></label>
   <label>Last name<input required maxLength={80} value={lastName} onChange={e=>setLastName(e.target.value)}/></label>
   <label className="field-wide">Email address<input required type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
   <label className="field-wide">Phone number (optional)<input type="tel" maxLength={40} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
   <label className="field-wide">Order note (optional)<textarea rows={3} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Any details the store should know?"/></label>
  </div></section>
  <section className="product-form-section"><h2>Fulfilment</h2><label className="field-wide">How would you like to receive your order?<select value={fulfilment} onChange={e=>setFulfilment(e.target.value as "delivery"|"collection")}><option value="delivery">Delivery to my address</option><option value="collection">Collect from the store</option></select></label>{fulfilment==="delivery"&&<div className="product-form-grid">
   <label className="field-wide">Street address<input required maxLength={160} autoComplete="address-line1" value={addressLine1} onChange={e=>setAddressLine1(e.target.value)}/></label>
   <label className="field-wide">Apartment, unit or complex (optional)<input maxLength={120} autoComplete="address-line2" value={addressLine2} onChange={e=>setAddressLine2(e.target.value)}/></label>
   <label>City / town<input required maxLength={80} autoComplete="address-level2" value={city} onChange={e=>setCity(e.target.value)}/></label>
   <label>Province<input required maxLength={80} autoComplete="address-level1" value={province} onChange={e=>setProvince(e.target.value)}/></label>
   <label>Postal code<input required maxLength={16} autoComplete="postal-code" value={postalCode} onChange={e=>setPostalCode(e.target.value)}/></label>
   <label>Country<input required maxLength={80} autoComplete="country-name" value={country} onChange={e=>setCountry(e.target.value)}/></label>
  </div>}{fulfilment==="collection"&&<p className="public-cart-note">Collection selected. The store will contact you with collection arrangements. No delivery fee is added.</p>}</section>
  <div className="checkout-payment-note"><strong>Secure payment with PayFast.</strong><p>You will be redirected to PayFast to complete your payment. {fulfilment==="collection"?"You selected collection; the store will confirm collection arrangements.":shipping.enabled&&shipping.method==="quote"?"The merchant will confirm the delivery fee before dispatch.":shipping.enabled?"Delivery is calculated using the store's current delivery settings.":"The store has not enabled delivery charges; confirm fulfilment arrangements with the merchant."} PayFast will confirm your payment securely before the order is marked as paid.</p></div>
  {error&&<div className="form-error" role="alert">{error}</div>}
  <button className="public-store-button" disabled={busy}>{busy?"Placing order…":fulfilment==="delivery"&&shipping.enabled&&shipping.method==="quote"?"Place order · delivery fee to be confirmed":"Continue to PayFast · "+formatStorePrice(estimatedTotal,currency)}</button>
 </form><aside className="checkout-summary"><h2>Your order</h2>{items.map(item=><div className="checkout-summary-item" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></div>)}<div className="checkout-summary-item"><span>{fulfilment==="collection"?"Store collection":shipping.delivery_name||"Delivery"}{fulfilment==="delivery"&&shipping.enabled&&shipping.method==="quote"?" · fee to be confirmed":fulfilment==="delivery"&&shipping.enabled&&shipping.method==="flat_rate"&&shipping.free_threshold!==null&&subtotal>=shipping.free_threshold?" · free":""}</span><strong>{fulfilment==="delivery"&&shipping.enabled&&shipping.method==="quote"?"To be confirmed":formatStorePrice(shippingFee,currency)}</strong></div>{shipping.enabled&&shipping.notes&&<p className="public-cart-note">{shipping.notes}</p>}<div className="checkout-summary-total"><span>Estimated total</span><strong>{formatStorePrice(estimatedTotal,currency)}</strong></div></aside></div>;
}
