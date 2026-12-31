import type { Metadata } from "next";
import { site } from "@/content/site";
import type { Pair } from "@/i18n/locale";
import { localPath } from "@/i18n/routes";
import { getLocale } from "@/i18n/server";

/** Alamat lengkap, seperti yang diminta mesin pencari. */
export const absolute = (path = "") => new URL(path, site.url).href;

type Text = string | Pair;

/**
 * Judul, keterangan, dan gambar untuk hasil pencarian serta pratinjau saat linknya dibagikan. path: alamat Indonesianya, tanpa ?filter.
 * Kedua bahasa saling menunjuk, dan pengunjung berbahasa lain diarahkan ke versi Inggris. Gambarnya dibuat oleh scripts/build-share.mjs, satu untuk tiap halaman per bahasa.
 */
export async function pageMeta(path: string, title: Text, description: Text, name = path === "/" ? "beranda" : path.slice(1).replaceAll("/", "-")): Promise<Metadata> {
  const { lang, to } = await getLocale(), say = (text: Text) => (typeof text === "string" ? text : text[lang]);
  const both = { title: say(title), description: say(description) };
  const image = { url: `/bagikan/${lang === "en" ? "en/" : ""}${name}.jpg`, width: 1200, height: 630, alt: both.title };
  const [locale, alternateLocale] = lang === "en" ? ["en_GB", "id_ID"] : ["id_ID", "en_GB"], english = localPath(path, "en");
  return {
    ...both,
    alternates: { canonical: to(path), languages: { id: path, en: english, "x-default": english } },
    openGraph: { ...both, url: to(path), siteName: site.name, locale, alternateLocale, type: "website", images: [image] },
    twitter: { card: "summary_large_image", ...both, images: [image] },
  };
}

/** Judul untuk halaman yang tidak boleh masuk hasil pencarian: akun, pemesanan, dan admin. */
export const privateMeta = async (title: Pair): Promise<Metadata> => ({ title: title[(await getLocale()).lang], robots: { index: false } });

/** Data terstruktur (schema.org) untuk mesin pencari. Isinya harus sama dengan yang terlihat di halaman. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll("<", "\\u003c") }} />;
}

/** Jejak halaman: Beranda, daftar, lalu halaman ini. */
export async function Breadcrumbs({ trail }: { trail: [name: string, path: string][] }) {
  const { t, to } = await getLocale();
  return <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: [[t("Beranda", "Home"), "/"] as const, ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(to(path)) })) }} />;
}
