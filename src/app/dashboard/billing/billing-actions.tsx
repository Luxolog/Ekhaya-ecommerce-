"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PlanPurchaseButton({ planCode, disabled = false, label = "Pay with iKhokha" }: { planCode: string; disabled?: boolean; label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function startCheckout() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/platform-billing/ikhokha/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not start checkout.");
      if (typeof result.checkoutUrl !== "string") throw new Error("iKhokha did not return a payment link.");
      window.location.assign(result.checkoutUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start checkout.");
      setLoading(false);
    }
  }
  return (
    <div>
      <button className="button button-primary" type="button" disabled={disabled || loading} onClick={startCheckout}>
        {loading ? "Preparing payment…" : label}
      </button>
      {error ? <p role="alert" className="billing-error">{error}</p> : null}
    </div>
  );
}

export function SubscriptionCancelButton({ cancelAtPeriodEnd }: { cancelAtPeriodEnd: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function updateCancellation() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/platform-billing/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cancelAtPeriodEnd: !cancelAtPeriodEnd }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not update cancellation.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update cancellation.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div>
      <button className="button button-outline" type="button" disabled={loading} onClick={updateCancellation}>
        {loading ? "Updating…" : cancelAtPeriodEnd ? "Keep my plan" : "Cancel at period end"}
      </button>
      {error ? <p role="alert" className="billing-error">{error}</p> : null}
    </div>
  );
}
