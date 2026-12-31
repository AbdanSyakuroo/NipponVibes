import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/akun", "/admin", "/pesan", "/rencana/penawaran", "/en/account", "/en/admin", "/en/book", "/en/planner/quote", "/api"] }, sitemap: `${site.url}/sitemap.xml` };
}
