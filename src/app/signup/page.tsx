"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const businessTypes = [
  { value: "standard_store", title: "Standard online store", description: "Use a ready-made storefront to list products, accept orders and sell online." },
  { value: "custom_store", title: "Custom-built online store", description: "A tailored ecommerce experience with custom layout and selling features." },
  { value: "business_website", title: "Business website (no online store)", description: "Showcase your business, services, contact details and information—without a product cart." },
  { value: "industry_website", title: "Industry-specific website", description: "A website shaped around your sector, with relevant pages and features for the way you work." },
] as const;

const industries = [
  "Driving school / driver training",
  "Retail / product sales",
  "Beauty / hair / wellness",
  "Cleaning / facilities services",
  "Education / training",
  "Professional services / consulting",
  "Construction / trades",
  "Food / hospitality",
  "Health / fitness",
  "Transport / logistics",
  "Non-profit / community organisation",
  "Other",
];

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessType, setBusinessType] = useState<string>("business_website");
  const [industry, setIndustry] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            business_name: businessName,
            business_type: businessType,
            industry,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (authError) throw authError;
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">START YOUR NEXT CHAPTER</div>
          <h1>Let's build<br /><em>your business.</em></h1>
          <p>Create your Ekhaya Digital account. Choose the kind of online presence your business needs—an online store is only one option.</p>
          {success ? (
            <div className="success-panel"><strong>Check your inbox.</strong><p>We've sent a confirmation link to {email}. Verify your email address to continue.</p><Link href="/login">Back to sign in →</Link></div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label>Your name<input type="text" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" /></label>
              <label>Business name<input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your business or organisation" /></label>
              <fieldset className="business-type-selector">
                <legend>What are you building?</legend>
                <div className="business-type-options">
                  {businessTypes.map((option) => (
                    <label className={businessType === option.value ? "business-type-option selected" : "business-type-option"} key={option.value}>
                      <input type="radio" name="businessType" value={option.value} checked={businessType === option.value} onChange={() => setBusinessType(option.value)} />
                      <span><strong>{option.title}</strong><small>{option.description}</small></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label>Industry / business sector
                <select required value={industry} onChange={(e) => setIndustry(e.target.value)}>
                  <option value="">Select your industry</option>
                  {industries.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>Business email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></label>
              <label>Create password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              {error && <div className="form-error" role="alert">{error}</div>}
              <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Creating account…" : "Create account"} <span>→</span></button>
              <small className="form-terms">By creating an account, you agree to our terms and privacy policy.</small>
            </form>
          )}
          <div className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Digital</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">MADE FOR EVERY KIND OF BUSINESS</div><h2>Your business.<br /><em>Your digital home.</em></h2><p>Build a store, a service website or an industry-focused online experience. Start with what your business actually needs.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
