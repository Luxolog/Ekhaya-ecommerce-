import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateAccount } from "./actions";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ updated?: string }> }) {
  const { updated } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle();

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href="/dashboard">← Dashboard</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">ACCOUNT / SETTINGS</div>
        <h1>Account settings</h1>
        <p className="dashboard-lead">Manage the personal details associated with your Ekhaya Hub account.</p>
        {updated === "1" ? <p className="domain-message" role="status">Your account details have been updated.</p> : null}
        <form className="store-form" action={updateAccount}>
          <label>Full name<input name="full_name" defaultValue={profile?.full_name ?? ""} maxLength={120} autoComplete="name" /></label>
          <label>Email address<input value={user.email ?? ""} readOnly /></label>
          <small className="field-hint">{user.email_confirmed_at ? "Email address verified" : "Email verification is still pending"}</small>
          <label>Phone number<input name="phone" defaultValue={profile?.phone ?? ""} maxLength={40} autoComplete="tel" /></label>
          <button className="button button-primary" type="submit">Save account details →</button>
        </form>
        <div className="checkout-payment-note"><strong>Sign-in security</strong><p>Password and email verification are managed by your secure sign-in provider. Contact support if you need to change the email address on your account.</p></div>
      </section>
    </main>
  );
}
