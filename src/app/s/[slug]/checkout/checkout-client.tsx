"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatStorePrice } from "@/lib/storefront";

type CartItem = { productId: string; slug: string; name: string; price: number; quantity: number; imageUrl?: string };
export default function CheckoutClient({ storeSlug, currency }: { storeSlug: string; currency: string }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const router = useRouter();
  const key = `ekhaya-cart:${storeSlug}`;
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(key) || "[]")); } catch { setItems([]); } setReady(true); }, [key]);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/storefront/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: storeSlug, customer: { email, first_name: firstName, last_name: lastName, phone }, items: items.map(item => ({ productId: item.productId, quantity: item.quantity })) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Checkout failed.");
      if (!result.order?.order_id) throw new Error("Your order was created, but we could not open its confirmation page. Please contact the store.");
      localStorage.removeItem(key);
      router.push(`/s/${storeSlug}/checkout/confirmation?order_id=${encodeURIComponent(result.order.order_id)}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Checkout failed."); setBusy(false); }
  };
  if (!ready) return <p>Loading checkout…</p>;
  if (!items.length) return <div className="public-store-empty">Your cart is empty. <Link href={`/s/${storeSlug}`}>Continue shopping</Link></div>;
  return <div className="public-cart"><form onSubmit={submit} className="public-checkout-form">
    <h2>Contact details</h2>
    <label>Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
    <div className="public-checkout-two"><label>First name<input required autoComplete="given-name" value={firstName} onChange={e=>setFirstName(e.target.value)} /></label><label>Last name<input autoComplete="family-name" value={lastName} onChange={e=>setLastName(e.target.value)} /></label></div>
    <label>Phone number<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} /></label>
    <h2>Order summary</h2>
    {items.map(item=><div className="public-cart-total" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatStorePrice(item.price*item.quantity,currency)}</strong></div>)}
    <p className="public-cart-note">The final total is recalculated securely from current store prices. No payment is collected at this stage.</p>
    {error ? <p role="alert" className="public-checkout-error">{error}</p> : null}
    <button className="public-store-button" type="submit" disabled={busy}>{busy ? "Creating order…" : "Place order"}</button>
  </form></div>;
}
