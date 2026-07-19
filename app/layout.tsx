import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fibonacci Retracement MTF/LOG — Forex Indicator Preview",
  description:
    "Interactive preview of a multi-timeframe Fibonacci Retracement indicator with linear/logarithmic scaling, built for the browser.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
