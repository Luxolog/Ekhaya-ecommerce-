import Link from "next/link";

// This route depends on the signed-in user and request cookies; render at runtime.
export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NewStoreForm from "./new-store-form";

export default async function NewStorePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminEmails = (process.env.EKHAYA_PLATFORM_ADMIN_EMAILS ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  const isPlatformAdmin = Boolean(user.email && adminEmails.includes(user.email.trim().toLowerCase()));

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">STORE SETUP / STEP 01</div>
        <h1>Create your store.</h1>
        <p className="dashboard-lead">Start with the free plan, create your storefront, then add products and customise your design. You can connect a custom domain on an eligible plan.</p>
        <NewStoreForm isPlatformAdmin={isPlatformAdmin} />
      </section>
    </main>
  );
}
