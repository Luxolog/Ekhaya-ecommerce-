"use client";

import { useEffect, useMemo, useState } from "react";
import { formatStorePrice } from "@/lib/storefront";

type Product = {id:string;name:string;slug:string;description:string|null;price:number|string;compare_at_price:number|string|null;category:string|null;status:string;imageUrl?:string};
type CartItem = {productId:string;name:string;slug:string;price:number;quantity:number;imageUrl?:string};
type Shipping = {enabled:boolean;method:string;fee:number;free_threshold:number|null;delivery_name:string;notes:string};
type Props = {storeSlug:string;currency:string;products:Product[];shipping:Shipping;collection:{address:string;instructions:string}};
export default function PreviewShoppingTest({storeSlug,currency,products,shipping,collection}:Props) {
 const key=`ekhaya-preview-cart:${storeSlug}`;
 const [items,setItems]=useState<CartItem[]>([]);
 const [ready,setReady]=useState(false);
 const [open,setOpen]=useState(false);
 const [fulfilment,setFulfilment]=useState<"collection"|"delivery">("collection");
 const [address,setAddress]=useState({line1:"",line2:"",city:"",province:"",postal:"",country:"South Africa"});
 const [notice,setNotice]=useState("");
 useEffect(()=>{try{const parsed=JSON.parse(localStorage.getItem(key)||"[]");setItems(Array.isArray(parsed)?parsed:[])}catch{setItems([])}setReady(true)},[key]);
 function save(next:CartItem[]){setItems(next);localStorage.setItem(key,JSON.stringify(next));setNotice("Your test cart has been updated.");}
 function add(p:Product){const price=Number(p.price);const found=items.find(x=>x.productId===p.id);save(found?items.map(x=>x.productId===p.id?{...x,quantity:Math.min(99,x.quantity+1)}:x):[...items,{productId:p.id,name:p.name,slug:p.slug,price,quantity:1,imageUrl:p.imageUrl}]);setOpen(true);}
 const subtotal=useMemo(()=>items.reduce((sum,x)=>sum+x.price*x.quantity,0),[items]);
 const quote=fulfilment==="delivery"&&shipping.method==="quote";
 const free=fulfilment==="delivery"&&shipping.enabled&&shipping.method==="flat_rate"&&shipping.free_threshold!==null&&subtotal>=shipping.free_threshold;
 const fee=fulfilment==="delivery"&&shipping.enabled&&shipping.method==="flat_rate"&&!free?Number(shipping.fee||0):0;
 const total=subtotal+fee;
 const addressValid=address.line1.trim().length>=3&&address.city.trim().length>=2&&address.province.trim().length>=2&&address.postal.trim().length>=3&&address.country.trim().length>=2;
 return <section className="preview-shopping-test">
  <div className="preview-cart-toolbar"><div><strong>Shopping test mode</strong><small>Safe preview only · no real orders, payments or stock changes</small></div><button type="button" onClick={()=>setOpen(!open)}>Shopping bag ({items.reduce((n,x)=>n+x.quantity,0)}) · {formatStorePrice(subtotal,currency)} {open?"−":"+"}</button></div>
  {open&&<div className="preview-cart-panel">
   <div className="preview-cart-columns"><div><h3>Your shopping bag</h3>{!ready?<p>Loading test cart…</p>:items.length===0?<p>Your cart is empty. Add a product to try it out.</p>:items.map(item=><article className="preview-cart-row" key={item.productId}>{item.imageUrl?<img src={item.imageUrl} alt=""/>:<span className="preview-cart-image">◇</span>}<div className="preview-cart-item-copy"><strong>{item.name}</strong><small>{formatStorePrice(item.price,currency)}</small><div className="preview-cart-controls"><button type="button" aria-label="Decrease quantity" onClick={()=>save(items.map(x=>x.productId===item.productId?{...x,quantity:Math.max(1,x.quantity-1)}:x))}>−</button><b>{item.quantity}</b><button type="button" aria-label="Increase quantity" onClick={()=>save(items.map(x=>x.productId===item.productId?{...x,quantity:Math.min(99,x.quantity+1)}:x))}>+</button><button type="button" className="preview-cart-remove" onClick={()=>save(items.filter(x=>x.productId!==item.productId))}>Remove</button></div></div><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></article>)}</div>
   <aside className="preview-fulfilment"><h3>Collection or delivery</h3><label>How would you like to receive your order?<select value={fulfilment} onChange={e=>setFulfilment(e.target.value as "collection"|"delivery")}><option value="collection">Collection</option><option value="delivery" disabled={!shipping.enabled}>Delivery</option></select></label>
    {fulfilment==="collection"?<div className="preview-fulfilment-note"><b>Collection selected</b><p>{collection.address||"Collection address has not been added yet."}</p>{collection.instructions&&<p>{collection.instructions}</p>}<strong>No delivery fee</strong></div>:<><div className="preview-address-grid"><label className="wide">Street address<input value={address.line1} onChange={e=>setAddress({...address,line1:e.target.value})} placeholder="Street and number"/></label><label className="wide">Unit / complex (optional)<input value={address.line2} onChange={e=>setAddress({...address,line2:e.target.value})}/></label><label>City / town<input value={address.city} onChange={e=>setAddress({...address,city:e.target.value})}/></label><label>Province<input value={address.province} onChange={e=>setAddress({...address,province:e.target.value})}/></label><label>Postal code<input value={address.postal} onChange={e=>setAddress({...address,postal:e.target.value})}/></label><label>Country<input value={address.country} onChange={e=>setAddress({...address,country:e.target.value})}/></label></div>{!addressValid&&<small className="preview-address-hint">Complete street address, city, province, postal code and country to pass the delivery test.</small>}{shipping.notes&&<p className="preview-fulfilment-note">{shipping.notes}</p>}</>}
    <div className="preview-test-totals"><div><span>Subtotal</span><b>{formatStorePrice(subtotal,currency)}</b></div>{fulfilment==="delivery"?<div><span>{shipping.delivery_name||"Delivery"}{quote?" · fee to be confirmed":free?" · free":""}</span><b>{quote?"To be confirmed":formatStorePrice(fee,currency)}</b></div>:<div><span>Delivery</span><b>{formatStorePrice(0,currency)}</b></div>}<div className="grand"><span>Estimated total</span><b>{formatStorePrice(total,currency)}{quote?" + delivery fee":""}</b></div></div>
    <button type="button" className="preview-test-validate" disabled={!items.length||(fulfilment==="delivery"&&!addressValid)} onClick={()=>setNotice(fulfilment==="collection"?"Collection test passed: no delivery fee is applied.":quote?"Delivery address test passed. Delivery fee is correctly marked for merchant confirmation.":free?"Delivery test passed: free-delivery threshold applied.":"Delivery test passed: address captured and configured delivery fee applied.")}>Test this checkout selection</button>
    {notice&&<p className="preview-test-notice" role="status">{notice}</p>}
   </aside></div>
  </div>}
  <div className="preview-product-actions"><span>{products.length} catalogue items</span><small>Select Add to cart on a product below to test your customer shopping experience.</small></div>
  <div className="public-product-grid">{products.map(p=><article className="public-product-card" key={p.id}><div className="public-product-image">{p.imageUrl?<img src={p.imageUrl} alt={p.name} loading="lazy"/>:<span className="public-product-placeholder">◇</span>}<span className="public-sale-tag">{p.status==="draft"?"DRAFT":"PREVIEW"}</span></div><div className="public-product-info">{p.category&&<span className="public-product-category">{p.category}</span>}<h3>{p.name}</h3>{p.description&&<p>{p.description}</p>}<div className="public-product-price"><strong>{formatStorePrice(Number(p.price),currency)}</strong>{p.compare_at_price&&Number(p.compare_at_price)>Number(p.price)?<del>{formatStorePrice(Number(p.compare_at_price),currency)}</del>:null}</div><button type="button" className="public-store-button" onClick={()=>add(p)}>Add to cart →</button></div></article>)}</div>
 </section>;
}
