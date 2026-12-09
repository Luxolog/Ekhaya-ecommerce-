import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function readJson(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const length = Number(request.headers.get("content-length") || "0");
  if (type !== "application/json" || length > 16384 || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > 16384) { await reader.cancel(); return null; }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes)); }
  catch { return null; }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({error:"Invalid enquiry details."},{status:400});
  const value = body as Record<string,unknown>;
  const storeSlug = typeof value.storeSlug === "string" ? value.storeSlug.trim() : "";
  const customer = value.customer;
  const items = value.items;
  const message = typeof value.message === "string" ? value.message.slice(0,1000) : "";
  if (!/^[a-z0-9-]{1,100}$/i.test(storeSlug) || !customer || typeof customer !== "object" ||
    Array.isArray(customer) || !Array.isArray(items) || items.length < 1 || items.length > 50)
    return NextResponse.json({error:"Please check your enquiry details."},{status:400});
  const c = customer as Record<string,unknown>;
  const safeCustomer = {
    first_name: typeof c.first_name === "string" ? c.first_name.slice(0,80).trim() : "",
    last_name: typeof c.last_name === "string" ? c.last_name.slice(0,80).trim() : "",
    email: typeof c.email === "string" ? c.email.slice(0,254).trim().toLowerCase() : "",
    phone: typeof c.phone === "string" ? c.phone.slice(0,40).trim() : ""
  };
  const safeItems = items.map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const row = item as Record<string,unknown>;
    return {product_id:typeof row.productId === "string" ? row.productId : "",
      quantity:typeof row.quantity === "number" && Number.isInteger(row.quantity) ? row.quantity : 0};
  });
  if (!safeCustomer.first_name || !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(safeCustomer.email) ||
    safeItems.some(item => !item || !/^[0-9a-f-]{36}$/i.test(item.product_id) || item.quantity < 1 || item.quantity > 99))
    return NextResponse.json({error:"Enter your name, a valid email and valid product quantities."},{status:400});

  const supabase = await createClient();
  const {data,error} = await supabase.rpc("submit_storefront_enquiry",{
    p_store_slug:storeSlug,p_customer:safeCustomer,p_items:safeItems,p_message:message
  });
  if (error) {
    if (error.message.includes("Too many enquiries")) {
      return NextResponse.json({error:"Too many enquiries were submitted from this email address. Please try again in 15 minutes."},{status:429});
    }
    return NextResponse.json({error:"We could not submit your enquiry. Please check your details and try again."},{status:400});
  }
  const row = Array.isArray(data) ? data[0] : null;
  if (!row?.enquiry_id) return NextResponse.json({error:"We could not confirm your enquiry."},{status:500});
  return NextResponse.json({success:true,enquiryId:row.enquiry_id},{headers:{"Cache-Control":"no-store, private"}});
}
