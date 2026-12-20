import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const labels:Record<string,{key:string;title:string}>={privacy:{key:"privacyPolicy",title:"Privacy policy"},terms:{key:"terms",title:"Terms & conditions"},returns:{key:"returnsPolicy",title:"Returns & cancellations policy"},delivery:{key:"deliveryPolicy",title:"Delivery policy"}};
export default async function MerchantPolicyPage({params}:{params:Promise<{slug:string;policy:string}>}) {
 const {slug,policy}=await params;const selected=labels[policy];if(!selected)notFound();const supabase=await createClient();const {data:store}=await supabase.from("stores").select("id,name,settings").eq("slug",slug).maybeSingle();if(!store)notFound();
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const content=settings.websiteContent&&typeof settings.websiteContent==="object"&&!Array.isArray(settings.websiteContent)?settings.websiteContent as Record<string,string>:{};
 const body=content[selected.key];if(!body)notFound();
 return <main className="public-storefront"><header className="public-store-header"><Link href={`/s/${slug}`} className="public-store-brand"><strong>{store.name}</strong></Link><nav><Link href={`/s/${slug}`}>Home</Link></nav></header><article className="public-store-section"><span className="public-store-eyebrow">WEBSITE POLICY</span><h1>{selected.title}</h1><div style={{whiteSpace:"pre-wrap",maxWidth:850,lineHeight:1.8}}>{body}</div><p><Link href={`/s/${slug}`}>← Back to website</Link></p></article><footer className="public-store-footer"><span>Powered by <a href="https://ekhayatech.co.za">Ekhaya Digital</a></span></footer></main>;
}
