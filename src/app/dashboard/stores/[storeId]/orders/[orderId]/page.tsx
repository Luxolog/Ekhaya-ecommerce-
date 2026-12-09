import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrderStatusControl from "../order-status-control";
import FulfillmentControl from "./fulfillment-control";
import ManualEftPaymentConfirmation from "./manual-eft-payment-confirmation";
import { formatStorePrice } from "@/lib/storefront";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function OrderDetailPage({params}:{params:Promise<{storeId:string;orderId:string}>}){
 const {storeId,orderId}=await params;const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,currency,owner_user_id,storefront_appearance").eq("id",storeId).maybeSingle();if(!store)notFound();
 const {data:member}=await supabase.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle();
 const canManagePayments=store.owner_user_id===user.id||["owner","admin","manager"].includes(member?.role??"");
 const appearance=store.storefront_appearance&&typeof store.storefront_appearance==="object"&&!Array.isArray(store.storefront_appearance)?store.storefront_appearance as Record<string,unknown>:{};
 const eftEnabled=appearance.eft_enabled===true;
 const {data:order,error}=await supabase.from("orders").select("id,order_number,status,payment_status,customer_email,grand_total,currency,subtotal,discount_total,shipping_total,tax_total,placed_at,customer_note,shipping_address,billing_address,courier_name,tracking_number,tracking_url,dispatched_at,delivered_at,order_items(id,product_name,sku,quantity,unit_price,line_total,product_snapshot)").eq("id",orderId).eq("store_id",storeId).maybeSingle();
 if(error||!order)notFound();
 const admin=createAdminClient();
 const {data:eftProof}=canManagePayments?await admin.from("eft_payment_proofs").select("status,original_filename,submitted_at,rejection_reason,storage_path").eq("order_id",orderId).eq("store_id",storeId).maybeSingle():{data:null};
 const {data:signedProof}=canManagePayments&&eftProof?.storage_path?await admin.storage.from("eft-payment-proofs").createSignedUrl(eftProof.storage_path,600):{data:null};
 const address=order.shipping_address&&typeof order.shipping_address==="object"&&!Array.isArray(order.shipping_address)?order.shipping_address as Record<string,unknown>:null;
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}/orders`}>← All orders</Link></header>
 <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / ORDER DETAILS</div><div className="order-detail-heading"><div><h1>Order #{order.order_number}</h1><p className="dashboard-lead">Placed {new Date(order.placed_at).toLocaleString("en-ZA",{dateStyle:"full",timeStyle:"short"})}</p></div><OrderStatusControl orderId={order.id} storeId={storeId} initialStatus={order.status}/></div>
 <FulfillmentControl orderId={order.id} initialStatus={order.status} courierName={order.courier_name} trackingNumber={order.tracking_number} trackingUrl={order.tracking_url} dispatchedAt={order.dispatched_at} deliveredAt={order.delivered_at}/><div className="order-detail-grid"><section className="merchant-order-card"><h2>Items ordered</h2><div className="merchant-order-items">{order.order_items.map(item=><div className="order-detail-item" key={item.id}><span><strong>{item.product_name}</strong><small>{item.sku||"No SKU"} · Qty {item.quantity} · {formatStorePrice(Number(item.unit_price),order.currency)} each</small></span><strong>{formatStorePrice(Number(item.line_total),order.currency)}</strong></div>)}</div>
 <div className="order-totals"><div><span>Subtotal</span><strong>{formatStorePrice(Number(order.subtotal),order.currency)}</strong></div><div><span>Discount</span><strong>{formatStorePrice(Number(order.discount_total),order.currency)}</strong></div><div><span>Shipping</span><strong>{formatStorePrice(Number(order.shipping_total),order.currency)}</strong></div><div><span>Tax</span><strong>{formatStorePrice(Number(order.tax_total),order.currency)}</strong></div><div className="order-grand-total"><span>Order total</span><strong>{formatStorePrice(Number(order.grand_total),order.currency)}</strong></div></div></section>
 <aside className="merchant-order-card order-customer-card"><h2>Customer</h2><p><strong>{order.customer_email}</strong></p>{address&&<><h3>Shipping address</h3><p>{Object.values(address).filter(v=>typeof v==="string"&&v.trim()).join(", ")}</p></>}{order.customer_note&&<><h3>Customer note</h3><p>{order.customer_note}</p></>}<div className="order-payment-callout"><span>PAYMENT STATUS</span><strong className={`payment-state payment-${order.payment_status}`}>{order.payment_status}</strong><small>For EFT orders, confirm payment only after cleared funds are visible in your bank account.</small>{eftEnabled&&<div className="eft-proof-review"><h3>Proof of payment</h3>{eftProof?<><p>Status: <strong>{eftProof.status}</strong></p><p>{eftProof.original_filename}</p>{signedProof?.signedUrl&&<p><a className="text-link" href={signedProof.signedUrl} target="_blank" rel="noreferrer">View submitted proof →</a></p>}{eftProof.rejection_reason&&<p>Reason: {eftProof.rejection_reason}</p>}</>:<p>No proof of payment has been submitted yet.</p>}</div>}{canManagePayments&&eftEnabled&&order.payment_status==="unpaid"&&<ManualEftPaymentConfirmation orderId={order.id} proofSubmitted={eftProof?.status==="submitted"}/>}</div></aside></div>
 </section></main>;
}
