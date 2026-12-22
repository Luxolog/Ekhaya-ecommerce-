import type { Metadata } from "next";
import "./globals.css";
import "./industry-themes.css";
import "./inganathi-homepage.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Inganathi Driving Academy | Learner’s Licence & Driving Lessons Support",
  description: "We develop responsible drivers who value and protect lives. Learner’s licence support, driving lessons and road safety education.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>{children}<AnalyticsTracker /></body>
    </html>
  );
}
