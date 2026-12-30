import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { site } from "@/content/site";
import { LateMotion } from "@/motion/late-motion";
import "./globals.css";
import "./styles/scene.css";
import "./styles/parts.css";
import "./styles/station.css";
import "./styles/search.css";
import "./styles/contact.css";
import "./styles/auth.css";

// Font dipotong ke huruf yang dipakai saja, lihat scripts/build-fonts.py.
const body = localFont({
  src: [
    { path: "../fonts/zen-kaku-gothic-new.woff2", weight: "400" },
    { path: "../fonts/zen-kaku-gothic-new-tebal.woff2", weight: "700" },
  ],
  variable: "--font-body", display: "swap",
});
const title = localFont({ src: "../fonts/shippori-mincho.woff2", weight: "400 800", variable: "--font-title", display: "swap", adjustFontFallback: "Times New Roman" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "NipponVibes: paket wisata ke enam kota di Jepang", template: "%s | NipponVibes" },
  description: site.description,
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${body.variable} ${title.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main id="isi" className="grow">{children}</main>
        {/* Batas ini membuat React menghidupkan kaki halaman belakangan, dalam giliran tersendiri. */}
        <Suspense><Footer /></Suspense>
        <LateMotion />
      </body>
    </html>
  );
}
