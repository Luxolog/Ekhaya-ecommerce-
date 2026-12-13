"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function ClaimDemoStorePage() {
 const [fullName,setFullName]=useState(""); const [phone,setPhone]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [confirmPassword,setConfirmPassword]=useState("");
 const [error,setError]=useState(""); const [sent,setSent]=useState(false); const [loading,setLoading]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); setError("");
  if(password.length<12){setError("Choose a permanent password with at least 12 characters.");return;}
  if(password!==confirmPassword){setError("The passwords do not match.");return;}
  setLoading(true);
  try { const supabase=createClient(); const {error:updateError}=await supabase.auth.updateUser(
   {email:email.trim().toLowerCase(),password,data:{full_name:fullName.trim(),phone:phone.trim()||null}},
   {emailRedirectTo:`${window.location.origin}/auth/callback?next=/dashboard`}
  ); if(updateError) throw updateError; setSent(true);
  } catch(err){setError(err instanceof Error?err.message:"Unable to start your store claim.");}
  finally{setLoading(false);}
 }
 return <main className="auth-shell"><section className="auth-panel">
  <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt=""/><span>ekhaya<span className="brand-light"> hub</span></span></Link>
  <div className="auth-content"><div className="eyebrow">MAKE THIS STORE YOURS</div><h1>Claim your<br/><em>business store.</em></h1>
  {sent?<div className="success-panel"><strong>Verify your email address.</strong><p>We sent a verification link to {email}. Open it to complete your claim. Store ownership changes only after verification.</p><Link href="/login">Return to sign in →</Link></div>:
  <><p>Add your business email and choose your permanent password. Your temporary login remains active until the email is verified.</p>
  <form onSubmit={submit} className="auth-form">
   <label>Your full name<input type="text" autoComplete="name" required minLength={2} maxLength={100} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Full name"/></label>
   <label>Phone number <span className="optional-label">OPTIONAL</span><input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+27"/></label>
   <label>Business email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@business.co.za"/></label>
   <label>New permanent password<input type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 12 characters"/></label>
   <label>Confirm password<input type="password" autoComplete="new-password" minLength={12} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter it again"/></label>
   {error&&<div className="form-error" role="alert">{error}</div>}
   <button className="button button-primary auth-submit" disabled={loading}>{loading?"Sending verification…":"Verify email & claim store"} <span>→</span></button>
  </form></>}
  </div><div className="auth-foot">© {new Date().getFullYear()} Ekhaya Hub</div>
 </section><aside className="auth-aside"><div className="aside-orbit"/><div className="aside-copy"><div className="eyebrow">YOUR STORE. YOUR BUSINESS.</div><h2>Take the keys<br/><em>to your future.</em></h2><p>Your business details and verified email complete the handover.</p></div><div className="aside-mark">E</div></aside></main>;
}
