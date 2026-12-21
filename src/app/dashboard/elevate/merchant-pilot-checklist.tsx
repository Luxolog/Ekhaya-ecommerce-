import Link from "next/link";

type MerchantPilotChecklistProps = {
  storeCount: number;
  profileCount: number;
  auditCount: number;
  proposalCount: number;
};

export default function MerchantPilotChecklist({
  storeCount,
  profileCount,
  auditCount,
  proposalCount,
}: MerchantPilotChecklistProps) {
  const steps = [
    {
      label: "Merchant account & business store",
      detail: storeCount ? `${storeCount} store(s) connected to this account` : "Create or connect the merchant's first store",
      ready: storeCount > 0,
      href: "/dashboard/stores/new",
      action: storeCount ? "View dashboard" : "Create store",
    },
    {
      label: "Discover business profile",
      detail: profileCount ? "Business profile saved" : "Add website and business marketing details",
      ready: profileCount > 0,
      href: "/dashboard/elevate#discover-tools",
      action: "Complete profile",
    },
    {
      label: "First website readiness report",
      detail: auditCount ? `${auditCount} saved website report(s)` : "Run and save the first website scan",
      ready: auditCount > 0,
      href: "/dashboard/elevate#discover-tools",
      action: "Run website scan",
    },
    {
      label: "First client proposal",
      detail: proposalCount ? `${proposalCount} proposal(s) created` : "Create a quote or proposal in Convert",
      ready: proposalCount > 0,
      href: "/dashboard/elevate/convert",
      action: "Open Convert",
    },
  ];

  const completed = steps.filter((step) => step.ready).length;

  return (
    <section className="dashboard-card" aria-labelledby="merchant-pilot-heading">
      <div className="dashboard-section-heading">
        <div>
          <p className="eyebrow">FIRST MERCHANT PILOT</p>
          <h2 id="merchant-pilot-heading">Merchant launch checklist</h2>
          <p>Use this checklist to verify the first merchant can reach the core Elevate value. It tracks saved platform setup, not marketing performance.</p>
        </div>
        <span className="status-pill">{completed} / {steps.length} complete</span>
      </div>
      <ol className="elevate-pilot-checklist">
        {steps.map((step, index) => (
          <li key={step.label} className={step.ready ? "pilot-step pilot-step-ready" : "pilot-step"}>
            <span className="pilot-step-number" aria-hidden="true">{step.ready ? "✓" : index + 1}</span>
            <div className="pilot-step-copy">
              <strong>{step.label}</strong>
              <small>{step.detail}</small>
            </div>
            <Link className="text-link" href={step.href}>{step.action} →</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
