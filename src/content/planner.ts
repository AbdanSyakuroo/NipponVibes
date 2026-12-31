import { cities, type DestinationSlug } from "./cities";

export const styles = [
  { id: "hemat", name: { id: "Hemat", en: "Budget" }, yenPerDay: 12_000, note: { id: "Hostel, makan di kedai", en: "Hostels, meals at small eateries" } },
  { id: "nyaman", name: { id: "Nyaman", en: "Comfort" }, yenPerDay: 18_000, note: { id: "Berbagi kamar hotel bintang 3, sesekali restoran", en: "Shared 3-star hotel room, occasional restaurants" } },
  { id: "mewah", name: { id: "Mewah", en: "Luxury" }, yenPerDay: 50_000, note: { id: "Hotel bintang 5 atau ryokan", en: "5-star hotel or ryokan" } },
] as const;

export type StyleId = (typeof styles)[number]["id"];
export type Plan = { days: Partial<Record<DestinationSlug, number>>; style: StyleId };

export const MAX_DAYS_PER_CITY = 10;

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

export const planQuery = (plan: Plan) =>
  `rute=${stopsOf(plan).map((s) => `${s.city.slug}.${s.days}`).join(",")}&gaya=${plan.style}`;
