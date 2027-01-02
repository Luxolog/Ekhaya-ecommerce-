import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { headers } from "next/headers";

function isInganathiHost(host: string) {
  return host === "inganathi.co.za" || host === "www.inganathi.co.za";
}

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "")
    .split(",")[0].trim().toLowerCase().split(":")[0];

  if (isInganathiHost(host) || host === "inganathi-new-ui-staging.onrender.com") {
    return {
      metadataBase: new URL(host === "inganathi.co.za" || host === "www.inganathi.co.za"
        ? `https://${host}`
        : "https://inganathi-new-ui-staging.onrender.com"),
      title: "Inganathi Driving Academy | Driving Lessons & Learner Support",
      description: "Driving lessons, learner support and road-safety education with Inganathi Driving Academy.",
      icons: {
        icon: [{ url: "/inganathi-favicon.svg", type: "image/svg+xml" }],
        shortcut: ["/inganathi-favicon.svg"],
        apple: ["/inganathi-favicon.svg"],
      },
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
  const host = (requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "")
    .split(",")[0].trim().toLowerCase().split(":")[0];
  const isInganathiCustomDomain = isInganathiHost(host);
  return (
    <html lang="en-ZA">
      <body>{children}{isInganathiCustomDomain ? null : <AnalyticsTracker />}</body>
    </html>
  );
}
