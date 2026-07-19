import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fibonacci Retracement MTF/LOG",
  description:
    "Multi-timeframe / logarithmic Fibonacci retracement forex indicator preview.",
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
