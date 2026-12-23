"use client";
import { useEffect,useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatStorePrice } from "@/lib/storefront";

type CartItem={productId:string;name:string;price:number;quantity:number;selectedOption?:string};
type ShippingSettings={enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
type EftDetails={bankName:string;accountHolder:string;accountNumber:string;branchCode:string;accountType:string;popEmail:string};
export default function CheckoutClient({storeSlug,currency,shipping,isDrivingSchool=false,eft}:{storeSlug:string;currency:string;shipping:ShippingSettings;isDrivingSchool?:boolean;eft?:EftDetails}){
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
 const [busy,setBusy]=useState(false);
 const [complete,setComplete]=useState<{number:number;total:number;shipping:number}|null>(null);
 const router=useRouter();
 const key=`ekhaya-cart:${storeSlug}`;
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(key)||"[]") as CartItem[])}catch{setItems([])}setReady(true)},[key]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("payment")==="cancelled"){
   setPaymentNotice("You cancelled the PayFast payment. Your order may still be recorded as unpaid; contact the store before placing another order.");
   return;
  }
  if(params.get("payment")!=="return")return;
  const ref=params.get("ref");
  if(!ref)return;
  let cancelled=false;
  (async()=>{
   for(let attempt=0;attempt<8&&!cancelled;attempt++){
    try{
     const returnToken=params.get("token")||"";
     const response=await fetch(`/api/payments/payfast/status?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(returnToken)}`,{cache:"no-store"});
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
 const shippingFee=!isDrivingSchool&&shipping.enabled&&shipping.method==="flat_rate"&&!(shipping.free_threshold!==null&&subtotal>=shipping.free_threshold)?Number(shipping.fee||0):0;
 const estimatedTotal=subtotal+shippingFee;
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");
  if(!items.length){setError("Your shopping bag is empty.");return;}
  setBusy(true);
  let committedOrder:{order_number:number;grand_total:number;shipping_total:number}|null=null;
  try{
   const supabase=createClient();
   const {data,error:rpcError}=await supabase.rpc("place_storefront_order",{
    p_store_slug:storeSlug,
    p_customer:{first_name:firstName,last_name:lastName,email,phone},
    p_items:items.map(item=>({product_id:item.productId,quantity:item.quantity})),
    p_customer_note:[note, ...items.filter(item=>item.selectedOption).map(item=>`${item.name}: ${item.selectedOption}`)].filter(Boolean).join("\\n")||null,
    p_shipping_address:isDrivingSchool?null:{address_line1:addressLine1,address_line2:addressLine2,city,province,postal_code:postalCode,country}
   });
   if(rpcError)throw rpcError;
   const order=data?.[0];
   if(!order)throw new Error("We could not confirm your order. Please try again.");
   committedOrder={order_number:order.order_number,grand_total:Number(order.grand_total),shipping_total:Number(order.shipping_total)};
   if(!isDrivingSchool&&shipping.enabled&&shipping.method==="quote"){
    localStorage.removeItem(key);setItems([]);
    setPaymentStartMessage("Your order request is recorded. Delivery pricing needs to be confirmed by the store before payment. Please wait for the merchant to provide the final total and payment instructions.");
    setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
    return;
   }
   if(!isDrivingSchool){
    const paymentResponse=await fetch("/api/payments/payfast/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:order.order_id})});
    const paymentData=await paymentResponse.json();
    if(!paymentResponse.ok||!paymentData.action||!paymentData.fields){
     // The order RPC already committed the order. Do not leave the cart available
     // for a second submission, which could create a duplicate order.
     localStorage.removeItem(key);
     setItems([]);
     setPaymentStartMessage(paymentData.error||"PayFast could not be started. Your order is recorded as unpaid; contact the store and quote this order number before attempting another payment.");
     setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
     return;
    }
    localStorage.removeItem(key);
    const paymentForm=document.createElement("form");
    paymentForm.method="POST";
    paymentForm.action=paymentData.action;
    paymentForm.style.display="none";
    for(const [name,value] of Object.entries(paymentData.fields as Record<string,string>)){
     const input=document.createElement("input");input.type="hidden";input.name=name;input.value=value;paymentForm.appendChild(input);
    }
    document.body.appendChild(paymentForm);
    paymentForm.submit();
    return;
   }
   localStorage.removeItem(key);
   setPaymentStartMessage("Your order has been placed unpaid. Follow the merchant's configured offline EFT instructions and use your name and surname as the payment reference.");
   setComplete({number:order.order_number,total:Number(order.grand_total),shipping:Number(order.shipping_total)});
  }catch(err){
   if(committedOrder){
    localStorage.removeItem(key);setItems([]);
    setPaymentStartMessage("Your order is recorded as unpaid, but checkout could not open PayFast. Contact the store and quote this order number before attempting another payment.");
    setComplete({number:committedOrder.order_number,total:committedOrder.grand_total,shipping:committedOrder.shipping_total});
   }else setError(err instanceof Error?err.message:"Unable to place your order. Please try again.");
  }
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
  {!isDrivingSchool && shipping.enabled && shipping.method!=="none" && <section className="product-form-section"><h2>Delivery address</h2><div className="product-form-grid">
   <label className="field-wide">Street address<input required maxLength={160} autoComplete="address-line1" value={addressLine1} onChange={e=>setAddressLine1(e.target.value)}/></label>
   <label className="field-wide">Apartment, unit or complex (optional)<input maxLength={120} autoComplete="address-line2" value={addressLine2} onChange={e=>setAddressLine2(e.target.value)}/></label>
   <label>City / town<input required maxLength={80} autoComplete="address-level2" value={city} onChange={e=>setCity(e.target.value)}/></label>
   <label>Province<input required maxLength={80} autoComplete="address-level1" value={province} onChange={e=>setProvince(e.target.value)}/></label>
   <label>Postal code<input required maxLength={16} autoComplete="postal-code" value={postalCode} onChange={e=>setPostalCode(e.target.value)}/></label>
   <label>Country<input required maxLength={80} autoComplete="country-name" value={country} onChange={e=>setCountry(e.target.value)}/></label>
  </div></section>}
  {isDrivingSchool ? (
    <div className="checkout-payment-note">
      <strong>Pay by EFT after submitting your order.</strong>
      <p>Use your Name and Surname as the bank reference. The academy will review payment and contact you to confirm next steps.</p>
      <div className="product-form-grid">
        <p><strong>Bank:</strong> {eft?.bankName}</p>
        <p><strong>Account holder:</strong> {eft?.accountHolder}</p>
        <p><strong>Account number:</strong> {eft?.accountNumber}</p>
        <p><strong>Branch code:</strong> {eft?.branchCode}</p>
        <p><strong>Account type:</strong> {eft?.accountType}</p>
      </div>
      <p><strong>POP email:</strong> {eft?.popEmail}</p>
      <p>Banking details and POP email remain placeholders until official academy details are configured. Do not pay to unverified details. No delivery or shipping address is required; the order remains unpaid until the academy confirms receipt.</p>
    </div>
  ) : (
    <div className="checkout-payment-note">
      <strong>Secure payment with PayFast.</strong>
      <p>You will be redirected to PayFast to complete your payment. {shipping.enabled && shipping.method === "quote" ? "The merchant will confirm the delivery fee before dispatch." : shipping.enabled ? "Delivery is calculated using the store's current delivery settings." : "The store has not enabled delivery charges; confirm fulfilment arrangements with the merchant."} PayFast will confirm your payment securely before the order is marked as paid.</p>
    </div>
  )}
  {error&&<div className="form-error" role="alert">{error}</div>}
  <button className="public-store-button" disabled={busy}>{busy?"Placing order…": isDrivingSchool ? "Place order · "+formatStorePrice(estimatedTotal,currency) : "Continue to PayFast · "+formatStorePrice(estimatedTotal,currency)}</button>
 </form><aside className="checkout-summary"><h2>Your order</h2>{items.map(item=><div className="checkout-summary-item" key={item.productId}><span>{item.name}{item.selectedOption?` · ${item.selectedOption}`:""} × {item.quantity}</span><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></div>)}{!isDrivingSchool && <div className="checkout-summary-item"><span>{shipping.delivery_name||"Delivery"}{shipping.enabled&&shipping.method==="quote"?" · fee to be confirmed":shipping.enabled&&shipping.method==="flat_rate"&&shipping.free_threshold!==null&&subtotal>=shipping.free_threshold?" · free":""}</span><strong>{shipping.enabled&&shipping.method==="quote"?"To be confirmed":formatStorePrice(shippingFee,currency)}</strong></div>}{!isDrivingSchool && shipping.enabled&&shipping.notes&&<p className="public-cart-note">{shipping.notes}</p>}<div className="checkout-summary-total"><span>Estimated total</span><strong>{formatStorePrice(estimatedTotal,currency)}</strong></div></aside></div>;
}
