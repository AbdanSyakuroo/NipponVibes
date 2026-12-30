import type { Metadata } from "next";
import { site } from "@/content/site";

/** Alamat lengkap, seperti yang diminta mesin pencari. */
export const absolute = (path = "") => new URL(path, site.url).href;

/** Judul, keterangan, dan gambar untuk hasil pencarian serta pratinjau saat linknya dibagikan. Alamat kanonisnya tanpa ?filter. */
export function pageMeta(path: string, title: string, description: string, image = "/images/kyoto-yasaka.webp"): Metadata {
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: site.name, locale: "id_ID", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Data terstruktur (schema.org) untuk mesin pencari. Isinya harus sama dengan yang terlihat di halaman. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll("<", "\\u003c") }} />;
}

/** Jejak halaman: Beranda, daftar, lalu halaman ini. */
export function Breadcrumbs({ trail }: { trail: [name: string, path: string][] }) {
  return <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: [["Beranda", "/"] as const, ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })) }} />;
}
