"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ShopperRegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(), password,
        options: { data: { full_name: name.trim(), account_role: "shopper" }, emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Faccount` },
      });
      if (authError) throw authError;
      setSent(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to register. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell"><section className="auth-panel"><Link className="brand" href="/">Ekhaya<span className="brand-light"> Digital</span></Link><div className="auth-content"><div className="eyebrow">SHOPPER ACCOUNT</div><h1>Create your<br /><em>customer account.</em></h1><p>Register to view orders and delivery updates from Ekhaya Digital stores.</p>{sent ? <div className="success-panel"><strong>Check your inbox.</strong><p>We sent a confirmation link to {email}. Verify your email, then sign in to view your account and future orders.</p><Link href="/login?next=%2Faccount">Continue to sign in →</Link></div> : <form onSubmit={submit} className="auth-form"><label>Your name<input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} /></label><label>Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label><label>Create password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" /></label>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? "Creating account…" : "Register shopper account"} <span>→</span></button></form>}<div className="auth-switch">Already registered? <Link href="/login?next=%2Faccount">Sign in</Link></div><div className="auth-switch"><Link href="/signup">Create a merchant store account</Link></div></div><div className="auth-foot">© {new Date().getFullYear()} Ekhaya Digital</div></section><aside className="auth-aside"><div className="aside-orbit" /><div className="aside-copy"><div className="eyebrow">YOUR ORDERS, IN ONE PLACE</div><h2>Shop with ease.<br /><em>Stay in the loop.</em></h2><p>Track your purchases and delivery updates with your customer account.</p></div><div className="aside-mark">E</div></aside></main>;
}
