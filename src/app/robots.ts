import type { MetadataRoute } from "next";

const ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: ["/s/"],
      disallow: ["/dashboard/", "/api/", "/login", "/signup", "/forgot-password"],
    }],
    sitemap: ORIGIN + "/sitemap.xml",
    host: ORIGIN,
  };
}
