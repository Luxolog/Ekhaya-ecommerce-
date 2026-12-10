import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BillingPlans from "./billing-plans";

export default async function BillingPage({searchParams}:{searchParams:Promise<{payment?:string;ref?:string;provider?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const [{data:plans},{data:subscription}] = await Promise.all([
    supabase.from("plans").select("code,name,monthly_price_zar,max_stores,max_products,custom_domain,professional_email").eq("is_active",true).gt("monthly_price_zar",0).order("monthly_price_zar"),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end").eq("user_id",user.id).in("status",["active","trialing","pending","past_due"]).order("created_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  const active = subscription && ["active","trialing"].includes(subscription.status) ? subscription : null;
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link><Link className="signout-button" href="/dashboard">← Dashboard</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">YOUR EKHAYA HUB ACCOUNT</div><h1>Choose your plan.</h1>
      <p className="dashboard-lead">Start with the plan that fits your business. Choose PayFast or iKhokha at checkout. Your subscription is activated only after the provider confirms payment.</p>
      {params.payment==="return" && <div className="success-panel"><strong>Payment submitted.</strong><p>We are waiting for {params.provider==="ikhokha"?"iKhokha":"PayFast"} verified confirmation. Your plan activates only after the payment notification is validated.</p></div>}
      {params.payment==="cancelled" && <div className="form-error">Checkout was cancelled. No paid access has been activated.</div>}
      {subscription && <div className="success-panel"><strong>Subscription status: {subscription.status}</strong><p>{active ? `Your current plan is ${subscription.plan_code}.` : "Your latest subscription is awaiting payment or needs attention."} {subscription.current_period_end ? `Period ends ${new Date(subscription.current_period_end).toLocaleDateString("en-ZA")}.` : ""}</p></div>}
      <BillingPlans plans={plans??[]} activePlan={active?.plan_code??null}/>
      <p className="pricing-footnote">PayFast and iKhokha checkout currently cover one paid monthly period at a time; they do not yet create automatic recurring mandates. Automatic recurring subscriptions are planned through Paystack, subject to merchant account approval and secure server-side configuration. Your plan activates only after a verified provider notification, never from the browser return page.</p>
    </section>
  </main>;
}
