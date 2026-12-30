import "server-only";
import { cache } from "react";
import { destinations, getDestination, type DestinationSlug, type View } from "@/content/destinations";
import { getTravelPackage, travelPackages, type TravelPackage } from "@/content/packages";
import { getRide } from "@/content/rail";
import type { Departure } from "@/components/departure-board";
import { all } from "./db";
import { rupiah } from "./format";

export type ListedPackage = TravelPackage & {
  price: number;
  seats: number;
  active: boolean;
  rating: number | null;
  reviewCount: number;
};

type Row = { slug: string; price: number; seats: number; active: number; rating: number | null; reviewCount: number };

export const listAllPackages = cache(async (): Promise<ListedPackage[]> => {
  const rows = await all<Row>(
    `SELECT p.slug, p.price, p.seats, p.active, AVG(r.rating) AS rating, COUNT(r.id) AS reviewCount
     FROM packages p LEFT JOIN reviews r ON r.package_slug = p.slug GROUP BY p.slug`,
  );
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return travelPackages.flatMap((p) => {
    const row = bySlug.get(p.slug);
    return row ? [{ ...p, ...row, active: row.active === 1 }] : [];
  });
});

export const listPackages = async () => (await listAllPackages()).filter((p) => p.active);

export const findPackage = async (slug: string) => (await listPackages()).find((p) => p.slug === slug);

export type RailCity = {
  slug: DestinationSlug;
  name: string;
  kanji: string;
  color: string;
  tagline: string;
  months: number[];
  photo: View;
  /** Harga paket termurah ke kota ini, sudah diformat. */
  fare?: string;
  /** Kereta ke perhentian berikutnya. */
  ride?: ReturnType<typeof getRide>;
};

/** Nama kota yang disinggahi, atau jumlahnya kalau terlalu banyak untuk satu baris. */
export const routeOf = ({ cities }: TravelPackage) => (cities.length > 3 ? `${cities.length} kota` : cities.map((c) => getDestination(c)!.name).join(", "));

/** Satu baris di papan keberangkatan. */
export const departureOf = (p: ListedPackage): Departure => ({ slug: p.slug, name: p.name, summary: p.summary, via: routeOf(p), days: p.days, price: rupiah(p.price), seats: p.seats, cover: p.cover.id });

/** Harga paket termurah ke satu kota, sudah diformat. */
export function fareTo(packages: ListedPackage[], slug: DestinationSlug) {
  const prices = packages.filter((p) => p.cities.includes(slug)).map((p) => p.price);
  return prices.length ? rupiah(Math.min(...prices)) : undefined;
}

/** Keenam kota menurut urutannya di jalur kereta. day: pakai foto siangnya. */
export const railCities = (packages: ListedPackage[], day = false): RailCity[] =>
  destinations.map(({ slug, name, kanji, color, tagline, months, views }, i) => {
    const next = destinations[i + 1];
    return {
      slug, name, kanji, color, tagline, months,
      photo: (day && views.find((v) => v.label === "Siang")) || views[0],
      fare: fareTo(packages, slug),
      ride: next && getRide(slug, next.slug),
    };
  });

export const packageName = (slug: string) => getTravelPackage(slug)?.name ?? slug;

export type Review = { id: number; package_slug: string; rating: number; body: string; created_at: number; author: string };

export const listReviews = (slug?: string, limit = 20) =>
  all<Review>(
    `SELECT r.id, r.package_slug, r.rating, r.body, r.created_at, b.contact_name AS author
     FROM reviews r JOIN bookings b ON b.id = r.booking_id
     ${slug ? "WHERE r.package_slug = ?" : ""} ORDER BY r.created_at DESC LIMIT ?`,
    slug ? [slug, limit] : [limit],
  );

export async function wishlistOf(userId: number | undefined) {
  if (!userId) return new Set<string>();
  const rows = await all<{ package_slug: string }>("SELECT package_slug FROM wishlist WHERE user_id = ?", [userId]);
  return new Set(rows.map((r) => r.package_slug));
}
