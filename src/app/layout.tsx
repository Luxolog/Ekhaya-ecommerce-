import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import SessionIdleGuard from "@/components/SessionIdleGuard";

export const metadata: Metadata = {
  title: "Ekhaya Hub | Your business deserves a home.",
  description: "Build, manage and grow your business with Ekhaya Hub.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<AnalyticsTracker /><SessionIdleGuard /></body>
    </html>
  );
}