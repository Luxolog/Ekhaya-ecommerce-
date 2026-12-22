import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { headers } from "next/headers";

const inganathiIcon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='32' fill='%230b0d12'/%3E%3Ccircle cx='32' cy='32' r='29' fill='none' stroke='%23c8a84e' stroke-width='2'/%3E%3Ctext x='32' y='43' text-anchor='middle' font-family='Georgia,serif' font-size='38' fill='%23fff'%3EI%3C/text%3E%3C/svg%3E";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "").split(",")[0].trim().toLowerCase().split(":")[0];
  const isInganathiCustomDomain = host === "inganathi.co.za" || host === "www.inganathi.co.za";

  if (isInganathiCustomDomain) {
    return {
      title: "Inganathi Driving Academy | Your Journey Starts Here",
      description: "Inganathi Driving Academy offers learner licence preparation, driving lessons and learner support.",
      icons: { icon: inganathiIcon },
    };
  }

  return {
    title: "Ekhaya Digital | Your business deserves a home.",
    description: "Build, manage and grow your business with Ekhaya Digital.",
    icons: { icon: "/icon.svg" },
  };
}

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
