import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { headers } from "next/headers";

export const metadata: Metadata = {
  title: "Ekhaya Digital | Your business deserves a home.",
  description: "Build, manage and grow your business with Ekhaya Digital.",
  icons: { icon: "/icon.svg" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "").split(",")[0].trim().toLowerCase().split(":")[0];
  const isInganathiCustomDomain = host === "inganathi.co.za" || host === "www.inganathi.co.za";
  return (
    <html lang="en-ZA">
      <body>{children}{isInganathiCustomDomain ? null : <AnalyticsTracker />}</body>
    </html>
  );
}