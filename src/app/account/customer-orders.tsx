import Link from "next/link";
"use client";
import { useEffect, useState } from "react";
type Order = { orderNumber:number; status:string; paymentStatus:string; currency:string; total:number|string; placedAt:string; courier:string|null; trackingNumber:string|null; trackingUrl:string|null; dispatchedAt:string|null; deliveredAt:string|null; storeName:string; storeSlug:string|null };
export default function CustomerOrders() {
 const [orders,setOrders]=useState<Order[]>([]); const [error,setError]=useState(""); const [loading,setLoading]=useState(true);
 useEffect(()=>{let live=true;(async()=>{try{const response=await fetch("/api/customer-account/orders",{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to load orders.");if(live)setOrders(data.orders??[]);}catch(e){if(live)setError(e instanceof Error?e.message:"Order history unavailable.");}finally{if(live)setLoading(false);}})();return()=>{live=false}},[]);
 if(loading)return <div className="empty-state">Loading your orders…</div>;
 if(error)return <div className="form-error" role="alert">{error}</div>;
 if(!orders.length)return <div className="empty-state"><h3>No orders found for this email yet.</h3><p>Orders placed using this email address will appear here once recorded.</p><Link className="text-link" href="/">Browse stores →</Link></div>;
 return <div className="orders-list">{orders.map(order=><article className="merchant-order-card" key={order.orderNumber}><div className="merchant-order-top"><div><span className="eyebrow">ORDER #{order.orderNumber}</span><h2>{order.storeName}</h2><small>{new Date(order.placedAt).toLocaleDateString("en-ZA",{dateStyle:"medium"})}</small></div><div className="order-list-actions"><strong>{new Intl.NumberFormat("en-ZA",{style:"currency",currency:order.currency||"ZAR"}).format(Number(order.total))}</strong><span>{order.status} · {order.paymentStatus}</span></div></div>{order.trackingNumber&&<p>Tracking: <strong>{order.trackingNumber}</strong> {order.trackingUrl&&<a className="text-link" href={order.trackingUrl} target="_blank" rel="noreferrer">Track shipment ↗</a>}</p>}{order.storeSlug&&<Link className="text-link" href={`/s/${order.storeSlug}`}>Visit store →</Link>}</article>)}</div>;
}
