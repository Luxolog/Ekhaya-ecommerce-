"use client";
import { useState } from "react";
import { formatStorePrice } from "@/lib/storefront";

export default function DeliveryQuoteControl({ storeId, orderId, currency, initialFee, subtotal, availableMethods, retryMode = false, initialMethod }: { storeId: string; orderId: string; currency: string; initialFee: number; subtotal: number; availableMethods: string[]; retryMode?: boolean; initialMethod?: "payfast" | "eft" }) {
  const [fee, setFee] = useState(String(initialFee));
  const [method, setMethod] = useState<"payfast" | "eft">(initialMethod || (availableMethods.includes("payfast") ? "payfast" : "eft"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ paymentUrl: string; emailSent: boolean; orderNumber: number } | null>(null);

  async function confirm() {
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch(`/api/stores/${storeId}/orders/${orderId}/delivery-quote`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fee: Number(fee), paymentMethod: method }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not prepare the customer's payment instructions.");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare the customer's payment instructions.");
    } finally { setBusy(false); }
  }

  return <section className="merchant-order-card">
    <h2>{retryMode ? "Retry payment instructions" : "Confirm delivery fee"}</h2>
    <p>{retryMode ? "The delivery fee is already confirmed. Retry safely to prepare the same payment instructions; the confirmed fee and payment method cannot be changed." : "This order is waiting for a delivery quote. Confirm the charge and choose the payment method the customer will use. The order stays unpaid until payment is verified."}</p>
    <div className="product-form-grid">
      <label>Delivery fee ({currency})<input type="number" min="0" max="100000" step="0.01" value={fee} disabled={retryMode} onChange={e => setFee(e.target.value)} /></label>
      {availableMethods.length > 0 ? <label>Payment method<select value={method} disabled={retryMode} onChange={e => setMethod(e.target.value as "payfast" | "eft")}>{availableMethods.includes("payfast") && <option value="payfast">PayFast</option>}{availableMethods.includes("eft") && <option value="eft">EFT</option>}</select></label> : <p className="form-error">The selected payment method is not currently available. Check the store's payment settings before retrying.</p>}
    </div>
    <p className="pricing-footnote">Items: {formatStorePrice(subtotal, currency)} · {retryMode ? "Confirmed total" : "New total"}: {formatStorePrice(subtotal + Math.max(0, Number(fee) || 0), currency)}</p>
    <button type="button" className="button button-primary" disabled={busy || !availableMethods.includes(method) || fee.trim() === "" || !Number.isFinite(Number(fee)) || Number(fee) < 0} onClick={confirm}>{busy ? "Preparing…" : retryMode ? "Retry payment instructions" : "Confirm fee and notify customer"}</button>
    {error && <p role="alert">{error}</p>}
    {result && <div className="checkout-payment-note"><strong>Payment instructions ready for order #{result.orderNumber}.</strong><p>{result.emailSent ? "The customer notification is recorded as sent." : "Email could not be sent. You can share this payment link with the customer:"}</p><a href={result.paymentUrl}>{result.paymentUrl}</a></div>}
  </section>;
}
