"use client";

import { useState } from "react";

export default function BillingCheckoutButton({ planCode, currentPlan }: { planCode: string; currentPlan: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/billing/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.authorizationUrl) throw new Error(payload.error || "Unable to start checkout.");
      window.location.assign(payload.authorizationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start checkout.");
      setLoading(false);
    }
  }

  return <div>
    <button className="button button-primary" type="button" onClick={checkout} disabled={loading || currentPlan}>
      {loading ? "Connecting to Paystack…" : currentPlan ? "Current plan" : "Choose this plan →"}
    </button>
    {error && <p className="billing-error" role="alert">{error}</p>}
  </div>;
}
