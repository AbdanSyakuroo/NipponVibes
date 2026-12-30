import { destinations } from "@/content/destinations";
import { rupiah } from "@/lib/format";
import { fareTo, listPackages, routeOf } from "@/lib/packages";
import type { SearchIndex } from "@/components/search-dialog";

/** Bahan pencarian di header. Diambil sekali saat kotaknya dibuka, lalu disaring di browser. */
export async function GET() {
  const packages = await listPackages();
  const index: SearchIndex = {
    cities: destinations.map((d) => ({ slug: d.slug, name: d.name, kanji: d.kanji, note: d.tagline, photo: d.cover.id, fare: fareTo(packages, d.slug) })),
    places: destinations.flatMap((d) => d.highlights.map((h) => ({ name: h.name, note: h.text, photo: h.photo?.id ?? d.cover.id, city: d.slug, cityName: d.name }))),
    packages: packages.map((p) => ({ slug: p.slug, name: p.name, note: p.summary, route: routeOf(p), cities: p.cities.map((c) => destinations.find((d) => d.slug === c)!.name).join(" "), days: p.days, price: rupiah(p.price), photo: p.cover.id, plan: p.itinerary.map((d) => ({ title: d.title, text: d.text })) })),
  };
  return Response.json(index, { headers: { "Cache-Control": "private, max-age=60" } });
}
