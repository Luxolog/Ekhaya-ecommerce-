import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function StoreAnalyticsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const analyticsDb = supabase as any;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();
  const { data: property } = await analyticsDb.from("analytics_properties").select("id,tracking_status,consent_required,canonical_url").eq("store_id", storeId).eq("property_kind", "hub_store").maybeSingle();
  const { count: views, error: viewsError } = property?.tracking_status === "active"
    ? await analyticsDb.from("website_analytics_events").select("id", { count: "exact", head: true }).eq("property_id", property.id).eq("event_type", "page_view")
    : { count: null, error: null };
  const { data: recentEvents, error: eventsError } = property?.tracking_status === "active"
    ? await analyticsDb.from("website_analytics_events").select("page_path,created_at,visitor_id").eq("property_id", property.id).eq("event_type", "page_view").order("created_at", { ascending: false }).limit(50)
    : { data: [], error: null };
  const uniqueVisitors = new Set((recentEvents ?? []).map((event: { visitor_id: string | null }) => event.visitor_id)).size;
  const trackingActive = property?.tracking_status === "active" && !viewsError && !eventsError;
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href={`/dashboard/stores/${storeId}`}>Ekhaya<span className="brand-light"> Hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / PERFORMANCE</div><h1>Store analytics</h1><p className="dashboard-lead">Understand how customers discover and browse your storefront.</p>
      <div className="dashboard-summary"><article><span>PAGE VIEWS</span><strong>{trackingActive ? views ?? 0 : "—"}</strong><small>Recorded storefront page views</small></article><article><span>UNIQUE VISITORS</span><strong>{trackingActive ? uniqueVisitors : "—"}</strong><small>Unique visitors in latest 50 events</small></article><article><span>TRACKING STATUS</span><strong>{property?.tracking_status ?? "Not configured"}</strong><small>Consent-based analytics</small></article></div>
      {!trackingActive && <div className="empty-state"><h3>Store visitor tracking is not active yet.</h3><p>{property?.tracking_status === "pending_consent" ? "The analytics property is waiting for consent/tracking activation. Visitor totals are not being estimated or fabricated." : "This store does not currently have an active analytics property. Visitor reporting will appear once tracking is enabled."}</p></div>}
      {trackingActive && (recentEvents?.length ? <div className="orders-list"><h2>Recent storefront visits</h2>{recentEvents.map((event: { page_path: string; created_at: string; visitor_id: string | null },index: number)=><article className="merchant-order-card" key={`${event.created_at}-${index}`}><div className="merchant-order-top"><div><h2>{event.page_path}</h2><small>{new Date(event.created_at).toLocaleString("en-ZA")}</small></div></div></article>)}</div> : <div className="empty-state"><h3>No visits recorded yet.</h3><p>Visits will appear here when consent-based tracking records page views.</p></div>)}
      <p className="pricing-footnote">Visitor totals are based on analytics events recorded for this store only. Unique visitors shown here are deduplicated within the latest 50 events, not a lifetime unique-visitor total.</p>
    </section>
  </main>;
}
