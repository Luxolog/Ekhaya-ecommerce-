"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      if (email.includes("@")) {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      } else {
        const response = await fetch("/api/auth/username-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ username: email, password }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to sign in. Please try again.");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="https://ekhayatech.co.za/"><img className="brand-mark-image" src="/hub/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div className="auth-content">
          <div className="eyebrow">WELCOME BACK</div>
          <h1>Good to see<br /><em>you again.</em></h1>
          <p>Sign in to manage your store and keep your business moving.</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>Email address or username<input type="text" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za or your username" /></label>
            <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label>
            <div className="auth-forgot"><Link href="/forgot-password">Forgot password?</Link></div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <span>→</span></button>
          </form>
          <div className="auth-switch">Want to see a store first? <Link href="/demo-store">Preview the demo store</Link></div>\n          <div className="auth-switch">New to Ekhaya? <Link href="/signup">Create your account</Link></div>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
      </section>
      <aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">YOUR BUSINESS, ALL IN ONE PLACE</div><h2>Make room for<br /><em>what's next.</em></h2><p>Your products, customers and orders. Connected in one simple workspace.</p></div><div className="aside-mark">E</div></aside>
    </main>
  );
}
