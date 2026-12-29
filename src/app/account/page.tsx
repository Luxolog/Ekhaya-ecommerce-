import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CustomerOrders from "./customer-orders";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account | Ekhaya Digital", description: "View your Ekhaya store orders and delivery updates." };

export default async function CustomerAccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Faccount");
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/">Ekhaya<span className="brand-light"> Digital</span></Link><form action="/auth/signout" method="post"><button className="signout-button">Sign out</button></form></header>
    <section className="dashboard-content"><div className="eyebrow">SHOPPER ACCOUNT</div><h1>My orders</h1><p className="dashboard-lead">Signed in as {user.email}. See recent purchases and delivery updates made with this email address.</p><CustomerOrders /></section>
  </main>;
}
