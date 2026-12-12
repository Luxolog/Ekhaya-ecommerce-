"use client";

import { Analytics } from "@vercel/analytics/next";

export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const path = new URL(event.url, "https://ekhaya-hub.vercel.app").pathname;
        if (path.startsWith("/api/") || path === "/login" || path.startsWith("/login/") || path === "/register" || path.startsWith("/register/") || path.startsWith("/dashboard") || path.startsWith("/owner")) return null;
        return event;
      }}
    />
  );
}
