"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type SignupJourney = "store" | "elevate";

export default function SignupPage() {
  const [journey, setJourney] = useState<SignupJourney>("store");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const next = journey === "elevate" ? "/dashboard/elevate" : "/dashboard";
      const { error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim(), signup_journey: journey },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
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

  const isElevate = journey === "elevate";

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>Ekhaya<span className="brand-light"> Digital</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">START YOUR NEXT CHAPTER</div>
          <h1>{isElevate ? <>Grow your<br /><em>business visibility.</em></> : <>Let's build<br /><em>your business.</em></>}</h1>
          <p>{isElevate ? "Create an Ekhaya account for Elevate. You do not need an Ekhaya online store." : "Create your Ekhaya account and build your online store."}</p>
          {success ? (
            <div className="success-panel"><strong>Check your inbox.</strong><p>We've sent a confirmation link to {email}. Verify your email address to continue to your {isElevate ? "Elevate workspace" : "merchant dashboard"}.</p><Link href="/login">Back to sign in →</Link></div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label>I'm here to
                <select value={journey} onChange={(e) => setJourney(e.target.value as SignupJourney)}>
                  <option value="store">Build and manage an Ekhaya online store</option>
                  <option value="elevate">Use Ekhaya Elevate for my business / website</option>
                </select>
              </label>
              <label>Your name<input type="text" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" /></label>
              <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></label>
              <label>Create password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              {error && <div className="form-error" role="alert">{error}</div>}
              <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Creating account…" : isElevate ? "Create Elevate account" : "Create store account"} <span>→</span></button>
              <small className="form-terms">One Ekhaya identity. Choose your workspace after registration. By creating an account, you agree to our terms and privacy policy.</small>
            </form>
          )}
          <div className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Digital · Elevate</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">{isElevate ? "VISIBILITY AND BUSINESS GROWTH" : "MADE FOR LOCAL BUSINESS"}</div><h2>{isElevate ? <>Discover.<br /><em>Convert. Grow.</em></> : <>Your idea.<br /><em>Your own store.</em></>}</h2><p>{isElevate ? "Connect your website or start with your business profile. No Ekhaya store required." : "Start with the essentials. Grow at a pace that works for you."}</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
