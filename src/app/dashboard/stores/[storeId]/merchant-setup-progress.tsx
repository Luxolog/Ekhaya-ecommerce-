type SetupStep = { id: string; label: string; detail: string; complete: boolean; evidence: string };

export default function MerchantSetupProgress({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((step) => step.complete).length;
  const percent = Math.round((done / steps.length) * 100);

  return (
    <section className="merchant-setup-panel" aria-labelledby="merchant-setup-title">
      <article className="merchant-setup-card">
        <div className="merchant-setup-intro">
          <div className="eyebrow">STORE READINESS · SYSTEM CHECKS</div>
          <h2 id="merchant-setup-title">Your store setup status</h2>
          <p>We automatically check your store configuration and catalogue. These statuses update when you save changes in the relevant settings. They cannot be manually ticked off.</p>
        </div>
        <div className="setup-progress-overview">
          <div><span>CONFIGURATION CHECKS</span><strong>{done} <small>of {steps.length} ready</small></strong><p>{percent}% of checks currently satisfied</p></div>
          <div className="setup-progress-track" role="progressbar" aria-label="Store setup readiness" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div>
        </div>
        <div className="setup-progress-list">
          {steps.map((step) => (
            <article className={`setup-progress-item ${step.complete ? "setup-step-complete" : "setup-step-pending"}`} key={step.id}>
              <span className={`setup-step-status ${step.complete ? "is-ready" : "is-pending"}`} aria-label={step.complete ? "Configured" : "Not configured"}>{step.complete ? "✓" : "○"}</span>
              <span className="setup-step-copy"><strong>{step.label}</strong><small>{step.detail}</small><span className="setup-step-evidence">{step.evidence}</span></span>
              <span className={`setup-step-badge ${step.complete ? "is-ready" : "is-pending"}`}>{step.complete ? "Ready" : "Action needed"}</span>
            </article>
          ))}
        </div>
        <p className="field-hint" role="note">Readiness reflects saved configuration only. It does not certify live payment processing, Google approval, or storefront quality.</p>
      </article>
    </section>
  );
}
