"use client";

import { useState } from "react";

type StoreOption = { id: string; name: string; slug: string; status: string };

export default function MerchantAccessForm({ stores }: { stores: StoreOption[] }) {
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [merchantName, setMerchantName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/merchants/assign-store", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId, merchantName, email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Merchant access could not be created.");
      setMessage(`Access assigned to ${result.merchantEmail} for ${result.storeName}. ${result.message}`);
      setMerchantName(""); setEmail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unexpected error.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="merchant-access-form">
    <label>Existing store<select required value={storeId} onChange={(e) => setStoreId(e.target.value)}>{stores.map((store) => <option key={store.id} value={store.id}>{store.name} · {store.slug} ({store.status})</option>)}</select></label>
    <label>Merchant / business contact name<input required maxLength={120} value={merchantName} onChange={(e) => setMerchantName(e.target.value)} /></label>
    <label>Merchant email<input required type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <p>The merchant receives a secure account setup invitation and is assigned owner access to this store only.</p>
    <button type="submit" disabled={busy || !storeId}>{busy ? "Creating access…" : "Create merchant access"}</button>
    {message && <div role="status">{message}</div>}
    {error && <div role="alert">{error}</div>}
  </form>;
}
