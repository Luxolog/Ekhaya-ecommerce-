import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Ekhaya Digital | Websites and online stores for growing businesses",
  description: "Create your business website or online store, manage products and orders, and grow with Ekhaya Digital.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<AnalyticsTracker /></body>
    </html>
  );
}