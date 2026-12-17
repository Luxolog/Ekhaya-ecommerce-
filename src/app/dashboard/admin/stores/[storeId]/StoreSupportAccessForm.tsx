"use client";

import Link from "next/link";
import { useActionState } from "react";
import { openAuditedStoreSupport, type StoreSupportResult } from "./actions";

const initialState: StoreSupportResult = {};

export default function StoreSupportAccessForm({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState(openAuditedStoreSupport, initialState);
  const store = state.store;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link href="/dashboard/admin">← Platform overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">AUDITED STORE SUPPORT · READ ONLY</div>
        {!store ? (
          <>
            <h1>Support access request</h1>
            <p className="dashboard-lead">Enter a specific reason to access this store’s limited operational overview. The database authorizes the request and records one audit event per submission.</p>
            {state.error && <p role="alert" className="field-hint">{state.error}</p>}
            <form action={action} className="store-settings-grid">
              <input type="hidden" name="storeId" value={storeId} />
              <label htmlFor="reason">Support reason</label>
              <textarea id="reason" name="reason" minLength={10} maxLength={500} required rows={4} placeholder="For example: merchant reported their store dashboard is not loading; checking store status to diagnose." />
              <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Checking access…" : "Log reason and open store overview →"}</button>
            </form>
          </>
        ) : (
          <>
            <h1>{store.name}</h1>
            <p className="dashboard-lead">Limited operational details only. This view excludes orders, customer records, payment credentials, SMTP secrets and merchant private settings.</p>
            <div className="dashboard-summary">
              <article><span>STORE ID</span><strong>{store.id}</strong></article>
              <article><span>OWNER ID</span><strong>{store.owner_user_id}</strong></article>
              <article><span>STATUS</span><strong>{store.status}</strong></article>
            </div>
            <p>Store path: <code>/s/{store.slug}</code></p>
            <p>Created: {new Date(store.created_at).toLocaleString("en-ZA")}</p>
            <p className="field-hint">This support overview is read-only. Privileged access is logged in the platform support audit table. Refreshing this page does not repeat the audited RPC.</p>
            <button className="button button-secondary" onClick={() => window.location.reload()} type="button">Close support view</button>
          </>
        )}
      </section>
    </main>
  );
}
