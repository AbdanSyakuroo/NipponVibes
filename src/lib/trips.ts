import { namesOf, type DestinationSlug } from "@/content/cities";
import { destinations, type View } from "@/content/destinations";
import { getTravelPackage, type Day } from "@/content/packages";
import { parsePlan, stopsOf } from "@/content/planner";
import { getLeg, trainOf } from "@/content/rail";
import { locales } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";

/** Isi package_slug untuk pesanan yang rutenya disusun sendiri. Barisnya ada di tabel packages, tapi tidak pernah dijual. */
export const OWN_ROUTE = "rute-sendiri";

/** Perjalanan sebuah pesanan, dari paket maupun dari rute yang disusun sendiri. */
export type Trip = {
  /** Paketnya, kalau dari paket. */
  slug?: string;
  name: string;
  /** Nama di tiket, yang sudah menuliskan sendiri nama kota-kotanya. */
  label: string;
  cities: DestinationSlug[];
  cover: Pick<View, "id" | "alt">;
  itinerary: Day[];
};

/** Rute "tokyo.3,kyoto.2" sebagai perjalanan. Rencana hariannya disusun dari tempat-tempat di halaman kotanya. */
export function ownTrip(route: string, lang: Lang): Trip {
  const { t, minutes } = locales[lang];
  const stops = stopsOf(parsePlan(route, undefined)), cities = stops.map((s) => s.city.slug), names = namesOf(cities);
  const story = (slug: DestinationSlug) => destinations[lang].find((d) => d.slug === slug)!;
  const total = stops.reduce((n, s) => n + s.days, 0), itinerary: Day[] = [];
  for (const [i, { city, days }] of stops.entries()) {
    const { highlights, gallery, views } = story(city.slug), from = stops[i - 1]?.city.slug;
    const leg = from && getLeg(from, city.slug), ride = leg && `${minutes(leg.minutes)}, ${trainOf(leg, lang)}.`;
    const spots = [...highlights];
    for (let d = 0; d < days; d++) {
      const day = { city: city.slug, photo: (d ? gallery[d % gallery.length] : views[0]) ?? views[0] };
      if (itinerary.length === total - 1) {
        itinerary.push({ ...day, title: ride && d === 0 ? t(`Kereta ke ${city.name}, lalu pulang`, `Train to ${city.name}, then fly home`) : t("Pulang", "Fly home"), text: [d === 0 && ride, t("Waktu bebas untuk oleh-oleh sebelum ke bandara.", "Free time for souvenirs before you head to the airport.")].filter(Boolean).join(" ") });
      } else if (d === 0) {
        const first = days === 1 ? spots.shift() : undefined;
        itinerary.push({
          ...day,
          title: ride ? t(`Kereta ke ${city.name}`, `Train to ${city.name}`) : t(`Tiba di ${city.name}`, `Arrive in ${city.name}`),
          text: [ride, first ? t(`Sesudah itu ke ${first.name}.`, `After that, ${first.name}.`) : t("Sisa harinya bebas di sekitar hotel.", "The rest of the day is free around the hotel.")].filter(Boolean).join(" "),
        });
      } else {
        const spot = spots.shift();
        itinerary.push(spot
          ? { ...day, title: spot.name, text: spot.text, photo: spot.photo ?? day.photo }
          : { ...day, title: t(`Hari bebas di ${city.name}`, `Free day in ${city.name}`), text: t("Belum ada rencana. Isi sendiri, atau tanyakan saran kepada kami.", "Nothing planned yet. Fill it yourself, or ask us for ideas.") });
      }
    }
  }
  const longest = stops.toSorted((a, b) => b.days - a.days)[0]!;
  return {
    name: cities.length > 3 ? t(`Rute ${stops[0]!.city.name} ke ${stops.at(-1)!.city.name}`, `${stops[0]!.city.name} to ${stops.at(-1)!.city.name} route`) : t(`Rute ${names}`, `${names} route`),
    label: t("Rute sendiri", "Your own route"),
    cities, itinerary, cover: story(longest.city.slug).views[0],
  };
}

/** route hanya terisi untuk rute yang disusun sendiri. Kosong kalau paketnya sudah tidak ada. */
export function tripOf({ package_slug, route }: { package_slug: string; route?: string | null }, lang: Lang): Trip | undefined {
  if (route) return ownTrip(route, lang);
  const pack = getTravelPackage(package_slug, lang);
  return pack && { slug: pack.slug, name: pack.name, label: pack.name, cities: pack.cities, cover: pack.cover, itinerary: pack.itinerary };
}

export const tripName = (b: { package_slug: string; route?: string | null }, lang: Lang) => tripOf(b, lang)?.name ?? b.package_slug;
