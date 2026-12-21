import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Ekhaya Digital | One platform for your business.",
  description: "One Ekhaya identity, two journeys: build your online store or grow your visibility with Elevate.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<AnalyticsTracker /></body>
    </html>
  );
}