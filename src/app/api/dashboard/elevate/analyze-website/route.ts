import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 15;
type Finding={key:string;title:string;status:"good"|"warning"|"missing";evidence:string;recommendation:string;priority:"high"|"medium"|"low"};

function privateIp(ip:string){
 if(ip.includes(":")){
  const v=ip.toLowerCase();
  // Permit only globally routable IPv6 unicast; block mapped, transition,
  // documentation, loopback, link-local, ULA, multicast and unspecified ranges.
  if(v==="::"||v==="::1"||v.startsWith("::ffff:")||v.startsWith("::")||v.startsWith("fc")||v.startsWith("fd")||v.startsWith("fe8")||v.startsWith("fe9")||v.startsWith("fea")||v.startsWith("feb")||v.startsWith("ff")||v.startsWith("2002:")||v.startsWith("2001:db8:"))return true;
  const first=parseInt(v.split(":")[0]||"0",16);
  return first<0x2000||first>=0x4000;
 }
 const p=ip.split(".").map(Number);if(p.length!==4||p.some(n=>!Number.isInteger(n)||n<0||n>255))return true;
 const [a,b,c]=p;
 return a===0||a===10||a===127||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127)||(a===192&&b===0)||(a===192&&b===2)||(a===198&&(b===18||b===19||b===51))||(a===203&&b===0&&c===113)||a>=224;
}
async function publicUrl(raw:string){
 const u=new URL(raw);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("Enter a public website URL beginning with http:// or https://.");
 const host=u.hostname.toLowerCase().replace(/^\[|\]$/g,"").replace(/\.$/,"");
 if(!host||host==="localhost"||host.endsWith(".localhost")||host.endsWith(".local")||host.endsWith(".internal"))throw Error("That is not a public website address.");
 const ips=isIP(host)?[{address:host}]:await lookup(host,{all:true,verbatim:true});if(!ips.length||ips.some(x=>privateIp(x.address)))throw Error("The website host must resolve to a public internet address.");return u;
}
async function scanPage(raw:string){
 let u=await publicUrl(raw);
 for(let n=0;n<=4;n++){
  const r=await fetch(u,{redirect:"manual",signal:AbortSignal.timeout(9000),headers:{"user-agent":"EkhayaElevateWebsiteAudit/1.0","accept":"text/html,application/xhtml+xml"}});
  if([301,302,303,307,308].includes(r.status)){const loc=r.headers.get("location");if(!loc||n===4)throw Error("Too many redirects to safely scan this website.");u=await publicUrl(new URL(loc,u).toString());continue;}
  if(!r.ok)throw Error("Website returned HTTP "+r.status+". We couldn't inspect the page.");
  const type=r.headers.get("content-type")||"";if(!type.includes("text/html")&&!type.includes("application/xhtml+xml"))throw Error("This URL did not return a readable HTML page.");
  const reader=r.body?.getReader();if(!reader)throw Error("Website returned an empty response.");const chunks:Uint8Array[]=[];let size=0;
  while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>1000000){await reader.cancel();throw Error("Page exceeds our 1 MB scan limit. Try a lighter page.");}chunks.push(x.value);}
  return {html:new TextDecoder().decode(Buffer.concat(chunks)),url:u.toString(),status:r.status};
 }
 throw Error("Unable to safely follow redirects.");
}
function txt(h:string){return h.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<noscript[\s\S]*?<\/noscript>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/\s+/g," ").trim();}
function match(h:string,p:RegExp){return h.match(p)?.[1]?.trim()||"";}
function count(h:string,p:RegExp){return [...h.matchAll(p)].length;}
function buildReport(h:string,url:string,status:number){
 const title=match(h,/<title[^>]*>([\s\S]*?)<\/title>/i);
 const desc=match(h,/<meta[^>]+name\s*=\s*["']description["'][^>]+content\s*=\s*["']([^"']*)["']/i)||match(h,/<meta[^>]+content\s*=\s*["']([^"']*)["'][^>]+name\s*=\s*["']description["']/i);
 const h1=count(h,/<h1\b[^>]*>/gi),imgs=count(h,/<img\b[^>]*>/gi),alt=count(h,/<img\b(?=[^>]*\balt\s*=\s*["'][^"']+["'])[^>]*>/gi),viewport=/<meta[^>]+name\s*=\s*["']viewport["']/i.test(h);
 const og=/<meta[^>]+property\s*=\s*["']og:title["']/i.test(h)&&/<meta[^>]+property\s*=\s*["']og:description["']/i.test(h),schema=/<script[^>]+type\s*=\s*["']application\/ld\+json["']/i.test(h);
 const noindex=/<meta[^>]+name\s*=\s*["']robots["'][^>]+content\s*=\s*["'][^"']*noindex/i.test(h),body=txt(h),links=count(h,/<a\b[^>]*href\s*=\s*["'][^"']+["']/gi);
 const cta=/\b(book|buy now|shop now|contact us|get a quote|call now|whatsapp|enquire|register|order now|learn more)\b/i.test(body),contact=/mailto:|tel:|whatsapp\.com|wa\.me\//i.test(h);
 const f:Finding[]=[
 {key:"https",title:"HTTPS security",status:url.startsWith("https://")?"good":"warning",evidence:url.startsWith("https://")?"Page served over HTTPS.":"Page URL is not HTTPS.",recommendation:url.startsWith("https://")?"Keep SSL active and redirect HTTP to HTTPS.":"Install SSL and redirect all HTTP traffic to HTTPS.",priority:"high"},
 {key:"title",title:"Page title",status:title.length>=15&&title.length<=65?"good":title?"warning":"missing",evidence:title?"Detected title (“"+title.slice(0,130)+"”), "+title.length+" characters.":"No HTML title found.",recommendation:title?"Make the title unique, concise and descriptive of the main offer; length is a guide, not a Google rule.":"Add a unique page title describing the business and main service or product.",priority:"high"},
 {key:"description",title:"Search result description",status:desc.length>=70&&desc.length<=170?"good":desc?"warning":"missing",evidence:desc?"Detected meta description (“"+desc.slice(0,160)+"”).":"No standard meta description found.",recommendation:desc?"Make the summary specific and useful to a prospective customer; search engines may rewrite snippets.":"Add a useful page summary that explains your offer and encourages the right customer to click.",priority:"medium"},
 {key:"h1",title:"Main page heading",status:h1===1?"good":h1===0?"missing":"warning",evidence:h1+" H1 heading(s) detected.",recommendation:h1===0?"Add a clear main heading explaining what the page offers.":h1>1?"Review the heading hierarchy; multiple H1s are not automatically a ranking penalty.":"Make the main heading specific to your service, product or customer need.",priority:"high"},
 {key:"mobile",title:"Mobile viewport",status:viewport?"good":"warning",evidence:viewport?"Viewport meta tag present.":"No viewport meta tag detected.",recommendation:viewport?"Test page layout, forms and buttons on real mobile screens; this tag alone doesn't prove mobile friendliness.":"Add a responsive viewport tag and test the website on mobile.",priority:"high"},
 {key:"images",title:"Image alt text",status:imgs===0||alt===imgs?"good":"warning",evidence:alt+" of "+imgs+" images have non-empty alt attributes.",recommendation:alt<imgs?"Add meaningful alt text to informative images and empty alt text to decorative images.":"Review alt descriptions for accuracy and accessibility.",priority:"medium"},
 {key:"social",title:"Social sharing preview",status:og?"good":"warning",evidence:og?"Open Graph title and description found.":"Open Graph title and description not both found.",recommendation:og?"Check how the page preview appears when shared.":"Add Open Graph title, description and image tags for better shared-link previews.",priority:"medium"},
 {key:"schema",title:"Structured data",status:schema?"good":"warning",evidence:schema?"JSON-LD block detected; validity not checked.":"No JSON-LD structured data detected.",recommendation:schema?"Validate structured data and ensure it matches visible page content.":"Consider accurate Schema.org business, product or service data; it does not guarantee rich results.",priority:"low"},
 {key:"contact",title:"Contact path",status:contact?"good":"warning",evidence:contact?"Phone, email or WhatsApp link detected.":"No phone, email or WhatsApp link detected.",recommendation:contact?"Make sure contact details are current and easy to find on mobile.":"Add a visible phone, WhatsApp, email or working enquiry form.",priority:"high"},
 {key:"cta",title:"Customer call to action",status:cta?"good":"warning",evidence:cta?"Booking, buying, contact or enquiry language detected.":"No common customer action prompt detected in text.",recommendation:cta?"Make the main action prominent and test its link or form.":"Add a clear primary action such as Book, Request a quote, WhatsApp or Shop.",priority:"high"},
 {key:"content",title:"Visible page content",status:body.length>=250?"good":body.length>=80?"warning":"missing",evidence:body.length+" visible text characters extracted.",recommendation:body.length<250?"Explain your offer, who it helps, service area, trust points and next steps clearly.":"Check that visitors can quickly understand what you offer, who it serves and why they should trust you.",priority:"medium"},
 {key:"navigation",title:"Page navigation",status:links>=3?"good":"warning",evidence:links+" HTML links detected.",recommendation:links<3?"Add clear links to services/products, about, contact and key customer actions.":"Make important pages and customer journeys easy to find.",priority:"low"},
 {key:"indexing",title:"Noindex directive",status:noindex?"warning":"good",evidence:noindex?"A robots meta tag appears to include noindex.":"No HTML noindex directive detected; this does not prove search indexing.",recommendation:noindex?"Confirm noindex is intentional for a public marketing page.":"Use Search Console and robots.txt to confirm crawl and index status; this scan cannot verify it.",priority:"high"}];
 const score=Math.round(f.reduce((s,x)=>s+(x.status==="good"?1:x.status==="warning"?.5:0),0)/f.length*100);
 const rec=f.filter(x=>x.status!=="good").sort((a,b)=>({high:0,medium:1,low:2}[a.priority]-({high:0,medium:1,low:2}[b.priority])));
 return {url,status,scannedAt:new Date().toISOString(),score,summary:f.filter(x=>x.status==="good").length+" checks positive, "+f.filter(x=>x.status==="warning").length+" need review, "+f.filter(x=>x.status==="missing").length+" appear missing.",findings:f,recommendations:rec,limits:["This is a single-page HTML scan; JavaScript-rendered content and other pages may be missed.","It does not measure Google rankings, search traffic, conversion rate, competitors, backlinks, Core Web Vitals or sales.","Findings and suggestions are not guarantees of marketing results."]};
}
export async function POST(req:Request){
 try{
  const supabase=(await createClient()) as any,{data:auth}=await supabase.auth.getUser();if(!auth.user)return NextResponse.json({error:"Please sign in to use Elevate Marketing Intelligence."},{status:401});
  const body=await req.json(),storeId=typeof body.storeId==="string"?body.storeId:"",websiteUrl=typeof body.websiteUrl==="string"?body.websiteUrl.trim():"";
  if(!storeId||!websiteUrl||websiteUrl.length>2048)return NextResponse.json({error:"Choose a business and enter a valid website URL."},{status:400});
  const {data:store,error}=await supabase.from("stores").select("id").eq("id",storeId).eq("owner_user_id",auth.user.id).maybeSingle();if(error||!store)return NextResponse.json({error:"We couldn't confirm this store belongs to your account."},{status:403});
  const scanned=await scanPage(websiteUrl),report=buildReport(scanned.html,scanned.url,scanned.status);
  const {error:saveError}=await supabase.from("elevate_site_audits").insert({store_id:storeId,owner_user_id:auth.user.id,website_url:scanned.url,score:report.score,report});
  if(saveError)return NextResponse.json({error:"Scan finished but report could not be saved. Confirm the Elevate audit migration is applied."},{status:500});
  return NextResponse.json({report});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Website scan could not be completed."},{status:400});}
}
