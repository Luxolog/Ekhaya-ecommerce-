import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BillingCheckoutButton from "./billing-checkout-button";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: plans }, { data: subscription }] = await Promise.all([
    supabase.from("plans").select("code,name,monthly_price_zar,max_products,max_stores").eq("is_active", true).order("monthly_price_zar"),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end,billing_provider").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const params = await searchParams;
  const paymentMessage = params.payment === "verified"
    ? "Payment verified. Your plan is active."
    : params.payment === "pending_verification"
      ? "We are still confirming your payment. Refresh this page shortly."
      : params.payment === "missing_reference" ? "The payment reference was missing. Please contact support." : null;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href="/dashboard">Back to dashboard</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">ACCOUNT & BILLING</div>
        <h1>Your Ekhaya Hub plan.</h1>
        <p className="dashboard-lead">Manage your platform subscription. Payments are collected by Ekhaya Technologies through Paystack.</p>
        {paymentMessage && <div className="billing-notice" role="status">{paymentMessage}</div>}
        <div className="dashboard-summary">
          <article><span>CURRENT PLAN</span><strong>{subscription?.plan_code?.toUpperCase() || "No plan"}</strong><small>{subscription?.status || "Choose a plan below"}</small></article>
          <article><span>BILLING PROVIDER</span><strong>{subscription?.billing_provider?.toUpperCase() || "Paystack"}</strong><small>Platform subscription payments</small></article>
          <article><span>ACCESS UNTIL</span><strong>{subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString("en-ZA") : "—"}</strong><small>30-day billing period</small></article>
        </div>
        <div className="dashboard-section-title"><div><div className="eyebrow">AVAILABLE PLANS</div><h2>Choose your plan</h2></div></div>
        <div className="billing-plan-grid">
          {(plans || []).map((plan) => <article className="billing-plan-card" key={plan.code}>
            <div className="eyebrow">{plan.name}</div>
            <div className="billing-price">R{Number(plan.monthly_price_zar).toFixed(0)}<small> / 30 days</small></div>
            <p>{plan.max_stores} store{plan.max_stores === 1 ? "" : "s"} · Up to {plan.max_products} products</p>
            <BillingCheckoutButton planCode={plan.code} currentPlan={subscription?.plan_code === plan.code && subscription.status === "active"} />
          </article>)}
        </div>
        <p className="billing-footnote">Checkout is securely hosted by Paystack. Your plan is activated only after the payment is verified by Ekhaya Hub. Merchant storefront sales are not processed through this billing account.</p>
      </section>
    </main>
  );
}
