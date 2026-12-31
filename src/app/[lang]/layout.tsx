import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { RouteProgress } from "@/components/route-progress";
import { site } from "@/content/site";
import { LangProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { LateMotion } from "@/motion/late-motion";
// Gaya yang dipakai semua halaman. Yang lain diimpor oleh komponen atau halaman yang memakainya, supaya tiap halaman hanya mengunduh miliknya sendiri.
import "../globals.css";
import "../styles/scene.css";
import "../styles/parts.css";
import "../styles/foot.css";
import "../styles/phone.css";

// Font dipotong ke huruf yang dipakai saja, lihat scripts/build-fonts.py.
const body = localFont({
  src: [
    { path: "../../fonts/zen-kaku-gothic-new.woff2", weight: "400" },
    { path: "../../fonts/zen-kaku-gothic-new-tebal.woff2", weight: "700" },
  ],
  variable: "--font-body", display: "swap",
});
const title = localFont({ src: "../../fonts/shippori-mincho.woff2", weight: "400 800", variable: "--font-title", display: "swap", adjustFontFallback: "Times New Roman" });

export async function generateMetadata(): Promise<Metadata> {
  const { lang, to } = await getLocale();
  return {
    metadataBase: new URL(site.url),
    title: { default: site.title[lang], template: "%s | NipponVibes" },
    description: site.description[lang],
    manifest: to("/app.webmanifest"),
  };
}

// cover: menu bawah di HP mengisi layar sampai tepi, lalu memberi jarak sendiri untuk garis navigasi HP-nya.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { lang } = await getLocale();
  return (
    <html lang={lang} className={`${body.variable} ${title.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <LangProvider lang={lang}>
          <Header />
          <main id="isi" className="grow">{children}</main>
          {/* Batas ini membuat React menghidupkan kaki halaman belakangan, dalam giliran tersendiri. */}
          <Suspense><Footer /></Suspense>
          <Suspense><RouteProgress /></Suspense>
          <LateMotion />
        </LangProvider>
      </body>
    </html>
  );
}
