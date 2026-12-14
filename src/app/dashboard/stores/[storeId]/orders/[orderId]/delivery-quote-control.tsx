"use client";
import { useState } from "react";
import { formatStorePrice } from "@/lib/storefront";

export default function DeliveryQuoteControl({ storeId, orderId, currency, initialFee, subtotal, availableMethods }: { storeId: string; orderId: string; currency: string; initialFee: number; subtotal: number; availableMethods: string[] }) {
  const [fee, setFee] = useState(String(initialFee));
  const [method, setMethod] = useState<"payfast" | "eft">((availableMethods.includes("payfast") ? "payfast" : "eft"));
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
      if (!response.ok) throw new Error(data.error || "Could not confirm the delivery fee.");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not confirm the delivery fee.");
    } finally { setBusy(false); }
  }

  return <section className="merchant-order-card">
    <h2>Confirm delivery fee</h2>
    <p>This order is waiting for a delivery quote. Confirm the charge and choose the payment method the customer will use. The order stays unpaid until payment is verified.</p>
    <div className="product-form-grid">
      <label>Delivery fee ({currency})<input type="number" min="0" max="100000" step="0.01" value={fee} onChange={e => setFee(e.target.value)} /></label>
      {availableMethods.length > 0 ? <label>Payment method<select value={method} onChange={e => setMethod(e.target.value as "payfast" | "eft")}>{availableMethods.includes("payfast") && <option value="payfast">PayFast</option>}{availableMethods.includes("eft") && <option value="eft">EFT</option>}</select></label> : <p className="form-error">Enable verified PayFast or complete the store EFT bank details before confirming this quote.</p>}
    </div>
    <p className="pricing-footnote">Items: {formatStorePrice(subtotal, currency)} · New total: {formatStorePrice(subtotal + Math.max(0, Number(fee) || 0), currency)}</p>
    <button type="button" className="button button-primary" disabled={busy || availableMethods.length===0 || fee.trim() === "" || !Number.isFinite(Number(fee)) || Number(fee) < 0} onClick={confirm}>{busy ? "Confirming…" : "Confirm fee and notify customer"}</button>
    {error && <p role="alert">{error}</p>}
    {result && <div className="checkout-payment-note"><strong>Delivery fee confirmed for order #{result.orderNumber}.</strong><p>{result.emailSent ? "The customer has been emailed the payment link." : "The fee is saved, but email could not be sent. Share this payment link with the customer:"}</p><a href={result.paymentUrl}>{result.paymentUrl}</a></div>}
  </section>;
}
