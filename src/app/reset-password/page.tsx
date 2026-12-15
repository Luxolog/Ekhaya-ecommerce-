"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update your password. Request a new reset link and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">SECURE YOUR ACCOUNT</div>
          <h1>Choose a new<br /><em>password.</em></h1>
          {success ? (
            <div className="success-panel"><strong>Password updated.</strong><p>Your password has been changed successfully. You can now sign in using your new password.</p><Link href="/login">Continue to sign in →</Link></div>
          ) : (
            <>
              <p>Choose a new password for your Ekhaya Hub account.</p>
              <form onSubmit={handleSubmit} className="auth-form">
                <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
                <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter the password again" /></label>
                {error && <div className="form-error" role="alert">{error}</div>}
                <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Updating password…" : "Update password"} <span>→</span></button>
              </form>
            </>
          )}
          <div className="auth-switch"><Link href="/login">Back to sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">YOUR BUSINESS, ALL IN ONE PLACE</div><h2>A fresh start<br /><em>for your store.</em></h2><p>Keep your account secure and your business moving.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
