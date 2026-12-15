"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">ACCOUNT RECOVERY</div>
          <h1>Reset your<br /><em>password.</em></h1>
          {sent ? (
            <div className="success-panel"><strong>Check your inbox.</strong><p>If an account exists for {email}, a password reset link has been sent. Check your spam folder too.</p><Link href="/login">Back to sign in →</Link></div>
          ) : (
            <>
              <p>Enter the email address linked to your Ekhaya Hub account. We'll send you a secure reset link.</p>
              <form onSubmit={handleSubmit} className="auth-form">
                <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></label>
                {error && <div className="form-error" role="alert">{error}</div>}
                <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Sending link…" : "Send reset link"} <span>→</span></button>
              </form>
            </>
          )}
          <div className="auth-switch">Remembered your password? <Link href="/login">Sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">YOUR BUSINESS, ALL IN ONE PLACE</div><h2>Back to<br /><em>business.</em></h2><p>Regain secure access to your store workspace.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
