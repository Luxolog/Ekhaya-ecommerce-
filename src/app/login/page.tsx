"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      if (!username.includes("@")) {
        const response = await fetch("/api/auth/username-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim(), password }),
        });
        if (!response.ok) throw new Error("Invalid username or password.");
        // Demo merchants enter their scoped store workspace while evaluation is active.
        // Ownership claim is a separate decision and must not block product testing.
        router.push("/dashboard");
        router.refresh();
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email: username.trim().toLowerCase(), password });
      if (authError) throw authError;
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    const email = username.trim().toLowerCase();
    if (!email.includes("@")) {
      setError("Enter your email address above to resend the confirmation link.");
      return;
    }
    setResending(true);
    setResendMessage("");
    setError("");
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      });
      if (resendError) throw resendError;
      setResendMessage("If this account is awaiting confirmation, a new verification link has been requested. Check your inbox and spam folder.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resend the confirmation email.");
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">WELCOME BACK</div>
          <h1>Good to see<br /><em>you again.</em></h1>
          <p>Sign in to manage your store and keep your business moving.</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>Email address or username<input type="text" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Your email or store username" /></label>
            <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            {resendMessage && <div className="success-panel" role="status">{resendMessage}</div>}
            <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <span>→</span></button>
          </form>
          <div className="auth-switch"><Link href="/forgot-password">Forgot your password?</Link></div>
          <div className="auth-switch"><button type="button" className="text-button" onClick={resendConfirmation} disabled={resending}>{resending ? "Requesting link…" : "Resend confirmation email"}</button></div>
          <div className="auth-switch">New to Ekhaya? <Link href="/signup">Create your account</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">YOUR BUSINESS, ALL IN ONE PLACE</div><h2>Make room for<br /><em>what's next.</em></h2><p>Your products, customers and orders. Connected in one simple workspace.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
