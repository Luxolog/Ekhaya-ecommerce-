import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateAccount } from "./actions";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ updated?: string }> }) {
  const { updated } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const admin = createAdminClient();
  const [{ data: profile }] = await Promise.all([
    admin.from("profiles").select("full_name,phone,username").eq("id", user.id).maybeSingle(),
  ]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href="/dashboard">← Dashboard</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">ACCOUNT / SETTINGS</div>
        <h1>Account settings</h1>
        <p className="dashboard-lead">Manage the sign-in details for your Ekhaya Hub owner account.</p>
        {updated === "1" ? <p className="domain-message" role="status">Your account details have been updated.</p> : null}
        <form className="store-form" action={updateAccount}>
          <label>Full name<input name="full_name" defaultValue={profile?.full_name ?? ""} maxLength={120} autoComplete="name" /></label>
          <label>Email address<input value={user.email ?? ""} readOnly /></label>
          <small className="field-hint">{user.email_confirmed_at ? "Email address verified" : "Email verification is still pending"}</small>
          <label>Choose a username<input name="username" defaultValue={profile?.username ?? ""} minLength={3} maxLength={30} pattern="[a-z0-9][a-z0-9._-]{2,29}" autoComplete="username" placeholder="e.g. luxolog" /></label>
          <small className="field-hint">You can sign in using either your email address or this username. Usernames are unique.</small>
          <label>Phone number<input name="phone" defaultValue={profile?.phone ?? ""} maxLength={40} autoComplete="tel" /></label>
          <section className="product-form-section">
            <h2>Change password</h2>
            <p className="field-hint">Leave both fields blank if you do not want to change your current password.</p>
            <label>New password<input name="new_password" type="password" minLength={10} maxLength={128} autoComplete="new-password" /></label>
            <label>Confirm new password<input name="confirm_password" type="password" minLength={10} maxLength={128} autoComplete="new-password" /></label>
          </section>
          <button className="button button-primary" type="submit">Save account settings →</button>
        </form>
        <div className="checkout-payment-note"><strong>Account owner</strong><p>{user.email} is the authenticated account owner. Store permissions continue to be enforced separately for each store.</p></div>
      </section>
    </main>
  );
}
