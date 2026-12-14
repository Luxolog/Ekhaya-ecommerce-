"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewStoreForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [siteType, setSiteType] = useState<"website" | "service" | "store">("website");
  const [industry, setIndustry] = useState("general");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const suggestedSlug = useMemo(() => name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), [name]);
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
      if (!store?.id) throw new Error("The website was created but its details could not be loaded.");
      const { error: typeError } = await supabase.from("stores").update({ site_type: siteType, industry } as never).eq("id", store.id);
      if (typeError) throw new Error("Your workspace was created, but its business format could not be saved. Please contact support before publishing.");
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
      <fieldset className="business-type-picker">
        <legend>What would you like to create?</legend>
        <label><input type="radio" name="siteType" value="website" checked={siteType === "website"} onChange={() => setSiteType("website")} /><span><strong>Business website</strong><small>A professional website for your company, portfolio or organisation.</small></span></label>
        <label><input type="radio" name="siteType" value="service" checked={siteType === "service"} onChange={() => setSiteType("service")} /><span><strong>Service business website</strong><small>Showcase services and receive customer enquiries. Bookings can be added where supported.</small></span></label>
        <label><input type="radio" name="siteType" value="store" checked={siteType === "store"} onChange={() => setSiteType("store")} /><span><strong>Online store</strong><small>Sell products with a catalogue, cart, checkout and order management.</small></span></label>
      </fieldset>
      <label>Industry<select value={industry} onChange={e => setIndustry(e.target.value)}><option value="general">Other / General business</option><option value="professional_services">Professional services & consulting</option><option value="construction_trades">Construction & trades</option><option value="beauty_wellness">Beauty & wellness</option><option value="education_training">Education & training</option><option value="driving_school">Driving school</option><option value="insurance_finance">Insurance & financial services</option><option value="health_wellness">Health & wellness</option><option value="hospitality_tourism">Hospitality & tourism</option><option value="retail">Retail & products</option><option value="nonprofit">Non-profit & community organisation</option></select></label>
      <label>Business name<input required maxLength={80} value={name} onChange={(e) => { setName(e.target.value); if (!slugEdited) setSlug(""); }} placeholder="e.g. Coki Driving School" /></label>
      <label>Store address<div className="slug-input"><span>hub.ekhayatech.co.za/s/</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={50} value={finalSlug} onChange={(e) => { setSlugEdited(true); setSlug(e.target.value.toLowerCase()); }} placeholder="your-store-name" /></div></label>
      <small className="field-hint">Use lowercase letters, numbers and hyphens. You can connect your own domain on an eligible plan.</small>
      <label>Short description <span className="optional-label">OPTIONAL</span><textarea rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell customers what your business offers." /></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" disabled={loading || !name.trim() || finalSlug.length < 3}>{loading ? "Creating your website…" : siteType === "store" ? "Create online store" : "Create website"} <span>→</span></button>
    </form>
  );
}
