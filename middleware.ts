import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const RESERVED_PREFIXES = ["/api", "/_next", "/dashboard", "/login", "/signup", "/auth"];
const CUSTOM_DOMAIN_STORES: Record<string, string> = {
  "inganathi.co.za": "inganathi-driving-academy",
  "www.inganathi.co.za": "inganathi-driving-academy",
};

export async function middleware(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host") || "";
  const host = request.headers.get("host") || "";
  const normalizeHost = (value: string) => value.split(",")[0].trim().split(":")[0].toLowerCase().replace(/\.$/, "");
  const hostName = normalizeHost(host);
  const forwardedHostname = normalizeHost(forwardedHost);
  // Prefer the actual request Host for known custom domains; proxies may forward the platform host.
  const knownCustomDomain = (value: string) => value === "inganathi.co.za" || value === "www.inganathi.co.za";
  const hostname = knownCustomDomain(hostName) ? hostName : (forwardedHostname || hostName);
  const platformHosts = (process.env.PLATFORM_HOSTNAMES || "digital.ekhayatech.co.za,ekhaya-digital-preview.onrender.com")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const isPlatformHost = hostname === "localhost" || hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app") || platformHosts.includes(hostname);
  const pathname = request.nextUrl.pathname;
  const isReserved = RESERVED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(prefix + "/"));
  const explicitStoreSlug = CUSTOM_DOMAIN_STORES[hostname];

  console.info("[domain-route-check]", JSON.stringify({
    host, forwardedHost, hostname, pathname, isPlatformHost, isReserved,
    explicitStoreSlug: explicitStoreSlug || null,
    destination: explicitStoreSlug && !isReserved ? `/s/${explicitStoreSlug}${pathname === "/" ? "" : pathname}` : "normal-route",
  }));

  if (pathname === "/api/contact" && (request.method === "OPTIONS" || request.method === "POST")) {
    return NextResponse.next();
  }

  if (explicitStoreSlug && !isReserved) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${explicitStoreSlug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url, {
      headers: {
        "x-ekhaya-domain-route": `store:${explicitStoreSlug}`,
        "x-ekhaya-domain-host": hostname,
      },
    });
  }

  if (!isPlatformHost && !isReserved && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_store_domain`, {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_domain: hostname }),
        // Domain mappings can be verified or changed; avoid serving stale resolver results.
        cache: "no-store",
      });
      if (response.ok) {
        const slug = await response.json() as string | null;
        if (typeof slug === "string" && slug.length > 0) {
          const url = request.nextUrl.clone();
          url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
          return NextResponse.rewrite(url, {
            headers: {
              "x-ekhaya-domain-route": `store:${slug}`,
              "x-ekhaya-domain-host": hostname,
            },
          });
        }
      }
    } catch {
      // A failed domain lookup must not break the platform's normal routes.
    }
  }

  const response = await updateSession(request);
  response.headers.set("x-ekhaya-domain-route", isPlatformHost ? "platform-host" : "lookup-miss-or-error");
  response.headers.set("x-ekhaya-domain-host", hostname || "unknown");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
