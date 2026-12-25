import Link from "next/link";

type SetupStep = { id: string; label: string; detail: string; complete: boolean; evidence: string };
type SetupAction = { href: string; label: string };

export default function MerchantSetupProgress({ steps, storeId }: { steps: SetupStep[]; storeId: string }) {
  const done = steps.filter((step) => step.complete).length;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const base = `/dashboard/stores/${storeId}`;
  const actions: Record<string, SetupAction> = {
    profile: { href: base, label: "Review store profile" },
    brand: { href: `${base}/design`, label: "Set brand identity" },
    design: { href: `${base}/design`, label: "Choose store design" },
    catalogue: { href: `${base}/products`, label: "Manage products" },
    checkout: { href: `${base}/settings/payments`, label: "Configure payments" },
    delivery: { href: `${base}/settings/shipping`, label: "Configure delivery" },
    seo: { href: `${base}/discoverability`, label: "Improve SEO" },
    domain: { href: `${base}/settings/domain`, label: "Connect domain" },
  };

  return (
    <section className="merchant-setup-panel" aria-labelledby="merchant-setup-title">
      <article className="merchant-setup-card">
        <div className="merchant-setup-intro">
          <div className="eyebrow">STORE SETUP · LIVE READINESS</div>
          <h2 id="merchant-setup-title">Set up and launch your store</h2>
          <p>Complete your setup using the actions below. Ekhaya checks saved settings automatically and updates your progress—these statuses cannot be manually ticked off.</p>
        </div>
        <div className="setup-progress-overview">
          <div><span>SETUP PROGRESS</span><strong>{done} <small>of {steps.length} ready</small></strong><p>{percent}% of configuration checks currently satisfied</p></div>
          <div className="setup-progress-track" role="progressbar" aria-label="Store setup readiness" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div>
        </div>
        <div className="setup-progress-list">
          {steps.map((step) => {
            const action = actions[step.id];
            return (
              <article className={`setup-progress-item ${step.complete ? "setup-step-complete" : "setup-step-pending"}`} key={step.id}>
                <span className={`setup-step-status ${step.complete ? "is-ready" : "is-pending"}`} aria-label={step.complete ? "Configured" : "Not configured"}>{step.complete ? "✓" : "○"}</span>
                <span className="setup-step-copy"><strong>{step.label}</strong><small>{step.detail}</small><span className="setup-step-evidence">{step.evidence}</span></span>
                <span className={`setup-step-badge ${step.complete ? "is-ready" : "is-pending"}`}>{step.complete ? "Ready" : "Action needed"}</span>
                {action && <Link className="setup-step-action" href={action.href}>{step.complete ? "Review settings" : action.label} →</Link>}
              </article>
            );
          })}
        </div>
        <p className="field-hint" role="note">Configuration checks are not a payment certification, Google approval, search indexing guarantee, or storefront quality review. Those require separate real-world validation.</p>
      </article>
    </section>
  );
}
