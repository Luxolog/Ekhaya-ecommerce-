import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NewStoreForm from "./new-store-form";

export default async function NewStorePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.rpc("process_my_trial_expiry");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">STORE SETUP / STEP 01</div>
        <h1>Create your store.</h1>
        <p className="dashboard-lead">Start with your free store or use your 14-day Business trial. You can customise the rest after setup.</p>
        <NewStoreForm />
      </section>
    </main>
  );
}
