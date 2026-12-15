import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type GeocodeResult={lat:string;lon:string;display_name:string};
async function geocode(address:string):Promise<GeocodeResult|null>{
  const url=new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format","jsonv2");url.searchParams.set("limit","1");url.searchParams.set("countrycodes","za");url.searchParams.set("q",address);
  const response=await fetch(url,{headers:{"User-Agent":"EkhayaHub-Pilot/1.0 (booking travel estimate)","Accept-Language":"en"},cache:"no-store"});
  if(!response.ok)throw new Error("Address lookup is temporarily unavailable.");
  const rows=await response.json() as GeocodeResult[];
  return rows[0]??null;
}

export async function POST(request:Request){
  const body=await request.json().catch(()=>null) as {storeSlug?:string;customerAddress?:string}|null;
  const storeSlug=body?.storeSlug?.trim().toLowerCase();
  const customerAddress=body?.customerAddress?.trim();
  if(!storeSlug||!/^[a-z0-9-]{2,80}$/.test(storeSlug)||!customerAddress||customerAddress.length<8||customerAddress.length>300)
    return NextResponse.json({error:"Enter a valid customer address."},{status:400});

  const db=await createClient();
  const {data,error}=await (db as any).rpc("get_public_service_booking_origin",{p_store_slug:storeSlug});
  if(error||!data?.enabled||!data?.origin_address)
    return NextResponse.json({error:"This business has not enabled travel-to-customer bookings or saved its office address."},{status:409});

  try{
    const [origin,destination]=await Promise.all([geocode(data.origin_address),geocode(customerAddress)]);
    if(!origin||!destination)return NextResponse.json({error:"We could not locate one of these addresses. Please add a suburb, city and street details."},{status:422});
    const routeUrl=`https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=false&alternatives=false&steps=false`;
    const routeResponse=await fetch(routeUrl,{headers:{"User-Agent":"EkhayaHub-Pilot/1.0"},cache:"no-store"});
    if(!routeResponse.ok)throw new Error("Driving route service is temporarily unavailable.");
    const route=await routeResponse.json() as {code:string;routes?:{distance:number;duration:number}[]};
    const best=route.routes?.[0];
    if(route.code!=="Ok"||!best)return NextResponse.json({error:"A driving route could not be calculated for these addresses."},{status:422});
    const driveMinutes=Math.max(1,Math.ceil(best.duration/60));
    return NextResponse.json({
      originAddress:data.origin_address,
      customerAddress:destination.display_name,
      distanceKm:Math.round((best.distance/1000)*10)/10,
      driveMinutes,
      bufferMinutes:15,
      estimatedTravelMinutes:driveMinutes+15,
      provider:"OpenStreetMap / OSRM",
      estimateNotice:"Route and time are estimates from mapped roads, not live traffic. A fixed 15-minute allowance is added."
    });
  }catch(error){
    return NextResponse.json({error:error instanceof Error?error.message:"Unable to calculate the driving estimate."},{status:503});
  }
}
