import {createHmac,timingSafeEqual} from "node:crypto";
import {NextResponse} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
export const runtime="nodejs";
const API_PATH="/api/platform/owner-stores/v1";
function unauthorized(){return NextResponse.json({error:"Unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});}
export async function GET(request:Request){
 const secret=process.env.EKHAYA_OWNER_PORTAL_API_SECRET;if(!secret)return NextResponse.json({error:"Owner integration is not configured."},{status:503});
 const url=new URL(request.url),timestamp=request.headers.get("x-ekhaya-timestamp")??"",nonce=request.headers.get("x-ekhaya-nonce")??"",signature=request.headers.get("x-ekhaya-signature")??"";
 if(!/^\\d{10}$/.test(timestamp)||!/^[a-f0-9-]{32,64}$/i.test(nonce)||!/^[a-f0-9]{64}$/i.test(signature)||Math.abs(Date.now()/1000-Number(timestamp))>=300)return unauthorized();
 const expected=createHmac("sha256",secret).update(`${timestamp}.${nonce}.GET.${API_PATH}${url.search}`).digest(),supplied=Buffer.from(signature,"hex");
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return unauthorized();
 const page=Math.max(1,Number.parseInt(url.searchParams.get("page")??"1",10)||1),pageSize=Math.max(1,Math.min(100,Number.parseInt(url.searchParams.get("pageSize")??"25",10)||25));
 const status=url.searchParams.get("status")??"",q=(url.searchParams.get("q")??"").trim().slice(0,120);
 if(status&&!["draft","published","suspended","archived"].includes(status))return NextResponse.json({error:"Invalid store status."},{status:400});
 try{
  const admin=createAdminClient(),now=new Date();
  const cleanup=await admin.from("owner_portal_api_nonces").delete().lt("expires_at",now.toISOString());if(cleanup.error)throw cleanup.error;
  const used=await admin.from("owner_portal_api_nonces").insert({nonce,expires_at:new Date(now.getTime()+300000).toISOString()});if(used.error?.code==="23505")return unauthorized();if(used.error)throw used.error;
  let query=admin.from("stores").select("id,owner_user_id,name,slug,status,created_at",{count:"exact"}).order("created_at",{ascending:false});
  if(status)query=query.eq("status",status);if(q)query=query.ilike("name",`%${q.replace(/[%_,]/g," ")}%`);
  const result=await query.range((page-1)*pageSize,page*pageSize-1);if(result.error)throw result.error;
  const rows=result.data??[],storeIds=rows.map(s=>s.id),ownerIds=[...new Set(rows.map(s=>s.owner_user_id))];
  const [counts,domains,profiles]=await Promise.all([
   storeIds.length?admin.from("owner_portal_store_product_counts").select("store_id,product_count").in("store_id",storeIds):Promise.resolve({data:[],error:null}),
   storeIds.length?admin.from("store_domains").select("store_id,domain,verification_status,ssl_status").in("store_id",storeIds):Promise.resolve({data:[],error:null}),
   ownerIds.length?admin.from("profiles").select("id,full_name").in("id",ownerIds):Promise.resolve({data:[],error:null})
  ]);
  if(counts.error||domains.error||profiles.error)throw new Error("Store metadata unavailable");
  const productCount=new Map((counts.data??[]).map(x=>[x.store_id,x.product_count]));
  const profileNames=new Map((profiles.data??[]).map(x=>[x.id,x.full_name??"Merchant"]));
  const domainRows=new Map<string,Array<{domain:string;verificationStatus:string;sslStatus:string}>>();
  for(const d of domains.data??[]){const list=domainRows.get(d.store_id)??[];list.push({domain:d.domain,verificationStatus:d.verification_status,sslStatus:d.ssl_status});domainRows.set(d.store_id,list);}
  return NextResponse.json({product:"ekhaya-hub",schemaVersion:1,generatedAt:now.toISOString(),totalCount:result.count??0,page,pageSize,stores:rows.map(s=>({id:s.id,merchantId:s.owner_user_id,merchantName:profileNames.get(s.owner_user_id)??"Merchant",name:s.name,slug:s.slug,status:s.status,createdAt:s.created_at,productCount:productCount.get(s.id)??0,domains:domainRows.get(s.id)??[]}))},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Hub store directory is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});}
}
