import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function POST(request:NextRequest,{params}:{params:Promise<{storeId:string}>}){
 try{const {storeId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const body=await request.json();const businessType=String(body.businessType??"");const industry=String(body.industry??"");const siteName=String(body.siteName??"").trim();
 if(!["website","online_shop","website_shop"].includes(businessType)||!["general","driving_school","cleaning","beauty","restaurant","professional_services","retail","education","insurance","household"].includes(industry)||siteName.length<1||siteName.length>80)return NextResponse.json({error:"Please provide a valid business type, industry and website name."},{status:400});
 const {data:store}=await supabase.from("stores").select("id,owner_user_id,settings").eq("id",storeId).maybeSingle();if(!store||store.owner_user_id!==user.id)return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const clean=(value:unknown,max:number)=>String(value??"").trim().slice(0,max);const logoUrl=clean(body.logoUrl,500);if(logoUrl&&!/^https?:\\/\\//i.test(logoUrl))return NextResponse.json({error:"Logo URL must use HTTP or HTTPS."},{status:400});const hex=(value:unknown,fallback:string)=>/^#[0-9a-fA-F]{6}$/.test(String(value??""))?String(value):fallback;
 const pages=Array.isArray(body.pages)?body.pages.slice(0,20).map((p:Record<string,unknown>)=>({title:clean(p.title,80),slug:clean(p.slug,60).toLowerCase().replace(/[^a-z0-9-]/g,"-"),content:clean(p.content,4000)})):[];
 const sections=Array.isArray(body.sections)?body.sections.slice(0,20).map((s:Record<string,unknown>)=>({type:["hero","text","services","products","contact","gallery"].includes(String(s.type))?String(s.type):"text",heading:clean(s.heading,120),content:clean(s.content,4000)})):[];
 const website={businessType,industry,siteName,tagline:clean(body.tagline,140),description:clean(body.description,3000),logoUrl,primaryColor:hex(body.primaryColor,"#1b1b1b"),accentColor:hex(body.accentColor,"#c59b53"),contactEmail:clean(body.contactEmail,254),contactPhone:clean(body.contactPhone,40),pages,sections};
 const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
 const {error}=await supabase.from("stores").update({settings:{...settings,website}}).eq("id",storeId).eq("owner_user_id",user.id);if(error)throw error;
 return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Unable to save website configuration."},{status:500});}
}
