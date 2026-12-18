import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NewStoreForm from "./new-store-form";

// Authenticated Supabase page: render at request time, not during static build.
export const dynamic = "force-dynamic";

export default async function NewStorePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">BUSINESS SETUP / STEP 01</div>
        <h1>Create your business website.</h1>
        <p className="dashboard-lead">Create a merchant workspace for your business, then add products, customise your website and connect a custom domain when your plan allows it.</p>
        <NewStoreForm />
      </section>
    </main>
  );
}
