import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "MW-AeroFusion-Net | Spatiotemporal AI Forecasting Platform",
  description: "Explainable spatiotemporal AI platform for forecasting PM2.5 air pollution across India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="antialiased min-h-screen bg-[#050816] text-slate-100 select-none">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
