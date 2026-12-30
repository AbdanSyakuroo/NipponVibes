import { destinations, type DestinationSlug } from "./destinations";

export const styles = [
  { id: "hemat", name: "Hemat", yenPerDay: 12_000, note: "Hostel, makan di kedai" },
  { id: "nyaman", name: "Nyaman", yenPerDay: 18_000, note: "Berbagi kamar hotel bintang 3, sesekali restoran" },
  { id: "mewah", name: "Mewah", yenPerDay: 50_000, note: "Hotel bintang 5 atau ryokan" },
] as const;

export type StyleId = (typeof styles)[number]["id"];
export type Plan = { days: Partial<Record<DestinationSlug, number>>; style: StyleId };

export const MAX_DAYS_PER_CITY = 10;

export const stopsOf = (plan: Plan) =>
  destinations.flatMap((d) => (plan.days[d.slug] ? [{ city: d, days: plan.days[d.slug]! }] : []));

/** Bentuk di alamat web: rute=tokyo.3,kyoto.2&gaya=nyaman */
export function parsePlan(route: unknown, style: unknown): Plan {
  const days: Plan["days"] = {};
  if (typeof route === "string") {
    for (const part of route.split(",")) {
      const [slug, count] = part.split(".");
      const n = Number(count);
      const city = destinations.find((d) => d.slug === slug);
      if (city && Number.isInteger(n) && n >= 1 && n <= MAX_DAYS_PER_CITY) days[city.slug] = n;
    }
  }
  return { days, style: styles.find((s) => s.id === style)?.id ?? "nyaman" };
}

export const planQuery = (plan: Plan) =>
  `rute=${stopsOf(plan).map((s) => `${s.city.slug}.${s.days}`).join(",")}&gaya=${plan.style}`;
