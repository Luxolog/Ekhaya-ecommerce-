import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({error:"Please sign in first."},{status:401});

  const {data:store,error:storeError} = await supabase.from("stores")
    .select("id,owner_user_id,status,name,description,settings,site_type,website_content,storefront_appearance").eq("id",storeId).maybeSingle();
  if (storeError || !store) return NextResponse.json({error:"Store not found or access denied."},{status:404});
  if (store.owner_user_id !== user.id) return NextResponse.json({error:"Only the store owner can publish this storefront."},{status:403});
  if (!user.email_confirmed_at) return NextResponse.json({error:"Verify your email address before publishing your store."},{status:403});

  const siteType = (store as typeof store & { site_type?: string }).site_type ?? "store";
  const websiteContent = (store as typeof store & { website_content?: Record<string, unknown> | null }).website_content;
  const nextStatus = store.status === "published" ? "draft" : "published";
  if (nextStatus === "published") {
    const {data:subscription,error:subscriptionError} = await supabase.from("store_subscriptions")
      .select("plan_code").eq("user_id",user.id).in("status",["active","trialing"])
      .order("created_at",{ascending:false}).limit(1).maybeSingle();
    if (subscriptionError || !subscription)
      return NextResponse.json({error:"An active plan is required to publish your store."},{status:403});
    const isFree = subscription.plan_code === "free";
    if (!store.name?.trim() || !store.description?.trim())
      return NextResponse.json({error:"Complete your store name and description before publishing."},{status:400});
    if (siteType !== "store") {
      const website = websiteContent && typeof websiteContent === "object" && !Array.isArray(websiteContent)
        ? websiteContent : {};
      if (!String(website.headline ?? "").trim() || !String(website.introduction ?? "").trim() || !String(website.services ?? "").trim()) {
        return NextResponse.json({error:"Add your website headline, introduction and services before publishing."},{status:400});
      }
      const appearance = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance)
        ? store.storefront_appearance as Record<string, unknown> : {};
      const contact = appearance.contact && typeof appearance.contact === "object" && !Array.isArray(appearance.contact)
        ? appearance.contact as Record<string, unknown> : {};
      if (![contact.email, contact.phone, contact.whatsapp].some(value => String(value ?? "").trim())) {
        return NextResponse.json({error:"Add a business email, phone number or WhatsApp contact before publishing."},{status:400});
      }
    } else {
    const {data:products,error:productsError} = await supabase.from("products")
      .select("id,name,price").eq("store_id",storeId).eq("status","published");
    if (productsError) return NextResponse.json({error:"We could not validate your published products."},{status:400});
    if (!products?.length) return NextResponse.json({error:"Publish at least one product before publishing your storefront."},{status:400});
    if (products.some(p=>!p.name?.trim() || !Number.isFinite(Number(p.price)) || Number(p.price)<0))
      return NextResponse.json({error:"Check your published products. Each needs a name and valid price."},{status:400});

    const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
      ? store.settings as Record<string, unknown> : {};
    const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping)
      ? settings.shipping as Record<string, unknown> : {};
    const deliveryReady = shipping.enabled === true &&
      (shipping.method === "free_shipping" || shipping.method === "quote" ||
        (shipping.method === "flat_rate" && Number.isFinite(Number(shipping.fee)) && Number(shipping.fee) >= 0));
    if (!deliveryReady) return NextResponse.json({error:"Configure and enable delivery before publishing your store."},{status:400});

    if (isFree) {
      const offline = settings.offline_payment && typeof settings.offline_payment === "object" && !Array.isArray(settings.offline_payment)
        ? settings.offline_payment as Record<string, unknown> : {};
      if (!String(offline.bank_name??"").trim() || !String(offline.account_name??"").trim() ||
          !/^[0-9]{5,24}$/.test(String(offline.account_number??"")) || !/^[0-9]{4,8}$/.test(String(offline.branch_code??""))) {
        return NextResponse.json({error:"Add complete EFT bank details (bank, account holder, 5–24 digit account number and 4–8 digit branch code) before publishing your Free store."},{status:400});
      }
    } else {
      const {data:connections,error:paymentError} = await supabase.from("payment_provider_connections")
        .select("status,public_config").eq("store_id",storeId);
      if (paymentError) return NextResponse.json({error:"We could not verify your payment gateway status."},{status:400});
      const live = (connections??[]).some(c=>c.status==="verified" &&
        (c.public_config as {environment?:string}|null)?.environment==="live");
      if (!live) return NextResponse.json({error:"Connect and verify a live payment gateway before publishing this paid-plan store."},{status:400});
    }
    }
  }
  const {error} = await supabase.from("stores").update({status:nextStatus}).eq("id",storeId);
  if (error) return NextResponse.json({error:"We could not update your storefront status."},{status:400});
  return NextResponse.json({success:true,status:nextStatus});
}
