import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import OrderStatusControl from "../order-status-control";
import FulfillmentControl from "./fulfillment-control";
import EftPaymentControl from "./eft-payment-control";
import DeliveryQuoteControl from "./delivery-quote-control";
import DeliveryQuoteControl from "./delivery-quote-control";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatStorePrice } from "@/lib/storefront";

export default async function OrderDetailPage({params}:{params:Promise<{storeId:string;orderId:string}>}){
 const {storeId,orderId}=await params;const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,currency").eq("id",storeId).maybeSingle();if(!store)notFound();
 const {data:order,error}=await supabase.from("orders").select("id,order_number,status,payment_status,customer_email,grand_total,currency,subtotal,discount_total,shipping_total,tax_total,placed_at,customer_note,shipping_address,billing_address,fulfilment_method,fulfilment_details,courier_name,tracking_number,tracking_url,dispatched_at,delivered_at,order_items(id,product_name,sku,quantity,unit_price,line_total,product_snapshot)").eq("id",orderId).eq("store_id",storeId).maybeSingle();
 if(error||!order)notFound();
 const admin=createAdminClient();
 const [{data:payfast},{data:eftSettings}]=await Promise.all([
  admin.from("store_payment_secrets").select("connection_status").eq("store_id",storeId).eq("provider","payfast").maybeSingle(),
  admin.from("store_eft_settings").select("enabled").eq("store_id",storeId).maybeSingle()
 ]);
 const availableQuoteMethods:string[]=[];
 if(payfast?.connection_status==="verified")availableQuoteMethods.push("payfast");
 if(eftSettings?.enabled)availableQuoteMethods.push("eft");
 const fulfilmentDetails=order.fulfilment_details&&typeof order.fulfilment_details==="object"&&!Array.isArray(order.fulfilment_details)?order.fulfilment_details as Record<string,unknown>:{};
 const awaitingQuote=order.fulfilment_method==="delivery"&&fulfilmentDetails.fee_to_be_confirmed===true&&order.payment_status!=="paid";
 const {data:eftTransaction}=await supabase.from("payment_transactions").select("id").eq("order_id",orderId).eq("store_id",storeId).eq("provider","manual").eq("status","pending").maybeSingle();
 const address=order.shipping_address&&typeof order.shipping_address==="object"&&!Array.isArray(order.shipping_address)?order.shipping_address as Record<string,unknown>:null;
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}/orders`}>← All orders</Link></header>
 <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / ORDER DETAILS</div><div className="order-detail-heading"><div><h1>Order #{order.order_number}</h1><p className="dashboard-lead">Placed {new Date(order.placed_at).toLocaleString("en-ZA",{dateStyle:"full",timeStyle:"short"})}</p></div><OrderStatusControl orderId={order.id} storeId={storeId} initialStatus={order.status}/></div>
 {awaitingQuote&&availableQuoteMethods.length>0?<DeliveryQuoteControl storeId={storeId} orderId={order.id} currency={order.currency} initialFee={Number(order.shipping_total)} subtotal={Number(order.subtotal)-Number(order.discount_total)+Number(order.tax_total)} availableMethods={availableQuoteMethods}/>:null}
 {awaitingQuote?<DeliveryQuoteControl storeId={storeId} orderId={order.id} currency={order.currency} initialFee={Number(order.shipping_total)} subtotal={Number(order.subtotal)-Number(order.discount_total)+Number(order.tax_total)} availableMethods={availableQuoteMethods}/>:null}
 <FulfillmentControl orderId={order.id} storeId={storeId} initialStatus={order.status} courierName={order.courier_name} trackingNumber={order.tracking_number} trackingUrl={order.tracking_url} dispatchedAt={order.dispatched_at} deliveredAt={order.delivered_at}/><div className="order-detail-grid"><section className="merchant-order-card"><h2>Items ordered</h2><div className="merchant-order-items">{order.order_items.map(item=><div className="order-detail-item" key={item.id}><span><strong>{item.product_name}</strong><small>{item.sku||"No SKU"} · Qty {item.quantity} · {formatStorePrice(Number(item.unit_price),order.currency)} each</small></span><strong>{formatStorePrice(Number(item.line_total),order.currency)}</strong></div>)}</div>
 <div className="order-totals"><div><span>Subtotal</span><strong>{formatStorePrice(Number(order.subtotal),order.currency)}</strong></div><div><span>Discount</span><strong>{formatStorePrice(Number(order.discount_total),order.currency)}</strong></div><div><span>Shipping</span><strong>{formatStorePrice(Number(order.shipping_total),order.currency)}</strong></div><div><span>Tax</span><strong>{formatStorePrice(Number(order.tax_total),order.currency)}</strong></div><div className="order-grand-total"><span>Order total</span><strong>{formatStorePrice(Number(order.grand_total),order.currency)}</strong></div></div></section>
 <aside className="merchant-order-card order-customer-card"><h2>Customer</h2><p><strong>{order.customer_email}</strong></p>{address&&<><h3>Shipping address</h3><p>{Object.values(address).filter(v=>typeof v==="string"&&v.trim()).join(", ")}</p></>}{order.customer_note&&<><h3>Customer note</h3><p>{order.customer_note}</p></>}<div className="order-payment-callout"><span>PAYMENT STATUS</span><strong className={`payment-state payment-${order.payment_status}`}>{order.payment_status}</strong><small>Do not mark as paid until payment has been confirmed.</small></div>{eftTransaction&&order.payment_status!=="paid"&&<EftPaymentControl orderId={order.id} storeId={storeId} initialPaid={false}/>}</aside></div>
 </section></main>;
}
