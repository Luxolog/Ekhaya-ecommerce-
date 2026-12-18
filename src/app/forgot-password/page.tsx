"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("");
  const [error,setError]=useState("");
  const [sent,setSent]=useState(false);
  const [loading,setLoading]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setError("");setLoading(true);
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:`${window.location.origin}/auth/callback?next=/reset-password`});
      if(error) throw error;
      setSent(true);
    } catch(err){setError(err instanceof Error?err.message:"Could not request password reset.");}
    finally{setLoading(false);}
  }
  return <main className="auth-shell"><section className="auth-panel"><Link className="brand" href="/"><span>ekhaya<span className="brand-light"> hub</span></span></Link><div className="auth-content"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Reset your<br/><em>password.</em></h1><p>Enter the verified email address for your Hub account. We'll send a secure reset link.</p>{sent?<div role="status" className="form-success">If the account is eligible, a password reset email has been sent. Check your inbox and spam folder.</div>:<form onSubmit={submit} className="auth-form"><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{error&&<div className="form-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={loading}>{loading?"Sending…":"Send reset link"} <span>→</span></button></form>}<div className="auth-switch"><Link href="/login">Back to sign in</Link></div></div></section></main>;
}