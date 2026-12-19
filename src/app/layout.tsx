import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";\nimport "./luxolo/luxolo.css";\nimport LuxoloAssistant from "@/components/LuxoloAssistant";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Ekhaya Hub | Your business deserves a home.",
  description: "Build, manage and grow your business with Ekhaya Hub.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<LuxoloAssistant /><AnalyticsTracker /></body>
    </html>
  );
}