import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { IkoPaymentStatusButton, PlanPurchaseButton, SubscriptionCancelButton } from "./billing-actions";

function money(value: number | string) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(Number(value));
}
function limit(value: number | null) {
  return value === null || value < 0 ? "Unlimited" : String(value);
}
function yesNo(value: boolean) {
  return value ? "Included" : "Not included";
}

export default async function BillingPage() {
  const session = await createClient();
  const { data: userData } = await session.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const [{ data: plans }, { data: subscription }, { data: payments }] = await Promise.all([
    admin.from("plans").select("code,name,monthly_price_zar,max_stores,max_products,custom_domain,professional_email,customer_accounts,advanced_analytics,advanced_marketing,theme_access").eq("is_active", true).order("monthly_price_zar", { ascending: true }),
    admin.from("store_subscriptions").select("id,plan_code,status,billing_provider,current_period_start,current_period_end,cancel_at_period_end,created_at").eq("user_id", user.id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("platform_subscription_payments").select("id,provider,status,amount,currency,created_at,provider_payload").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
  ]);

  const availablePlans = plans ?? [];
  const currentPlanCode = subscription?.plan_code ?? "free";
  const currentPlan = availablePlans.find((plan) => plan.code === currentPlanCode) ?? availablePlans.find((plan) => plan.code === "free");
  const latestPending = (payments ?? []).find((payment) => payment.provider === "ikhokha" && payment.status === "pending");
  const pendingPayload = (latestPending?.provider_payload ?? {}) as Record<string, unknown>;
  const rawPendingCheckoutUrl = typeof pendingPayload.paylinkUrl === "string" ? pendingPayload.paylinkUrl : null;
  let pendingCheckoutUrl: string | null = null;
  if (rawPendingCheckoutUrl) {
    try {
      const parsed = new URL(rawPendingCheckoutUrl);
      if (parsed.protocol === "https:" && ["ikhokha.com","ikhokha.co.za","ikhokha.red"].some(suffix => parsed.hostname === suffix || parsed.hostname.endsWith("." + suffix))) pendingCheckoutUrl = parsed.toString();
    } catch { /* Ignore invalid provider URLs. */ }
  }
  const ikhokhaAvailable = Boolean(process.env.IKHOKHA_APP_ID && process.env.IKHOKHA_APP_SECRET && process.env.IKHOKHA_ENVIRONMENT === "live" && process.env.IKHOKHA_ALLOW_LIVE_PAYMENTS === "true");
  const history = (payments ?? []).filter((payment) => payment.status !== "pending");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="billing-header-actions"><Link className="text-link" href="/dashboard">Back to dashboard</Link><form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form></div>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">BILLING & SUBSCRIPTIONS</div>
        <h1>Choose the right plan.</h1>
        <p className="dashboard-lead">Start free and stay free. Upgrade when your business needs more room to grow.</p>

        <div className="dashboard-summary">
          <article><span>CURRENT PLAN</span><strong>{currentPlan?.name ?? "Free"}</strong><small>{subscription?.status === "trialing" ? "Trial access" : subscription?.status === "active" ? "Active" : "Free forever · no monthly fee"}</small></article>
          <article><span>PAYMENT METHOD</span><strong>{subscription?.billing_provider === "ikhokha" ? "iKhokha" : subscription?.billing_provider === "paystack" ? "Paystack" : subscription?.billing_provider === "payfast" ? "PayFast" : "None"}</strong><small>{subscription?.current_period_end ? "Access until " + new Date(subscription.current_period_end).toLocaleDateString("en-ZA") : "No expiry on the Free plan"}</small></article>
          <article><span>RENEWAL</span><strong>{subscription?.cancel_at_period_end ? "Ending at period end" : subscription?.billing_provider === "ikhokha" ? "Manual renewal" : currentPlanCode === "free" ? "No renewal needed" : "Provider-managed"}</strong><small>{subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString("en-ZA") : "Free forever"}</small></article>
        </div>

        {subscription && subscription.plan_code !== "free" && subscription.current_period_end && subscription.billing_provider !== "ikhokha" ? (
          <div className="billing-cancel-row">
            <p>{subscription.cancel_at_period_end ? "Your paid access is scheduled to end at the period date. You can keep the plan before then." : "You can cancel at the end of the current paid period. Your access remains active until then."}</p>
            <SubscriptionCancelButton cancelAtPeriodEnd={Boolean(subscription.cancel_at_period_end)} />
          </div>
        ) : null}

        {pendingCheckoutUrl ? (
          <div className="billing-pending">
            <strong>Payment pending</strong>
            <p>Finish the iKhokha checkout already started before creating another payment.</p>
            <a className="button button-primary" href={pendingCheckoutUrl}>Continue iKhokha payment →</a>
            <IkoPaymentStatusButton />
          </div>
        ) : null}

        <div className="pricing-heading">
          <div className="eyebrow">EKHAYA HUB PLANS</div>
          <h2>Simple, transparent pricing.</h2>
          <p>Paid access is activated only after a verified provider confirmation.</p>
        </div>
        <div className="pricing-grid">
          {availablePlans.map((plan) => (
            <article className="price-card" key={plan.code}>
              <div className="plan-name">{plan.name}</div>
              <p className="plan-description">{plan.code === "free" ? "Free forever" : "One-off payment · 30 days access"}</p>
              <div className="price">{money(plan.monthly_price_zar)}<span>{Number(plan.monthly_price_zar) > 0 ? "per 30 days" : "forever"}</span></div>
              <div className="plan-divider" />
              <div className="includes-label">PLAN ENTITLEMENTS</div>
              <ul>
                <li><span>✓</span>{limit(plan.max_stores)} store(s)</li>
                <li><span>✓</span>{limit(plan.max_products)} products</li>
                <li><span>✓</span>Custom domain: {yesNo(plan.custom_domain)}</li>
                <li><span>✓</span>Professional email: {yesNo(plan.professional_email)}</li>
                <li><span>✓</span>Customer accounts: {yesNo(plan.customer_accounts)}</li>
                <li><span>✓</span>Advanced analytics: {yesNo(plan.advanced_analytics)}</li>
                <li><span>✓</span>Advanced marketing: {yesNo(plan.advanced_marketing)}</li>
              </ul>
              {plan.code === currentPlanCode && subscription?.status !== "trialing" ? (
                <span className="button button-outline" aria-disabled="true">Your current plan</span>
              ) : plan.code === "free" ? (
                <p className="plan-description">Free is restored automatically when paid access expires.</p>
              ) : (
                <PlanPurchaseButton
                  planCode={plan.code}
                  disabled={!ikhokhaAvailable}
                  label={plan.code === currentPlanCode && subscription?.status === "trialing" ? "Activate this plan" : "Pay with iKhokha"}
                />
              )}
            </article>
          ))}
        </div>

        <div className="billing-provider-note">
          <strong>Payment provider status</strong>
          <p>{ikhokhaAvailable ? "iKhokha one-off 30-day checkout is enabled. It does not auto-renew." : "iKhokha live checkout remains disabled until the owner explicitly enables the approved merchant account."} Automatic monthly renewals via Paystack remain disabled while merchant approval is pending.</p>
        </div>

        <section className="billing-history">
          <div className="eyebrow">ACCOUNT ACTIVITY</div>
          <h2>Payment history</h2>
          {history.length ? (
            <div className="store-list">
              {history.map((payment) => (
                <div className="store-row" key={payment.id}>
                  <div><strong>{payment.provider.toUpperCase()} · {money(payment.amount)}</strong><small>{new Date(payment.created_at).toLocaleString("en-ZA")}</small></div>
                  <span className={"status-pill status-" + payment.status}>{payment.status}</span>
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><h3>No payments yet.</h3><p>Your subscription payment records will appear here.</p></div>}
        </section>
      </section>
    </main>
  );
}
