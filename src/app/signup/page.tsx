"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [journey, setJourney] = useState<"store" | "elevate">("store");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const isElevate = journey === "elevate";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const next = isElevate ? "/dashboard/elevate" : "/dashboard";
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, signup_journey: journey },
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

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">{isElevate ? "YOUR BUSINESS, IN CLEAR VIEW" : "START YOUR NEXT CHAPTER"}</div>
          <h1>{isElevate ? <>Discover.<br /><em>Grow with Elevate.</em></> : <>Let's build<br /><em>your business.</em></>}</h1>
          <p>{isElevate ? "Create your standalone Ekhaya Elevate account to explore tools that help you discover opportunities, convert customers and grow your business." : "Create your Ekhaya Digital account. We'll help you get your online store ready."}</p>
          {success ? (
            <div className="success-panel"><strong>Check your inbox.</strong><p>We've sent a confirmation link to {email}. Verify your email address to continue to {isElevate ? "your Elevate workspace" : "your store dashboard"}.</p><Link href="/login">Back to sign in →</Link></div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label>Account type<select value={journey} onChange={(e) => setJourney(e.target.value as "store" | "elevate")}><option value="store">Ekhaya online store</option><option value="elevate">Standalone Ekhaya Elevate</option></select></label>
              <label>Your name<input type="text" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" /></label>
              <label>Business email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></label>
              <label>Create password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              {error && <div className="form-error" role="alert">{error}</div>}
              <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Creating account…" : isElevate ? "Create Elevate account" : "Create store account"} <span>→</span></button>
              <small className="form-terms">By creating an account, you agree to our terms and privacy policy.</small>
            </form>
          )}
          <div className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Digital</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">{isElevate ? "TOOLS TO HELP YOU GROW" : "MADE FOR LOCAL BUSINESS"}</div><h2>{isElevate ? <>See what's possible.<br /><em>Make your next move.</em></> : <>Your idea.<br /><em>Your own store.</em></>}</h2><p>{isElevate ? "Discover opportunities, turn interest into customers and build momentum for your business." : "Start with the essentials. Grow at a pace that works for you."}</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
