"use client";

import { useState } from "react";

type CartItem={productId:string;slug:string;name:string;price:number;quantity:number;imageUrl?:string;selectedOption?:string};
type ProductInput={id:string;slug:string;name:string;price:number;imageUrl?:string;options?:string[];selectedOption?:string};
export default function AddToCartButton({storeSlug,product}:{storeSlug:string;product:ProductInput}) {
  const [option,setOption]=useState(product.options?.[0] ?? "");
  const [added,setAdded]=useState(false);
  function add(){
    try {
      const key=`ekhaya-cart:${storeSlug}`;
      const items=JSON.parse(localStorage.getItem(key)||"[]") as CartItem[];
      const selected=product.selectedOption ?? option;
      const existing=items.find((item)=>item.productId===product.id&&item.selectedOption===selected);
      if(existing) existing.quantity=Math.min(existing.quantity+1,99);
      else items.push({productId:product.id,slug:product.slug,name:product.name,price:product.price,quantity:1,imageUrl:product.imageUrl,selectedOption:selected||undefined});
      localStorage.setItem(key,JSON.stringify(items));
      setAdded(true);
      window.setTimeout(()=>setAdded(false),1800);
    } catch { setAdded(false); }
  }
  return <div className="public-add-cart-controls">
    {product.options?.length && !product.selectedOption ? <label className="public-product-description"><strong>Choose your lesson transmission</strong><select value={option} onChange={(event)=>setOption(event.target.value)}>{product.options.map((value)=><option key={value} value={value}>{value}</option>)}</select></label> : null}
    <button type="button" className="public-store-button public-add-cart" onClick={add}>{added?"Added to cart ✓":"Add to cart →"}</button>
  </div>;
}
