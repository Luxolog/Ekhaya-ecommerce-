"use client";

import { useEffect,useState } from "react";
import Link from "next/link";
import { formatStorePrice } from "@/lib/storefront";

type CartItem={productId:string;slug:string;name:string;price:number;quantity:number;imageUrl?:string};
export default function CartClient({storeSlug,currency,isFree}:{storeSlug:string;currency:string;isFree:boolean}) {
 const [items,setItems]=useState<CartItem[]>([]);
 const [ready,setReady]=useState(false);
 const [firstName,setFirstName]=useState("");
 const [lastName,setLastName]=useState("");
 const [email,setEmail]=useState("");
 const [phone,setPhone]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState(false);
 const key="ekhaya-cart:"+storeSlug;
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(key)||"[]") as CartItem[])}catch{setItems([])}setReady(true)},[key]);
 function save(next:CartItem[]){setItems(next);localStorage.setItem(key,JSON.stringify(next))}
 const total=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 async function submit(){
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/storefront/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    storeSlug,customer:{first_name:firstName,last_name:lastName,email,phone},
    items:items.map(item=>({productId:item.productId,quantity:item.quantity})),message
   })});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Unable to submit your enquiry.");
   localStorage.removeItem(key);setItems([]);setSuccess(true);
  }catch(e){setError(e instanceof Error?e.message:"Unable to submit your enquiry.");}
  finally{setBusy(false);}
 }
 if(!ready)return <div className="public-store-empty">Loading your enquiry list…</div>;
 if(success)return <div className="public-store-empty"><h2>Enquiry submitted</h2><p>Thank you. Your enquiry has been sent to the store. The merchant will contact you using the details provided.</p><Link href={"/s/"+storeSlug}>Continue browsing →</Link></div>;
 if(!items.length)return <div className="public-store-empty">Your enquiry list is empty.<p><Link href={"/s/"+storeSlug}>Continue browsing →</Link></p></div>;
 return <div className="public-cart">
  <div className="public-cart-items">{items.map(item=><article key={item.productId} className="public-cart-item">
   {item.imageUrl?<img src={item.imageUrl} alt=""/>:<div className="public-cart-no-image">◇</div>}
   <div><Link href={"/s/"+storeSlug+"/products/"+item.slug}>{item.name}</Link><small>{formatStorePrice(item.price,currency)}</small>
    <div className="public-cart-quantity"><button type="button" onClick={()=>save(items.map(x=>x.productId===item.productId?{...x,quantity:Math.max(1,x.quantity-1)}:x))}>−</button><span>{item.quantity}</span><button type="button" onClick={()=>save(items.map(x=>x.productId===item.productId?{...x,quantity:Math.min(99,x.quantity+1)}:x))}>+</button><button type="button" className="public-cart-remove" onClick={()=>save(items.filter(x=>x.productId!==item.productId))}>Remove</button></div>
   </div><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong>
  </article>)}</div>
  <div className="public-cart-total"><span>Estimated catalogue total</span><strong>{formatStorePrice(total,currency)}</strong></div>
  <p className="public-cart-note">{isFree ? "This is an enquiry only. No payment is taken and stock is not reserved or deducted. The merchant will confirm availability, delivery and final pricing." : "This is your shopping bag. Final product prices and delivery totals are recalculated by the server before payment."}</p>
  {isFree ? (
  <section style={{marginTop:28}}>
   <h2>Send your enquiry</h2>
   <div className="store-settings-grid">
    <label>First name<input required autoComplete="given-name" value={firstName} onChange={e=>setFirstName(e.target.value)}/></label>
    <label>Last name<input autoComplete="family-name" value={lastName} onChange={e=>setLastName(e.target.value)}/></label>
    <label>Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Phone number<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
   </div>
   <label style={{display:"block",marginTop:16}}>Message (optional)<textarea rows={4} maxLength={1000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Ask about availability, delivery or product details."/></label>
   {error?<p role="alert">{error}</p>:null}
   <button className="public-store-button" type="button" disabled={busy||!firstName.trim()||!email.trim()} onClick={submit}>{busy?"Submitting…":"Submit enquiry →"}</button>
  </section>
  ) : (
   <section style={{marginTop:28}}>
    <h2>Ready to checkout?</h2>
    <p className="public-cart-note">Your order will be confirmed using the store&apos;s current catalogue prices and delivery settings. Payment is completed securely through the store&apos;s configured gateway.</p>
    <Link className="public-store-button" href={"/s/"+storeSlug+"/checkout"}>Proceed to secure checkout →</Link>
   </section>
  )}
  <p><Link href={"/s/"+storeSlug}>Continue shopping</Link></p>
 </div>;
}
