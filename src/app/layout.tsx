import type { Metadata } from "next";
import { SiteAnalytics } from "./analytics";
import "./globals.css";
import "./industry-themes.css";

export const metadata: Metadata = {
  title: "Ekhaya Hub | Your business deserves a home.",
  description: "Build, manage and grow your business with Ekhaya Hub.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<SiteAnalytics /></body>
    </html>
  );
}