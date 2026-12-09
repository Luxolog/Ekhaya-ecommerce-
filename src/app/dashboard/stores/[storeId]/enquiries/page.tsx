import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function EnquiriesPage({params}:{params:Promise<{storeId:string}>}) {
 const {storeId}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(storeId)) notFound();
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,owner_user_id").eq("id",storeId).maybeSingle();
 if(!store) notFound();
 const isOwner=store.owner_user_id===user.id;
 const {data:membership}=isOwner?{data:null}:await supabase.from("store_members")
  .select("role").eq("store_id",storeId).eq("user_id",user.id).in("role",["owner","admin","manager"]).maybeSingle();
 if(!isOwner&&!membership) notFound();
 const {data:enquiries,error}=await supabase.from("store_enquiries")
  .select("id,customer_name,customer_email,customer_phone,message,items,status,created_at")
  .eq("store_id",storeId).order("created_at",{ascending:false}).limit(100);
 if(error) throw new Error("Unable to load store enquiries.");
 const rows=enquiries??[];
 const fresh=rows.filter(x=>x.status==="new").length;
 return <main className="dashboard-shell">
  <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={"/dashboard/stores/"+storeId}>← Store overview</Link></header>
  <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / CUSTOMER REQUESTS</div>
   <h1>Enquiries</h1><p className="dashboard-lead">Customer requests from your storefront. These are not orders: no payment or stock deduction takes place.</p>
   <div className="dashboard-summary"><article><span>ALL ENQUIRIES</span><strong>{rows.length}</strong><small>Latest 100 requests</small></article><article><span>NEW</span><strong>{fresh}</strong><small>Awaiting your response</small></article></div>
   {rows.length ? <div className="orders-list">{rows.map(row=><article className="merchant-order-card" key={row.id}>
    <div className="merchant-order-top"><div><span className="eyebrow">ENQUIRY · {new Date(row.created_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short"})}</span><h2>{row.customer_name}</h2><p><a href={"mailto:"+row.customer_email}>{row.customer_email}</a>{row.customer_phone?" · "+row.customer_phone:""}</p></div><strong className="status-pill">{row.status}</strong></div>
    <div className="merchant-order-items">{(Array.isArray(row.items)?row.items as Array<{name?:string;quantity?:number;line_total?:number;unit_price?:number}>:[]).map((item,i)=><div key={i}><span>{item.name} × {item.quantity} · {Number(item.unit_price||0).toFixed(2)} each</span><strong>{Number(item.line_total||0).toFixed(2)}</strong></div>)}</div>
    {row.message?<p className="merchant-order-note">{row.message}</p>:null}
    <form action="/api/storefront/enquiries/status" method="post" className="enquiry-status-form">
     <input type="hidden" name="storeId" value={storeId}/><input type="hidden" name="enquiryId" value={row.id}/>
     <label>Update status <select name="status" defaultValue={row.status}>{["new","contacted","quoted","accepted","declined","converted","closed"].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
     <button className="button button-outline" type="submit">Save status</button>
    </form>
   </article>)}</div>:<div className="empty-state"><h3>No enquiries yet</h3><p>Customer enquiries submitted through your storefront will appear here.</p></div>}
  </section>
 </main>;
}
