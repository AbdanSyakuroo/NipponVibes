import type { MetadataRoute } from "next";
import { cities } from "@/content/cities";
import { langs, localPath } from "@/i18n/routes";
import { listPackages } from "@/lib/packages";
import { absolute } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** Tiap halaman tercatat sekali per bahasa, dan masing-masing menunjuk pasangannya. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    "/", "/destinasi", "/paket", "/rencana", "/kontak",
    ...cities.map((c) => `/destinasi/${c.slug}`),
    ...(await listPackages("id")).map((p) => `/paket/${p.slug}`),
  ];
  return paths.flatMap((path) => {
    const [id, en] = langs.map((lang) => absolute(localPath(path, lang))) as [string, string];
    return [id, en].map((url) => ({ url, alternates: { languages: { id, en, "x-default": en } } }));
  });
}
