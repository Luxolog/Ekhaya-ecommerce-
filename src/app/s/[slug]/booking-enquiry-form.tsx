"use client";
import { useState } from "react";
import type { FormEvent } from "react";

export default function BookingEnquiryForm({ storeSlug, selectedProduct = "" }: { storeSlug: string; selectedProduct?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch("/api/storefront/booking-enquiry", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeSlug, name: data.get("name"), email: data.get("email"), phone: data.get("phone"),
          service: data.get("service"), product: data.get("product"), licenceCode: data.get("licenceCode"), transmission: data.get("transmission"),
          message: data.get("message"), consent: data.get("consent"), website: data.get("website") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your enquiry.");
      setSuccess(true); form.reset();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to send your enquiry."); }
    finally { setBusy(false); }
  }
  const selectedService = /learner/i.test(selectedProduct) ? "Learner's Licence Lessons" : /hire/i.test(selectedProduct) ? ( /truck/i.test(selectedProduct) ? "Truck Hire" : "Car Hire") : /lesson|driv/i.test(selectedProduct) ? "Driving Lessons" : "";
  return <section className="public-store-section" id="booking-enquiry-form">
    <div className="public-store-section-heading"><div><span className="public-store-eyebrow">TAKE THE NEXT STEP</span><h2>{selectedProduct ? `Enquire about ${selectedProduct}` : "Book a lesson or enquire"}</h2></div></div>
    <p>Send your enquiry to Inganathi Driving Academy. Our office will contact you directly to discuss arrangements, confirm pricing and help arrange your booking. Dates and lesson times are agreed with the office.</p>
    {success ? <div className="public-store-empty" role="status"><strong>Enquiry sent successfully.</strong><p>Thank you. Inganathi’s office will contact you directly.</p></div> :
    <form className="checkout-form" onSubmit={submit}>
      <div className="product-form-grid">
        <label>Name and surname<input name="name" required minLength={2} maxLength={100}/></label>
        <label>Email address<input name="email" type="email" required maxLength={254}/></label>
        <label>Phone number<input name="phone" type="tel" required minLength={5} maxLength={40}/></label>
        <label>What are you interested in?<select name="service" required defaultValue={selectedService}><option value="" disabled>Select a service</option><option>Learner's Licence Lessons</option><option>Driving Lessons</option><option>Car Hire</option><option>Truck Hire</option><option>General Enquiry</option></select></label>
        <label>Selected service / package<input name="product" maxLength={120} defaultValue={selectedProduct} placeholder="Name of the service you are interested in"/></label>
        <label>Licence code (if applicable)<select name="licenceCode" defaultValue=""><option value="">Choose code</option><option value="Code 8 (B)">Code 8 (B)</option><option value="Code 10 (C1)">Code 10 (C1)</option><option value="Code 14 (EC)">Code 14 (EC)</option></select></label>
        <label>Code 8 transmission (if applicable)<select name="transmission" defaultValue=""><option value="">Not applicable</option><option>Manual</option><option>Automatic</option></select></label>
        <label className="field-wide">Message / preferred date or contact time<textarea name="message" rows={4} maxLength={2000} placeholder="Tell us what you need, your preferred dates or any questions."/></label>
        <label className="field-wide" style={{position:"absolute",left:"-10000px"}} aria-hidden="true">Leave blank<input name="website" tabIndex={-1} autoComplete="off"/></label>
        <label className="field-wide"><input name="consent" type="checkbox" value="yes" required/> I agree that Inganathi Driving Academy may contact me about this enquiry.</label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="public-store-button" disabled={busy}>{busy ? "Sending enquiry…" : "Send booking enquiry →"}</button>
    </form>}
  </section>;
}
