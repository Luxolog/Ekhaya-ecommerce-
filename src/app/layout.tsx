import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./industry-themes.css";
import "./inganathi-homepage.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "")
    .split(",")[0].trim().toLowerCase().split(":")[0].replace(/\.$/, "");
  const isInganathiCustomDomain = host === "inganathi.co.za" || host === "www.inganathi.co.za";

  return isInganathiCustomDomain
    ? {
        title: "Inganathi Driving Academy | Learner’s Licence & Driving Lessons Support",
        description: "We develop responsible drivers who value and protect lives. Learner’s licence support, driving lessons and road safety education.",
        icons: { icon: "/inganathi-logo.svg" },
      }
    : {
        title: "Ekhaya Digital | Your business deserves a home.",
        description: "Build, manage and grow your business with Ekhaya Digital.",
        icons: { icon: "/icon.svg" },
      };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "")
    .split(",")[0].trim().toLowerCase().split(":")[0].replace(/\.$/, "");
  const isInganathiCustomDomain = host === "inganathi.co.za" || host === "www.inganathi.co.za";

  return (
    <html lang="en-ZA">
      <body>{children}{isInganathiCustomDomain ? null : <AnalyticsTracker />}</body>
    </html>
  );
}
