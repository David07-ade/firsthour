import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font", display: "swap" });

export const metadata: Metadata = {
  title: "FirstHour: your first line of defence when money goes wrong",
  description: "One place to verify payments, respond to scams, recover from mistakes and protect your business. Built for Nigerian shops, traders and families.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:4330"),
  openGraph: { title: "FirstHour: first aid when money goes wrong", description: "Check a credit alert before you release goods. Recover a wrong transfer or a scam, step by step.", images: ["/og.png"] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};
export const viewport: Viewport = { themeColor: "#FFC21A", width: "device-width", initialScale: 1 };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en-NG" className={archivo.variable}><body>{children}</body></html>;
}
