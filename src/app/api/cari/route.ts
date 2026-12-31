import type { NextRequest } from "next/server";
import { namesOf } from "@/content/cities";
import { destinations } from "@/content/destinations";
import { locales } from "@/i18n/locale";
import { asLang } from "@/i18n/routes";
import { fareTo, listPackages, routeOf } from "@/lib/packages";
import type { SearchIndex } from "@/components/search-dialog";

/** Bahan pencarian di header. Diambil sekali saat kotaknya dibuka, lalu disaring di browser. */
export async function GET(request: NextRequest) {
  const lang = asLang(request.nextUrl.searchParams.get("lang")), { rupiah } = locales[lang];
  const packages = await listPackages(lang);
  const index: SearchIndex = {
    cities: destinations[lang].map((d) => ({ slug: d.slug, name: d.name, kanji: d.kanji, note: d.tagline, photo: d.cover.id, fare: fareTo(packages, d.slug, lang) })),
    places: destinations[lang].flatMap((d) => d.highlights.map((h) => ({ name: h.name, note: h.text, photo: h.photo?.id ?? d.cover.id, city: d.slug, cityName: d.name }))),
    packages: packages.map((p) => ({ slug: p.slug, name: p.name, note: p.summary, route: routeOf(p, lang), cities: namesOf(p.cities), days: p.days, price: rupiah(p.price), photo: p.cover.id, plan: p.itinerary.map((d) => ({ title: d.title, text: d.text })) })),
  };
  return Response.json(index, { headers: { "Cache-Control": "private, max-age=60" } });
}
