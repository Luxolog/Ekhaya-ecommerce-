import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {StorefrontShell} from "@/components/storefront";
import ContactForm from "./contact-form";
export default async function StoreContactPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const s=await createClient();const {data:store}=await s.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();if(!store)notFound();return <StorefrontShell store={store}><section className="public-store-section"><span className="public-store-eyebrow">GET IN TOUCH</span><h1 className="checkout-title">Contact us</h1><p className="checkout-intro">Have a question about a product or order? Send the store a message.</p><ContactForm slug={slug} storeName={store.name} contactEmail={store.contact_email??""} contactPhone={store.contact_phone??""} whatsapp={store.public_whatsapp??""} businessAddress={store.public_business_address??""}/></section></StorefrontShell>}
