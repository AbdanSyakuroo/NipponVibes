import type { MetadataRoute } from "next";
import { destinations } from "@/content/destinations";
import { site } from "@/content/site";
import { listPackages } from "@/lib/packages";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    "", "/destinasi", "/paket", "/rencana", "/kontak",
    ...destinations.map((d) => `/destinasi/${d.slug}`),
    ...(await listPackages()).map((p) => `/paket/${p.slug}`),
  ];
  return paths.map((path) => ({ url: site.url + path }));
}
