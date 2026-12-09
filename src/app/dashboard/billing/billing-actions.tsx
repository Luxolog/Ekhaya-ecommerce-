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


export function IkoPaymentStatusButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function checkStatus() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/platform-billing/ikhokha/status", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Unable to check payment status.");
      if (payload.status === "paid") {
        setMessage("Payment confirmed. Your plan is now active.");
        router.refresh();
      } else if (payload.status === "failed") {
        setMessage("The payment was not completed. You can start a new payment.");
        router.refresh();
      } else {
        setMessage("Payment is still processing. Check again shortly.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to check payment status.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="payment-status-check">
      <button type="button" className="button button-primary" onClick={checkStatus} disabled={loading}>
        {loading ? "Checking payment…" : "I have paid — check status"}
      </button>
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
