"use client";
import { useState } from "react";
export default function PaymentAction({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function pay() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/payments/payfast/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
      const data = await response.json();
      if (!response.ok || !data.action || !data.fields) throw new Error(data.error || "Payment could not be started.");
      const form = document.createElement("form"); form.method = "POST"; form.action = data.action;
      for (const [name, value] of Object.entries(data.fields as Record<string, string>)) {
        const input = document.createElement("input"); input.type = "hidden"; input.name = name; input.value = value; form.appendChild(input);
      }
      document.body.appendChild(form); form.submit();
    } catch (e) { setError(e instanceof Error ? e.message : "Payment could not be started."); setBusy(false); }
  }
  return <div className="product-form-section"><p>Continue to PayFast to complete your payment securely.</p><button type="button" className="public-store-button" disabled={busy} onClick={pay}>{busy ? "Connecting to PayFast…" : "Pay securely with PayFast →"}</button>{error && <p role="alert">{error}</p>}</div>;
}
