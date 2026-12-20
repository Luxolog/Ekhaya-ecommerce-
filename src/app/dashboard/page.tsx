import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PLATFORM_OWNER_EMAIL = "luxolog@ekhayatech.co.za";
const INGanathi_STORE_ID = "cc665ab4-a67c-4dff-80b6-8855a5549391";

/** Ekhaya Digital dashboard. The platform owner's workspace is scoped to the sole approved pilot merchant. */
export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const isPlatformOwner = user.email?.toLowerCase() === PLATFORM_OWNER_EMAIL;
  const businessName = typeof user.user_metadata?.business_name === "string" ? user.user_metadata.business_name : "";
  const businessType = typeof user.user_metadata?.business_type === "string" ? user.user_metadata.business_type : "business_website";
  const industry = typeof user.user_metadata?.industry === "string" ? user.user_metadata.industry : "Other";
  const businessTypeLabel: Record<string, string> = {
    standard_store: "Standard online store",
    custom_store: "Custom-built online store",
    business_website: "Business website (no online store)",
    industry_website: "Industry-specific website",
  };
  const industryBlueprints: Record<string, { pages: string[]; features: string[] }> = {
    "Driving school / driver training": { pages: ["Home", "Driving courses", "How to enrol", "About the academy", "Contact"], features: ["Course and licence-code information", "Enrolment enquiry form", "Payment instructions and learner support"] },
    "Retail / product sales": { pages: ["Home", "Shop", "Product categories", "Delivery and returns", "Contact"], features: ["Product catalogue", "Cart and order flow", "Delivery / collection information"] },
    "Beauty / hair / wellness": { pages: ["Home", "Treatments and services", "About", "Gallery", "Contact"], features: ["Service menu and price list", "Appointment enquiry", "Gallery and customer information"] },
    "Cleaning / facilities services": { pages: ["Home", "Cleaning services", "Commercial contracts", "About", "Request a quote", "Contact"], features: ["Service-area information", "Quote request form", "Residential and commercial service details"] },
    "Education / training": { pages: ["Home", "Courses", "Learning approach", "Enrolment", "Contact"], features: ["Course catalogue", "Enrolment enquiries", "Programme and requirements information"] },
    "Professional services / consulting": { pages: ["Home", "Services", "About / expertise", "Case studies", "Contact"], features: ["Service overview", "Consultation enquiry", "Credentials and testimonials"] },
    "Construction / trades": { pages: ["Home", "Services", "Projects", "Request a quote", "Contact"], features: ["Project gallery", "Quote request", "Service and coverage details"] },
    "Food / hospitality": { pages: ["Home", "Menu / offerings", "About", "Location / hours", "Contact"], features: ["Menu or offering list", "Location and operating hours", "Enquiry / order information"] },
    "Health / fitness": { pages: ["Home", "Services / programmes", "About", "Membership / pricing", "Contact"], features: ["Programmes and service descriptions", "Membership / enquiry form", "Opening hours and location"] },
    "Transport / logistics": { pages: ["Home", "Services", "Coverage and routes", "Request a quote", "Contact"], features: ["Service and coverage details", "Quote / booking enquiry", "Business and fleet information"] },
    "Non-profit / community organisation": { pages: ["Home", "Our mission", "Programmes", "Get involved / partner", "Contact"], features: ["Mission and impact", "Volunteer / partnership enquiry", "Donation or support information"] },
    Other: { pages: ["Home", "About", "Services / offerings", "Contact"], features: ["Flexible content sections", "Business enquiry form", "Contact and social links"] },
  };
  const blueprint = industryBlueprints[industry] ?? industryBlueprints.Other;
  const [{ data: profile }, { data: ownedStores }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug,status,created_at").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
  ]);
  const memberStoreIds = (memberships ?? []).map((membership) => membership.store_id);
  const { data: memberStores } = memberStoreIds.length
    ? await supabase.from("stores").select("id,name,slug,status,created_at").in("id", memberStoreIds).order("created_at", { ascending: false })
    : { data: [] };
  const storeById = new Map<string, NonNullable<typeof ownedStores>[number]>();
  for (const store of [...(ownedStores ?? []), ...(memberStores ?? [])]) storeById.set(store.id, store);
  const allAccessibleStores = [...storeById.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  // Keep existing records intact, but expose only Inganathi in the platform owner's current pilot workspace.
  const stores = isPlatformOwner
    ? allAccessibleStores.filter((store) => store.id === INGanathi_STORE_ID)
    : allAccessibleStores;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">MERCHANT WORKSPACE</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">Manage your business website from Ekhaya Digital.</p>
        <div className="dashboard-section-title">
          <div><div className="eyebrow">YOUR BUSINESS</div><h2>Your website</h2><p className="dashboard-lead">{isPlatformOwner ? "Manage Inganathi Driving Academy’s website, products, orders, branding and domain settings." : `Manage ${businessName || "your business"}’s website, content, branding and domain settings.`}</p></div>
          {!isPlatformOwner && <Link className="button button-primary" href="/dashboard/stores/new">＋ Create a store</Link>}
        </div>
        {stores.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>Website / {store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><h3>{isPlatformOwner ? "No pilot website is linked to this account" : "Your website setup starts here"}</h3><p>{isPlatformOwner ? "The Inganathi Driving Academy workspace is the only website configured for the platform owner." : "Your account is ready. Create your website workspace to begin adding your content and business details."}</p></div>}{!isPlatformOwner && <section className="industry-blueprint"><div className="eyebrow">YOUR STARTING BLUEPRINT</div><h2>{businessName || "Your business"} <span>· {industry}</span></h2><p className="dashboard-lead">You selected <strong>{businessTypeLabel[businessType] ?? "Business website"}</strong>. Use this suggested structure as a starting point; it does not publish pages or enable features automatically.</p><div className="blueprint-columns"><div><h3>Suggested pages</h3><ul>{blueprint.pages.map((page) => <li key={page}>{page}</li>)}</ul></div><div><h3>Recommended features</h3><ul>{blueprint.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></div></div><Link className="button button-primary" href="/dashboard/stores/new">Create website workspace →</Link></section>}
      </section>
    </main>
  );
}