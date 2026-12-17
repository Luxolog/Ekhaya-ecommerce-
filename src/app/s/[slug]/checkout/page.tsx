import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {StorefrontShell} from "@/components/storefront";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const s=await createClient();
 const {data:store}=await s.from("storefront_stores").select("*").eq("slug",slug).maybeSingle();
 if(!store)notFound();
 const admin=createAdminClient();
 const [{data:shipping},{data:eft},{data:secrets}]=await Promise.all([
  s.from("storefront_shipping_settings").select("*").eq("store_id",store.id).maybeSingle(),
  (s as any).from("storefront_eft_settings").select("bank_name,account_name,account_number,branch_code,account_type,payment_instructions").eq("store_id",store.id).maybeSingle(),
  admin.from("store_payment_secrets").select("provider,connection_status,environment").eq("store_id",store.id)
 ]);
 const delivery=shipping??{enabled:false,method:"quote",fee:0,free_threshold:null,delivery_name:"Delivery",notes:""};
 const eftDetails=eft?{...eft,enabled:true}:null;
 const paymentMethods:string[]=[];
 if((secrets??[]).some(x=>x.provider==="payfast"&&(x.connection_status==="verified"||x.environment==="sandbox")))paymentMethods.push("payfast");
 if(eftDetails)paymentMethods.push("eft");
 return <StorefrontShell store={store}><section className="public-store-section checkout-page"><span className="public-store-eyebrow">SECURE ORDER DETAILS</span><h1 className="checkout-title">Checkout</h1><p className="checkout-intro">Choose collection or delivery, then select how you would like to pay.</p><CheckoutClient storeSlug={slug} currency={store.currency} shipping={delivery} collection={{address:store.collection_address??"",instructions:store.collection_instructions??""}} paymentMethods={paymentMethods} eft={eftDetails}/></section></StorefrontShell>;
}
