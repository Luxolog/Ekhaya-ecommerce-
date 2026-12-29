import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrderStatusControl from "./order-status-control";
import { formatStorePrice } from "@/lib/storefront";

export default async function OrdersPage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const [{data:store},{data:member}]=await Promise.all([supabase.from("stores").select("id,name,currency,owner_user_id").eq("id",storeId).maybeSingle(),supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()]);if(!store||(store.owner_user_id!==user.id&& !["owner","admin","manager"].includes(member?.role??"")))notFound();
 const {data:orders,error}=await supabase.from("orders").select("id,order_number,status,payment_status,customer_email,grand_total,currency,placed_at,customer_note,order_items(id,product_name,quantity,unit_price,line_total)").eq("store_id",storeId).order("placed_at",{ascending:false}).limit(100);
 if(error)throw new Error("Unable to load orders.");
 const rows=orders??[];
 const pending=rows.filter(o=>o.status==="pending"||o.status==="payment_pending").length;
 const revenue=rows.filter(o=>o.payment_status==="paid").reduce((sum,o)=>sum+Number(o.grand_total),0);
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
 <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / SALES</div><h1>Orders</h1><p className="dashboard-lead">Review customer orders, track fulfilment and keep payment status clear.</p>
 <div className="dashboard-summary order-summary"><article><span>ALL ORDERS</span><strong>{rows.length}</strong><small>Latest 100 orders</small></article><article><span>NEEDS ATTENTION</span><strong>{pending}</strong><small>Pending or awaiting payment</small></article><article><span>PAID SALES</span><strong>{formatStorePrice(revenue,store.currency)}</strong><small>Confirmed paid orders only</small></article></div>
 {rows.length? <div className="orders-list">{rows.map(order=><article className="merchant-order-card" key={order.id}><div className="merchant-order-top"><div><span className="eyebrow">ORDER #{order.order_number}</span><h2>{order.customer_email}</h2><small>{new Date(order.placed_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short"})}</small></div><div className="order-list-actions"><strong>{formatStorePrice(Number(order.grand_total),order.currency)}</strong><Link className="text-link" href={`/dashboard/stores/${storeId}/orders/${order.id}`}>View order details →</Link></div></div>
 <div className="merchant-order-items">{order.order_items.map(item=><div key={item.id}><span>{item.product_name} × {item.quantity}</span><strong>{formatStorePrice(Number(item.line_total),order.currency)}</strong></div>)}</div>
 <div className="merchant-order-bottom"><div><span>PAYMENT</span><strong className={`payment-state payment-${order.payment_status}`}>{order.payment_status}</strong></div><div><span>FULFILMENT</span><OrderStatusControl orderId={order.id} storeId={storeId} initialStatus={order.status}/></div></div>
 {order.customer_note&&<p className="merchant-order-note">Customer note: {order.customer_note}</p>}</article>)}</div>:<div className="empty-state"><div className="empty-icon">↗</div><h3>Your orders will appear here.</h3><p>When a customer completes checkout, their order details will be listed in this workspace.</p></div>}
 <p className="pricing-footnote">Orders submitted through the current checkout are recorded as unpaid. Payment status must only be changed after the payment provider confirms receipt.</p>
 </section></main>;
}
