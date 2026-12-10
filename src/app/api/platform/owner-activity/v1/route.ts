import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/api/platform/owner-activity/v1";
const categories = ["merchant","store","product","domain","subscription","customer"] as const;

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const secret = process.env.EKHAYA_OWNER_PORTAL_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });
  const url = new URL(request.url);
  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  if (!/^\\d{10}$/.test(timestamp) || !/^[a-f0-9-]{32,64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) return unauthorized();
  if (Math.abs(Date.now()/1000 - Number(timestamp)) >= 300) return unauthorized();
  const canonicalPath = `${API_PATH}${url.search}`;
  const expected = createHmac("sha256",secret).update(`${timestamp}.${nonce}.GET.${canonicalPath}`).digest();
  const supplied = Buffer.from(signature,"hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied,expected)) return unauthorized();

  const page = Math.max(1,Math.min(1_000_000,Number.parseInt(url.searchParams.get("page") ?? "1",10)||1));
  const pageSize = Math.max(1,Math.min(100,Number.parseInt(url.searchParams.get("pageSize") ?? "25",10)||25));
  const category = url.searchParams.get("category") ?? "";
  const outcome = url.searchParams.get("outcome") ?? "";
  const merchantId = url.searchParams.get("merchantId") ?? "";
  const storeId = url.searchParams.get("storeId") ?? "";
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const q = (url.searchParams.get("q") ?? "").trim().slice(0,120);
  if (category && !categories.includes(category as typeof categories[number])) return NextResponse.json({error:"Invalid category filter."},{status:400});
  if (outcome && !["success","failure"].includes(outcome)) return NextResponse.json({error:"Invalid outcome filter."},{status:400});
  if (merchantId && !/^[0-9a-f-]{36}$/i.test(merchantId)) return NextResponse.json({error:"Invalid merchant ID."},{status:400});
  if (storeId && !/^[0-9a-f-]{36}$/i.test(storeId)) return NextResponse.json({error:"Invalid store ID."},{status:400});
  if ((from && !/^\\d{4}-\\d{2}-\\d{2}$/.test(from)) || (to && !/^\\d{4}-\\d{2}-\\d{2}$/.test(to)) || (from && to && from>to)) return NextResponse.json({error:"Invalid date range."},{status:400});

  try {
    const admin = createAdminClient();
    const now = new Date();
    const cleanup = await admin.from("owner_portal_api_nonces").delete().lt("expires_at",now.toISOString());
    if (cleanup.error) throw cleanup.error;
    const nonceUse = await admin.from("owner_portal_api_nonces").insert({nonce,expires_at:new Date(now.getTime()+5*60_000).toISOString()});
    if (nonceUse.error?.code === "23505") return unauthorized();
    if (nonceUse.error) throw nonceUse.error;

    let query = admin.from("owner_portal_activity_events")
      .select("id,event_type,event_category,actor_type,actor_id,merchant_id,store_id,target_type,target_id,description,outcome,correlation_id,safe_metadata,created_at",{count:"exact"})
      .order("created_at",{ascending:false})
      .range((page-1)*pageSize,page*pageSize-1);
    if(category) query=query.eq("event_category",category);
    if(outcome) query=query.eq("outcome",outcome);
    if(merchantId) query=query.eq("merchant_id",merchantId);
    if(storeId) query=query.eq("store_id",storeId);
    if(from) query=query.gte("created_at",new Date(from+"T00:00:00+02:00").toISOString());
    if(to) query=query.lt("created_at",new Date(new Date(to+"T00:00:00+02:00").getTime()+86400000).toISOString());
    if(q) query=query.or(`description.ilike.%${q.replace(/[%,()]/g," ")}%,event_type.ilike.%${q.replace(/[%,()]/g," ")}%`);
    const [feed,today,week,registrations,published,domainEvents,subscriptionEvents,failed] = await Promise.all([
      query,
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).gte("created_at",new Date(new Date().toLocaleString("en-US",{timeZone:"Africa/Johannesburg"})).setHours(0,0,0,0) ? new Date(new Date().toLocaleString("en-US",{timeZone:"Africa/Johannesburg"})).setHours(0,0,0,0).toISOString() : now.toISOString()),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).gte("created_at",new Date(now.getTime()-7*86400000).toISOString()),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).eq("event_type","merchant.registered"),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).eq("event_type","store.published"),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).eq("event_category","domain"),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).eq("event_category","subscription"),
      admin.from("owner_portal_activity_events").select("id",{count:"exact",head:true}).eq("outcome","failure")
    ]);
    if([feed,today,week,registrations,published,domainEvents,subscriptionEvents,failed].some(result=>result.error)) throw new Error("Activity query failed");
    const events=feed.data??[];
    const merchantIds=[...new Set(events.map(event=>event.merchant_id).filter(Boolean))] as string[];
    const storeIds=[...new Set(events.map(event=>event.store_id).filter(Boolean))] as string[];
    const [profiles,stores]=await Promise.all([
      merchantIds.length?admin.from("profiles").select("id,full_name").in("id",merchantIds):Promise.resolve({data:[],error:null}),
      storeIds.length?admin.from("stores").select("id,name").in("id",storeIds):Promise.resolve({data:[],error:null})
    ]);
    if(profiles.error||stores.error) throw new Error("Activity labels unavailable");
    const merchantNames=new Map((profiles.data??[]).map(profile=>[profile.id,profile.full_name||"Merchant"]));
    const storeNames=new Map((stores.data??[]).map(store=>[store.id,store.name]));
    return NextResponse.json({
      product:"ekhaya-hub",schemaVersion:1,generatedAt:now.toISOString(),
      totalCount:feed.count??0,page,pageSize,
      metrics:{today:today.count??0,thisWeek:week.count??0,merchantRegistrations:registrations.count??0,storePublishing:published.count??0,domainEvents:domainEvents.count??0,subscriptionEvents:subscriptionEvents.count??0,failedOperations:failed.count??0},
      events:events.map(event=>({...event,merchantName:event.merchant_id?merchantNames.get(event.merchant_id)??"Merchant":"—",storeName:event.store_id?storeNames.get(event.store_id)??"Store":"—"}))
    },{headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({error:"Hub activity feed is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
