import { cities, type DestinationSlug } from "./cities";
import { getLeg } from "./rail";

export const styles = [
  { id: "hemat", name: { id: "Hemat", en: "Budget" }, yenPerDay: 12_000, note: { id: "Hostel, makan di kedai", en: "Hostels, meals at small eateries" } },
  { id: "nyaman", name: { id: "Nyaman", en: "Comfort" }, yenPerDay: 18_000, note: { id: "Berbagi kamar hotel bintang 3, sesekali restoran", en: "Shared 3-star hotel room, occasional restaurants" } },
  { id: "mewah", name: { id: "Mewah", en: "Luxury" }, yenPerDay: 50_000, note: { id: "Hotel bintang 5 atau ryokan", en: "5-star hotel or ryokan" } },
] as const;

export type StyleId = (typeof styles)[number]["id"];
export type Plan = { days: Partial<Record<DestinationSlug, number>>; style: StyleId };

export const MAX_DAYS_PER_CITY = 10;
/** Lama rute yang bisa dimintai harga. */
export const MIN_TRIP_DAYS = 3;
export const MAX_TRIP_DAYS = 30;

export const stopsOf = (plan: Plan) =>
  cities.flatMap((city) => (plan.days[city.slug] ? [{ city, days: plan.days[city.slug]! }] : []));

/** Bentuk di alamat web: rute=tokyo.3,kyoto.2&gaya=nyaman */
export function parsePlan(route: unknown, style: unknown): Plan {
  const days: Plan["days"] = {};
  if (typeof route === "string") {
    for (const part of route.split(",")) {
      const [slug, count] = part.split(".");
      const n = Number(count);
      const city = cities.find((c) => c.slug === slug);
      if (city && Number.isInteger(n) && n >= 1 && n <= MAX_DAYS_PER_CITY) days[city.slug] = n;
    }
  }
  return { days, style: styles.find((s) => s.id === style)?.id ?? "nyaman" };
}

export const routeText = (plan: Plan) => stopsOf(plan).map((s) => `${s.city.slug}.${s.days}`).join(",");
export const planQuery = (plan: Plan) => `rute=${routeText(plan)}&gaya=${plan.style}`;

export const daysOf = (plan: Plan) => stopsOf(plan).reduce((n, s) => n + s.days, 0);

/** Perkiraan biaya per orang dalam yen, tanpa pesawat dan visa. */
export function costOf(plan: Plan) {
  const stops = stopsOf(plan), train = stops.slice(1).reduce((n, s, i) => n + getLeg(stops[i]!.city.slug, s.city.slug).yen, 0);
  const daily = daysOf(plan) * styles.find((s) => s.id === plan.style)!.yenPerDay;
  return { train, daily, total: train + daily };
}
