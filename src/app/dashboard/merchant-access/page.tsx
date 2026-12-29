import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import MerchantAccessForm from "./merchant-access-form";
import StoreArchiveForm from "./store-archive-form";

export const dynamic = "force-dynamic";

export default async function MerchantAccessPage() {
  const auth = await createClient();
  const { data } = await auth.auth.getUser();
  if (!data.user) redirect("/login");
  const admins = (process.env.EKHAYA_PLATFORM_ADMIN_EMAILS ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!data.user.email || !admins.includes(data.user.email.trim().toLowerCase())) redirect("/dashboard");

  const admin = createAdminClient();
  const { data: stores, error } = await admin.from("stores").select("id,name,slug,status").neq("status","archived").order("created_at",{ascending:false});
  return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital · Admin</Link><Link href="/dashboard">Back to dashboard</Link></header><section className="dashboard-content"><div className="eyebrow">CUSTOM-BUILT MERCHANTS</div><h1>Merchant access</h1><p className="dashboard-lead">Create a merchant login and connect it to an existing store built by Ekhaya. Merchants manage their assigned workspace; platform publishing remains controlled separately.</p>{error ? <div className="empty-state">Could not load stores. Check server configuration.</div> : stores?.length ? <><MerchantAccessForm stores={stores}/><div className="store-settings-grid" style={{marginTop:32}}><article><div className="eyebrow">STORE LIFECYCLE</div><StoreArchiveForm stores={stores}/></article></div></> : <div className="empty-state">No stores available to assign or archive yet.</div>}</section></main>;
}
