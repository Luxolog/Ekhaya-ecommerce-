import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProposalWorkspace from "./proposal-workspace";
import "./convert.css";

export default async function ElevateConvertPage() {
  const supabase = (await createClient()) as any;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: stores, error } = await supabase
    .from("stores")
    .select("id,name")
    .eq("owner_user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return <main className="dashboard-shell"><section className="dashboard-card"><h1>Elevate Convert</h1><p>We couldn’t load your businesses. Please refresh and try again.</p><Link href="/dashboard/elevate">Back to Elevate</Link></section></main>;
  }

  const storeIds = (stores ?? []).map((store: { id: string }) => store.id);
  const { data: proposals } = storeIds.length
    ? await supabase.from("elevate_proposals").select("id,store_id,client_name,client_email,title,total_amount,status,valid_until,created_at,response_message,responded_at").eq("owner_user_id", auth.user.id).in("store_id", storeIds).order("created_at", { ascending: false }).limit(100)
    : { data: [] };

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard">Dashboard</Link><span> / </span><Link href="/dashboard/elevate">Elevate</Link><span> / Convert</span><span> · </span><Link href="/dashboard/elevate/convert/invoices">Invoices & Sales</Link></nav></header>
      <section className="dashboard-content">
        <div className="dashboard-section-heading"><div><p className="eyebrow">ELEVATE · SALES</p><h1>Elevate Convert</h1><p>Create professional quotes and proposals, then track each client’s decision in one place.</p></div><Link className="button-primary" href="/dashboard/elevate/convert/invoices">Open Invoices & Sales</Link></div>
        <ProposalWorkspace stores={stores ?? []} proposals={proposals ?? []} ownerId={auth.user.id} />
        <p className="elevate-disclaimer">Create a secure client proposal link for sharing. Clients can accept, decline or request changes online; the response is recorded in your dashboard. This is not an electronic signature, automated email, payment collection or invoice conversion.</p>
      </section>
    </main>
  );
}
