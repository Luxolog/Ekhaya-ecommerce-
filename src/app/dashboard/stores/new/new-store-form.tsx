"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const INDUSTRIES = [
  { id: "retail", label: "Retail shops & general traders", detail: "Products, stock, sales and online catalogues.", theme: "retail" },
  { id: "food_hospitality", label: "Restaurants, takeaways & food businesses", detail: "Menus, food products, orders and collection.", theme: "retail" },
  { id: "cleaning_services", label: "Cleaning companies & service providers", detail: "Services, enquiries, packages and customer details.", theme: "minimal" },
  { id: "beauty_wellness", label: "Salons, barbershops & beauty businesses", detail: "Treatments, products and appointment-led services.", theme: "beauty" },
  { id: "booking_consulting", label: "Booking-based businesses & consultants", detail: "Services, consultations and booking enquiries.", theme: "minimal" },
  { id: "other", label: "Other product or service business", detail: "Start with a flexible setup and customise it to fit.", theme: "minimal" },
] as const;

export default function NewStoreForm() {
  const router = useRouter();
  const [industry, setIndustry] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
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
      const selectedIndustry = INDUSTRIES.find((item) => item.id === industry);
      if (!selectedIndustry) throw new Error("Choose your business industry to continue.");
      const supabase = createClient();
      const { data, error: createError } = await supabase.rpc("create_store_for_current_user", {
        store_name: name.trim(),
        store_slug: finalSlug.trim(),
        store_description: description.trim() || undefined,
      });
      if (createError) throw createError;
      const store = Array.isArray(data) ? data[0] : data;
      if (!store?.id) throw new Error("The store was created but its details could not be loaded.");

      const { error: setupError } = await (supabase as any).from("stores").update({
        industry: selectedIndustry.id,
        site_type: selectedIndustry.id,
        storefront_theme_id: selectedIndustry.theme,
      }).eq("id", store.id);
      if (setupError) {
        setError("Your store was created, but we couldn't save its industry setup. Please contact support before creating another store.");
        return;
      }
      router.push(`/dashboard/stores/${store.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your business space. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="store-form" onSubmit={handleSubmit}>
      <fieldset className="industry-picker">
        <legend>First, what kind of business do you run?</legend>
        <p className="field-hint">We'll use this to tailor your starting workspace. You can customise your brand and colours later.</p>
        <div className="industry-options">
          {INDUSTRIES.map((item) => (
            <label className={industry === item.id ? "industry-option industry-option-selected" : "industry-option"} key={item.id}>
              <input type="radio" name="industry" value={item.id} checked={industry === item.id} onChange={() => setIndustry(item.id)} required />
              <span><strong>{item.label}</strong><small>{item.detail}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>Business / store name<input required maxLength={80} value={name} onChange={(e) => { setName(e.target.value); if (!slugEdited) setSlug(""); }} placeholder="e.g. Premium Touch Cleaners" /></label>
      <label>Your Hub address<div className="slug-input"><span>hub.ekhayatech.co.za/s/</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={50} value={finalSlug} onChange={(e) => { setSlugEdited(true); setSlug(e.target.value.toLowerCase()); }} placeholder="your-business-name" /></div></label>
      <small className="field-hint">Use lowercase letters, numbers and hyphens. You can connect your own domain on an eligible plan.</small>
      <label>Short business description <span className="optional-label">OPTIONAL</span><textarea rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell customers what your business offers." /></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" disabled={loading || !industry || !name.trim() || finalSlug.length < 3}>{loading ? "Setting up your business…" : "Continue to business setup"} <span>→</span></button>
    </form>
  );
}
