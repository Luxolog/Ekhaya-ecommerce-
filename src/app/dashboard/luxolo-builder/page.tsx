import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LuxoloBuilderClient from "./luxolo-builder-client";

export default async function LuxoloBuilderPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>Ekhaya<span className="brand-light"> Digital</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">LUXOLO / GUIDED STORE BUILDER</div>
        <h1>Let's build your store together.</h1>
        <p className="dashboard-lead">Describe your business and Luxolo will prepare a store blueprint. You stay in control: review, edit and confirm every detail before it is saved or published.</p>
        <LuxoloBuilderClient />
      </section>
    </main>
  );
}
