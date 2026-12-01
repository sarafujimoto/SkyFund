import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Points Trip Planner",
  description: "Plan round trips paid with credit card points.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 antialiased">{children}</body>
    </html>
  );
}
