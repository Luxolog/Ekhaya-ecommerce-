"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewStoreForm({ isPlatformAdmin = false }: { isPlatformAdmin?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slug, setSlug] = useState("");
  const [assignClient, setAssignClient] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const suggestedSlug = useMemo(() => name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), [name]);
  const finalSlug = slugEdited ? slug : suggestedSlug;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: createError } = await supabase.rpc("create_store_for_current_user", {
        store_name: name.trim(),
        store_slug: finalSlug.trim(),
        store_description: description.trim() || undefined,
      });
      if (createError) throw createError;
      const store = Array.isArray(data) ? data[0] : data;
      if (!store?.id) throw new Error("The store was created but its details could not be loaded.");

      if (isPlatformAdmin && assignClient) {
        const response = await fetch("/api/admin/merchants/assign-store", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeId: store.id, merchantName: clientName.trim(), email: clientEmail.trim() }),
        });
        const result = await response.json();
        if (!response.ok) {
          setError(`Store created successfully, but client login setup failed: ${result.error ?? "Please open Merchant Access and retry."} Store workspace: ${store.id}`);
          router.refresh();
          return;
        }
      }
      router.push(`/dashboard/stores/${store.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your store. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="store-form" onSubmit={handleSubmit}>
      <label>Store name<input required maxLength={80} value={name} onChange={(e) => { setName(e.target.value); if (!slugEdited) setSlug(""); }} placeholder="e.g. The Local Edit" /></label>
      <label>Store address<div className="slug-input"><span>hub.ekhayatech.co.za/s/</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={50} value={finalSlug} onChange={(e) => { setSlugEdited(true); setSlug(e.target.value.toLowerCase()); }} placeholder="your-store-name" /></div></label>
      <small className="field-hint">Use lowercase letters, numbers and hyphens. You can connect your own domain on an eligible plan.</small>
      <label>Short description <span className="optional-label">OPTIONAL</span><textarea rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell customers what your business offers." /></label>
      {isPlatformAdmin && <section className="store-form-client-access">
        <label className="client-access-toggle"><input type="checkbox" checked={assignClient} onChange={(e) => setAssignClient(e.target.checked)} /> Set up client login now <span className="optional-label">OPTIONAL</span></label>
        {assignClient && <>
          <p className="field-hint">The client will receive a secure account invitation to set their own password. Their account will be linked to this store only.</p>
          <label>Client / business contact name<input required maxLength={120} value={clientName} onChange={(e) => setClientName(e.target.value)} /></label>
          <label>Client email address<input required type="email" maxLength={254} value={clientEmail} onChange={(e) => setClientEmail(e.target.value.toLowerCase())} /></label>
        </>}
      </section>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" disabled={loading || !name.trim() || finalSlug.length < 3 || (assignClient && isPlatformAdmin && (!clientName.trim() || !clientEmail.trim()))}>{loading ? "Creating store…" : "Create store"} <span>→</span></button>
    </form>
  );
}
