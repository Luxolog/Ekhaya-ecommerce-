import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
function encode(value: string) {
  return encodeURIComponent(value).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function ipv4ToInt(ip: string): number | null {
  const p = ip.split(".");
  if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || Number(x) > 255)) return null;
  return p.reduce((n,x) => (n * 256 + Number(x)) >>> 0, 0) >>> 0;
}
function inCidr(ip: string, cidr: string) {
  const [net,bitsText] = cidr.split("/");
  const a = ipv4ToInt(ip), b = ipv4ToInt(net), bits = Number(bitsText);
  if (a === null || b === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (a & mask) === (b & mask);
}
function trustedSource(request: Request, sandbox: boolean) {
  if (sandbox) return true;
  const ip = request.headers.get("x-real-ip")?.trim() || "";
  return ["197.97.145.144/28","41.74.179.192/27","102.216.36.0/28","102.216.36.128/28","144.126.193.139/32"].some(c => inCidr(ip,c));
}
function safeEqual(a: string,b: string) {
  const x=Buffer.from(a.toLowerCase()), y=Buffer.from(b.toLowerCase());
  return x.length===y.length && timingSafeEqual(x,y);
}
export async function POST(request: Request) {
  try {
    const params = new URLSearchParams(await request.text());
    const data: Record<string,string> = {};
    for (const [k,v] of params.entries()) data[k]=v;
    const signature = data.signature || "";
    const paymentId = data.custom_str1 || "";
    if (!signature || !paymentId || !data.m_payment_id || !data.pf_payment_id || !data.merchant_id || !data.amount_gross || !data.payment_status) return new NextResponse("Missing ITN fields",{status:400});

    const merchantId = process.env.PAYFAST_MERCHANT_ID || "";
    const passphrase = process.env.PAYFAST_PASSPHRASE || "";
    const sandbox = process.env.PAYFAST_ENVIRONMENT !== "live";
    if (!merchantId || data.merchant_id !== merchantId) return new NextResponse("Merchant mismatch",{status:400});
    if (!trustedSource(request,sandbox)) return new NextResponse("Untrusted notification source",{status:403});

    const unsigned = [...params.entries()].filter(([k]) => k !== "signature").map(([k,v]) => `${k}=${encode(v)}`).join("&");
    const expected = createHash("md5").update(passphrase ? `${unsigned}&passphrase=${encode(passphrase)}` : unsigned).digest("hex");
    if (!safeEqual(signature,expected)) return new NextResponse("Invalid ITN signature",{status:400});

    const host = sandbox ? "sandbox.payfast.co.za" : "www.payfast.co.za";
    const validation = await fetch(`https://${host}/eng/query/validate`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:unsigned,cache:"no-store"});
    if (!validation.ok || (await validation.text()).trim() !== "VALID") return new NextResponse("PayFast server validation failed",{status:400});

    const admin = createAdminClient();
    const {data:payment,error} = await admin.from("platform_subscription_payments").select("id,merchant_payment_id,amount,status").eq("id",paymentId).eq("provider","payfast").maybeSingle();
    if (error || !payment || payment.merchant_payment_id !== data.m_payment_id) return new NextResponse("Unknown payment reference",{status:404});
    const amount = Number(data.amount_gross);
    if (!Number.isFinite(amount) || Math.abs(amount-Number(payment.amount)) > 0.01) return new NextResponse("Payment amount mismatch",{status:400});

    if (data.payment_status === "FAILED" || data.payment_status === "CANCELLED") {
      const {data:failed,error:failError}=await admin.rpc("fail_platform_subscription_payfast",{p_payment_id:payment.id,p_payload:data});
      if (failError || failed !== true) return new NextResponse("Failed payment could not be recorded",{status:409});
      return new NextResponse("OK",{status:200});
    }
    if (data.payment_status !== "COMPLETE") return new NextResponse("Unsupported payment status",{status:400});
    const {data:confirmed,error:confirmError}=await admin.rpc("confirm_platform_subscription_payfast",{
      p_payment_id:payment.id,p_provider_transaction_id:data.pf_payment_id,p_amount:amount,p_payload:data
    });
    if (confirmError || confirmed !== true) return new NextResponse("Payment could not be confirmed",{status:409});
    return new NextResponse("OK",{status:200});
  } catch (error) {
    console.error("Platform PayFast ITN failed",error);
    return new NextResponse("ITN processing failed",{status:500});
  }
}
