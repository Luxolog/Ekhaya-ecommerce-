"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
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
      await supabase.auth.signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update your password. Request a new reset link and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="https://ekhayatech.co.za/"><img className="brand-mark-image" src="/hub/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">SECURE YOUR ACCOUNT</div>
          <h1>Choose a<br /><em>new password.</em></h1>
          {success ? (
            <div className="success-panel"><strong>Password updated.</strong><p>Your password has been changed successfully. Sign in using your new password.</p><Link href="/login">Go to sign in →</Link></div>
          ) : (
            <>
              <p>Choose a new password with at least 8 characters.</p>
              <form onSubmit={handleSubmit} className="auth-form">
                <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
                <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter it again" /></label>
                {error && <div className="form-error" role="alert">{error}</div>}
                <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Updating password…" : "Update password"} <span>→</span></button>
              </form>
            </>
          )}
          <div className="auth-switch"><Link href="/login">← Back to sign in</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">WELCOME BACK TO EKHAYA HUB</div><h2>Back to<br /><em>business.</em></h2><p>Your store is waiting. Set a new password and pick up where you left off.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
