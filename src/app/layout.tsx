import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import "./inganathi-homepage.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Ekhaya Digital | Your Own Online Store",
  description: "Create and manage your own online store with Ekhaya Digital.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<AnalyticsTracker /></body>
    </html>
  );
}
