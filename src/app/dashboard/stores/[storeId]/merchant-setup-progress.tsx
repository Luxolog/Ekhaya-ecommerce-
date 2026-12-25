"use client";

import { useState, useTransition } from "react";
import { saveStoreSetupStep } from "./setup-progress-actions";

const steps = [
  { id: "profile", label: "Business profile", detail: "Name, contact details and business description" },
  { id: "branding", label: "Brand identity", detail: "Logo, colours and storefront identity" },
  { id: "design", label: "Store design", detail: "Choose a theme and customise your layout" },
  { id: "products", label: "Product catalogue", detail: "Add product titles, images, prices and stock" },
  { id: "checkout", label: "Checkout and payments", detail: "Set customer checkout and payment options" },
  { id: "shipping", label: "Delivery and returns", detail: "Configure fulfilment, delivery charges and policies" },
  { id: "seo", label: "Search discoverability", detail: "Review page titles, descriptions and product data" },
  { id: "domain", label: "Domain and publishing", detail: "Connect a domain, preview and publish when ready" },
] as const;

export default function MerchantSetupProgress({ storeId, initialSteps }: { storeId: string; initialSteps: Record<string, boolean> }) {
  const [completed, setCompleted] = useState(initialSteps);
  const [status, setStatus] = useState("Your progress is saved to your account.");
  const [pending, startTransition] = useTransition();
  const [savingStep, setSavingStep] = useState<string | null>(null);
  const done = steps.filter((step) => completed[step.id]).length;

  function toggle(stepId: (typeof steps)[number]["id"], checked: boolean) {
    const previous = completed[stepId] ?? false;
    setCompleted((current) => ({ ...current, [stepId]: checked }));
    setStatus("Saving your progress…");
    setSavingStep(stepId);
    startTransition(async () => {
      const result = await saveStoreSetupStep(storeId, stepId, checked);
      if (result.ok) setStatus("Saved. You can return to this setup after signing out.");
      else {
        setCompleted((current) => ({ ...current, [stepId]: previous }));
        setStatus(result.message);
      }
      setSavingStep(null);
    });
  }

  return (
    <section className="store-settings-grid" aria-labelledby="merchant-setup-title">
      <article>
        <div className="eyebrow">MERCHANT SETUP · AUTOSAVED CHECKLIST</div>
        <h2 id="merchant-setup-title">Build your store, step by step</h2>
        <p>Complete these essentials at your own pace. Your checklist is saved to your signed-in account and can be resumed later. This checklist does not itself publish your store or verify integrations.</p>
        <div className="dashboard-summary">
          <article><span>SETUP PROGRESS</span><strong>{done} / {steps.length}</strong><small>{Math.round((done / steps.length) * 100)}% checklist complete</small></article>
        </div>
        <div className="setup-progress-list">
          {steps.map((step) => (
            <label className="setup-progress-item" key={step.id}>
              <input type="checkbox" checked={Boolean(completed[step.id])} onChange={(event) => toggle(step.id, event.target.checked)} disabled={pending || savingStep === step.id} />
              <span className="setup-step-copy"><strong>{step.label}</strong><small>{step.detail}</small></span>
            </label>
          ))}
        </div>
        <p className="field-hint" role="status" aria-live="polite">{status}</p>
      </article>
    </section>
  );
}
