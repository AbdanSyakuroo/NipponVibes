import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { locales } from "@/i18n/locale";
import { asLang, langs } from "@/i18n/routes";

export const dynamic = "force-static";
export const generateStaticParams = () => langs.map((lang) => ({ lang }));

/** Supaya web ini bisa dipasang ke layar utama HP dan dibuka seperti aplikasi, dalam bahasa halaman yang sedang dibuka. */
export async function GET(_: Request, { params }: RouteContext<"/[lang]/app.webmanifest">) {
  const { lang, t, to } = locales[asLang((await params).lang)];
  const manifest: MetadataRoute.Manifest = {
    id: to("/"),
    name: site.name,
    short_name: site.name,
    description: site.description[lang],
    lang,
    start_url: to("/"),
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["travel"],
    icons: [
      { src: "/ikon/192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon/penuh.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: t("Paket perjalanan", "Tour packages"), url: to("/paket") },
      { name: t("Susun rute", "Plan a route"), url: to("/rencana") },
      { name: t("Perjalanan saya", "My trips"), url: to("/akun") },
    ],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } });
}
