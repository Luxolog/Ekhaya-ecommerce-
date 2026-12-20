"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewStoreForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [businessType, setBusinessType] = useState("business_website");
  const [industry, setIndustry] = useState("Other");
  const [starterPages, setStarterPages] = useState<string[]>(["Home", "About", "Services / offerings", "Contact"]);
  const [starterFeatures, setStarterFeatures] = useState<string[]>(["Flexible content sections", "Business enquiry form", "Contact and social links"]);
  const blueprints: Record<string, { pages: string[]; features: string[] }> = {
    "Driving school / driver training": { pages: ["Home", "Driving courses", "How to enrol", "About the academy", "Contact"], features: ["Course and licence-code information", "Enrolment enquiry form", "Payment instructions and learner support"] },
    "Retail / product sales": { pages: ["Home", "Shop", "Product categories", "Delivery and returns", "Contact"], features: ["Product catalogue", "Cart and order flow", "Delivery / collection information"] },
    "Beauty / hair / wellness": { pages: ["Home", "Treatments and services", "About", "Gallery", "Contact"], features: ["Service menu and price list", "Appointment enquiry", "Gallery and customer information"] },
    "Cleaning / facilities services": { pages: ["Home", "Cleaning services", "Commercial contracts", "About", "Request a quote", "Contact"], features: ["Service-area information", "Quote request form", "Residential and commercial service details"] },
    "Education / training": { pages: ["Home", "Courses", "Learning approach", "Enrolment", "Contact"], features: ["Course catalogue", "Enrolment enquiries", "Programme and requirements information"] },
    "Professional services / consulting": { pages: ["Home", "Services", "About / expertise", "Case studies", "Contact"], features: ["Service overview", "Consultation enquiry", "Credentials and testimonials"] },
    "Construction / trades": { pages: ["Home", "Services", "Projects", "Request a quote", "Contact"], features: ["Project gallery", "Quote request", "Service and coverage details"] },
    "Food / hospitality": { pages: ["Home", "Menu / offerings", "About", "Location / hours", "Contact"], features: ["Menu or offering list", "Location and operating hours", "Enquiry / order information"] },
    "Health / fitness": { pages: ["Home", "Services / programmes", "About", "Membership / pricing", "Contact"], features: ["Programmes and service descriptions", "Membership / enquiry form", "Opening hours and location"] },
    "Transport / logistics": { pages: ["Home", "Services", "Coverage and routes", "Request a quote", "Contact"], features: ["Service and coverage details", "Quote / booking enquiry", "Business and fleet information"] },
    "Non-profit / community organisation": { pages: ["Home", "Our mission", "Programmes", "Get involved / partner", "Contact"], features: ["Mission and impact", "Volunteer / partnership enquiry", "Donation or support information"] },
    Other: { pages: ["Home", "About", "Services / offerings", "Contact"], features: ["Flexible content sections", "Business enquiry form", "Contact and social links"] },
  };
  function updateIndustry(value: string) { setIndustry(value); const blueprint = blueprints[value] ?? blueprints.Other; setStarterPages(blueprint.pages); setStarterFeatures(blueprint.features); }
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
      if (!store?.id) throw new Error("The store was created but its details could not be loaded.");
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
      <label>Website type<select value={businessType} onChange={e=>setBusinessType(e.target.value)}><option value="business_website">Business website (no online store)</option><option value="standard_store">Standard online store</option><option value="custom_store">Custom-built online store</option><option value="industry_website">Industry-specific website</option></select></label>\n      <label>Industry<select value={industry} onChange={e=>updateIndustry(e.target.value)}>{Object.keys(blueprints).map(item=><option key={item} value={item}>{item}</option>)}</select></label>\n      <section className="industry-blueprint"><h2>Starter structure for {industry}</h2><p>Suggested pages and features for your business. These are setup recommendations; creating this workspace does not automatically publish pages or switch on integrations.</p><div className="blueprint-columns"><div><h3>Pages to prepare</h3><ul>{starterPages.map(page=><li key={page}>{page}</li>)}</ul></div><div><h3>Suggested features</h3><ul>{starterFeatures.map(feature=><li key={feature}>{feature}</li>)}</ul></div></div></section>\n      <label>Short description <span className="optional-label">OPTIONAL</span><textarea rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell customers what your business offers." /></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" disabled={loading || !name.trim() || finalSlug.length < 3}>{loading ? "Creating your store…" : "Create store"} <span>→</span></button>
    </form>
  );
}
