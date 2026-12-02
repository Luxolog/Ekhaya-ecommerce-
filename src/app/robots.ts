import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const origin = (process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/s/"], disallow: ["/dashboard/", "/api/", "/login", "/signup"] }],
    sitemap: origin + "/sitemap.xml",
    host: origin,
  };
}
