"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatStorePrice } from "@/lib/storefront";

type Item = { productId: string; name: string; price: number; quantity: number };

export default function PreviewCheckoutClient({ storeSlug, currency, previewBasePath }: { storeSlug: string; currency: string; previewBasePath: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [tested, setTested] = useState(false);
  const key = `ekhaya-cart:${storeSlug}`;
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(key) || "[]") as Item[]); }
    catch { setItems([]); }
    setReady(true);
  }, [key]);
  const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  if (!ready) return <div className="public-store-empty">Loading test checkout…</div>;
  if (!items.length) return <div className="public-store-empty">Your shopping bag is empty.<p><Link href={previewBasePath}>Return to store preview →</Link></p></div>;
  return <div className="checkout-layout">
    <section className="checkout-form">
      <div className="checkout-payment-note">
        <strong>Preview payment test</strong>
        <p>This safe test checks the checkout journey only. It does not create an order, contact a payment provider, or charge a customer.</p>
      </div>
      <h2>Payment step</h2>
      <p>Published stores send customers to the merchant’s configured payment method here. In private preview, use the test action below to verify that the payment step is reachable.</p>
      {tested ? <div className="checkout-success" role="status"><span className="public-store-eyebrow">TEST COMPLETE</span><h2>Payment step reached successfully.</h2><p>No payment was taken and no order was created. Publish the store and configure a supported gateway to test a real sandbox transaction.</p></div> : <button type="button" className="public-store-button" onClick={() => setTested(true)}>Run test payment · No charge</button>}
      <p><Link href={`${previewBasePath}/cart`}>← Back to shopping bag</Link></p>
    </section>
    <aside className="checkout-summary">
      <h2>Your order</h2>
      {items.map(item => <div className="checkout-summary-item" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatStorePrice(item.price * item.quantity, currency)}</strong></div>)}
      <div className="checkout-summary-total"><span>Test total</span><strong>{formatStorePrice(total, currency)}</strong></div>
    </aside>
  </div>;
}
