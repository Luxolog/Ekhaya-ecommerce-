import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {savePaymentCredentials} from "./actions";
function paymentEnvironment(value: unknown): "sandbox" | "live" { if (value && typeof value === "object" && !Array.isArray(value)) return (value as Record<string, unknown>).environment === "live" ? "live" : "sandbox"; return "sandbox"; }
export default async function PaymentsSettings({params}:{params:Promise<{storeId:string}>}) {
 const {storeId}=await params; const s=await createClient(); const {data:{user}}=await s.auth.getUser(); if(!user)redirect("/login");
 const [{data:store},{data:member}]=await Promise.all([
  s.from("stores").select("id,name,owner_user_id").eq("id",storeId).maybeSingle(),
  s.from("store_members").select("role").eq("store_id",storeId).eq("user_id",user.id).maybeSingle()
 ]);
 if(!store||(store.owner_user_id!==user.id&&!["owner","admin","manager"].includes(member?.role??"")))notFound();
 const admin=createAdminClient();
 const [{data:subscription},{data:connections}]=await Promise.all([
  admin.from("store_subscriptions").select("plan_code").eq("user_id",store.owner_user_id).in("status",["active","trialing","past_due"]).order("created_at",{ascending:false}).limit(1).maybeSingle(),
  s.from("payment_provider_connections").select("provider,status,public_config").eq("store_id",storeId)
 ]);
 const planCode=subscription?.plan_code??"free"; const canConnectGateway=["growth","business","scale"].includes(planCode);
 const get=(provider:string)=>connections?.find(x=>x.provider===provider);
 const payfastEnvironment=paymentEnvironment(get("payfast")?.public_config); const paystackEnvironment=paymentEnvironment(get("paystack")?.public_config);
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div><h1>Payment methods</h1>
 {canConnectGateway?<><p className="dashboard-lead">Your {planCode} plan allows you to connect supported merchant payment gateways. Credentials are encrypted and are never shown again after saving.</p><div className="store-settings-grid">
 <article><div className="eyebrow">SOUTH AFRICA</div><h2>PayFast</h2><p>Connect your PayFast merchant account. Start with sandbox credentials before switching to live payments.</p><p><strong>Status:</strong> {get("payfast")?.status??"Not configured"}{get("payfast")?.public_config&&<span> · {payfastEnvironment}</span>}</p><form action={savePaymentCredentials.bind(null,storeId)} className="shipping-settings-form"><input type="hidden" name="provider" value="payfast"/><label>Environment<select name="environment" defaultValue={payfastEnvironment}><option value="sandbox">Sandbox / testing</option><option value="live">Live</option></select></label><label>Merchant ID<input name="merchant_id" required inputMode="numeric"/></label><label>Merchant key<input name="merchant_key" type="password" required autoComplete="new-password"/></label><label>Passphrase<input name="passphrase" type="password" required autoComplete="new-password"/></label><p className="field-hint">Find these credentials in your PayFast merchant dashboard. Never share them with customers.</p><button className="button button-primary">Save PayFast credentials</button></form></article>
 <article><div className="eyebrow">ALTERNATIVE GATEWAY</div><h2>Paystack</h2><p>Connect Paystack with your own public and secret keys.</p><p><strong>Status:</strong> {get("paystack")?.status??"Not configured"}</p><form action={savePaymentCredentials.bind(null,storeId)} className="shipping-settings-form"><input type="hidden" name="provider" value="paystack"/><label>Environment<select name="environment" defaultValue={paystackEnvironment}><option value="sandbox">Test</option><option value="live">Live</option></select></label><label>Public key<input name="public_key" required/></label><label>Secret key<input name="secret_key" type="password" required autoComplete="new-password"/></label><button className="button button-primary">Save Paystack credentials</button></form></article></div><p className="pricing-footnote">Gateway connection does not itself activate checkout. PayFast storefront payments require verified server-to-server notifications. Paystack merchant storefront checkout remains subject to its separate implementation and acceptance tests.</p></>:<div className="checkout-payment-note"><strong>Free plan: offline EFT / offline payment only.</strong><p>Online payment gateway connections are not available on Free. Upgrade to Growth to connect a supported gateway. Free stores use their Ekhaya Hub subdomain and can arrange EFT/offline payment directly with customers.</p><Link className="button button-primary" href="/dashboard/billing">View upgrade plans</Link></div>}
 </section></main>;
}
