import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NewStoreForm from "./new-store-form";

// This authenticated Supabase page must be rendered at request time.
// Static prerendering invokes the server client during the build, where
// deployment credentials/cookies are not available.
export const dynamic = "force-dynamic";

export default async function NewStorePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">STORE SETUP / STEP 01</div>
        <h1>Create your store.</h1>
        <p className="dashboard-lead">Start with the free plan, create your storefront, then add products and customise your design. You can connect a custom domain on an eligible plan.</p>
        <NewStoreForm />
      </section>
    </main>
  );
}
