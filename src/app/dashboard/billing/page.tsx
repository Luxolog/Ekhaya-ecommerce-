import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BillingPlans from "./billing-plans";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function BillingPage({searchParams}:{searchParams:Promise<{payment?:string;ref?:string;provider?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const admin = createAdminClient();
  const [{data:plans},{data:subscription},{data:payments}] = await Promise.all([
    supabase.from("plans").select("code,name,monthly_price_zar,max_stores,max_products,custom_domain,professional_email").eq("is_active",true).gt("monthly_price_zar",0).order("monthly_price_zar"),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end,billing_provider,provider_subscription_reference,cancel_at_period_end").eq("user_id",user.id).in("status",["active","trialing","pending","past_due"]).order("created_at",{ascending:false}).limit(1).maybeSingle(),
    admin.from("platform_subscription_payments").select("id,provider,amount,currency,status,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20)
  ]);
  const active = subscription && ["active","trialing"].includes(subscription.status) ? subscription : null;
  const managePaystack = subscription?.billing_provider === "paystack" && ["active","past_due"].includes(subscription.status);
  const providerName = params.provider === "paystack" ? "Paystack" : params.provider === "ikhokha" ? "iKhokha" : "PayFast";
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link><Link className="signout-button" href="/dashboard">← Dashboard</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">YOUR EKHAYA HUB ACCOUNT</div><h1>Choose your plan.</h1>
      <p className="dashboard-lead">Choose the plan that fits your business. Paystack is the recurring monthly option, subject to account approval and configuration. iKhokha and PayFast are one-off payments for a monthly period. Paid access activates only after verified payment confirmation.</p>
      {params.payment==="return" && <div className="success-panel"><strong>{providerName} payment confirmed.</strong><p>Your subscription status is updated after server-side payment verification.</p></div>}
      {params.payment==="failed" && <div className="form-error">The {providerName} payment could not be verified. No paid access has been granted. Check your payment status or try again.</div>}
      {params.payment==="cancelled" && <div className="form-error">Checkout was cancelled. No paid access has been activated.</div>}
      {subscription && <div className="success-panel"><strong>Subscription status: {subscription.status}</strong><p>{active ? `Your current plan is ${subscription.plan_code}.` : "Your latest subscription is awaiting payment or needs attention."} {subscription.current_period_end ? `Current period ends ${new Date(subscription.current_period_end).toLocaleDateString("en-ZA")}.` : ""} {subscription.cancel_at_period_end ? "It is set not to renew." : ""}</p></div>}
      <BillingPlans plans={plans??[]} activePlan={active?.plan_code??null} managePaystack={managePaystack}/>
      <section className="dashboard-section"><h2>Payment history</h2>{!payments?.length ? <p className="dashboard-lead">Your platform subscription payments will appear here.</p> : <div className="store-list">{payments.map(payment=><article className="store-row" key={payment.id}><div><strong>{payment.provider.toUpperCase()} · {payment.currency} {Number(payment.amount).toFixed(2)}</strong><small>{new Date(payment.created_at).toLocaleString("en-ZA")} · {payment.status}</small></div></article>)}</div>}</section>
      <p className="pricing-footnote">Paystack recurring subscriptions are created only after successful initial authorisation and verified provider events. PayFast and iKhokha remain one-off payments for one monthly period. A browser return alone never activates or renews a plan.</p>
    </section>
  </main>;
}
