import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/motion/page-transition";
import { PackageFilters, type Filters } from "@/components/package-filters";
import { PackageGrid } from "@/components/package-grid";
import { choicesOf } from "@/components/search-plate";
import { RouteTeaser } from "@/components/route-teaser";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { destinations, getDestination } from "@/content/destinations";
import { getUser } from "@/lib/auth";
import { hasAll, wordsOf } from "@/lib/match";
import { listPackages, wishlistOf, type ListedPackage } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/paket", "Paket wisata Jepang", "Bandingkan paket wisata Jepang dari Jakarta menurut kota, lama, dan harga. Semuanya sudah termasuk tiket pesawat, hotel, dan kereta.");

const sorters: Record<string, (a: ListedPackage, b: ListedPackage) => number> = {
  murah: (a, b) => a.price - b.price,
  mahal: (a, b) => b.price - a.price,
  singkat: (a, b) => a.days - b.days,
};

function matches(p: ListedPackage, { q, kota, lama }: Filters) {
  if (kota && !p.cities.some((c) => c === kota)) return false;
  if (lama === "pendek" && p.days > 5) return false;
  if (lama === "panjang" && p.days < 6) return false;
  const text = [p.name, p.summary, ...p.cities.map((c) => getDestination(c)!.name), ...p.itinerary.flatMap((d) => [d.title, d.text])].join(" ");
  return hasAll(text, wordsOf(q));
}

export default async function Packages({ searchParams }: PageProps<"/paket">) {
  const params = await searchParams;
  const read = (key: string) => (typeof params[key] === "string" ? params[key].trim() : "");
  const filters: Filters = { q: read("q"), kota: read("kota"), lama: read("lama"), urut: read("urut") };

  const [packages, user] = await Promise.all([listPackages(), getUser()]);
  const saved = await wishlistOf(user?.id);
  const found = packages.filter((p) => matches(p, filters));
  // Tanpa urutan khusus, perjalanan dengan kota terbanyak tampil lebih dulu.
  found.sort((Object.hasOwn(sorters, filters.urut) && sorters[filters.urut]) || ((a, b) => b.cities.length - a.cities.length));

  const places = destinations.flatMap((d) => d.highlights.map((h) => ({ name: h.name, city: d.name, photo: h.photo?.id ?? d.cover.id, count: packages.filter((p) => matches(p, { q: h.name, kota: "", lama: "", urut: "" })).length }))).filter((p) => p.count);
  const narrowed = filters.q || filters.kota || filters.lama;

  return (
    <PageTransition>
      <Scene hero dim photos={[{ id: "tokyo-menara", alt: "Sakura mekar di tepi air dengan Tokyo Tower di belakang" }]} sizes="(max-aspect-ratio: 1/1) 48vh, 100vw" className="h-[64svh] min-h-[27rem]">
        <div className="wrap absolute inset-x-0 bottom-24 sm:bottom-28">
          <h1 className="title-page">Paket perjalanan</h1>
          <p className="mt-4 max-w-[52ch] text-lg">Semua harga sudah termasuk tiket pesawat pulang pergi dari Jakarta, hotel, dan kereta.</p>
        </div>
        <PauseButton className="absolute top-24 right-5 sm:right-8" />
      </Scene>
      <div className="wrap relative z-1 -mt-14 pb-20 lg:pb-32">
        <PackageFilters value={filters} places={places} {...choicesOf(packages)} />
        <div className="mt-10 mb-5 flex min-h-11 flex-wrap items-center gap-x-5"><p role="status" className="text-lg font-bold">{found.length} paket</p>{narrowed && found.length > 0 && <Link href="/paket" scroll={false} className="link">Hapus filter</Link>}</div>
        <h2 className="sr-only">Daftar paket</h2>
        {found.length ? (
          <PackageGrid packages={found} saved={saved} returnTo="/paket" />
        ) : (
          <div className="max-w-xl">
            <p>Tidak ada paket yang cocok. Coba kata lain, atau susun rute sendiri dan minta penawaran.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/paket" className="btn btn-plain">Hapus filter</Link>
              <Link href="/rencana" className="btn btn-main">Susun rute</Link>
            </div>
          </div>
        )}
      </div>
      <RouteTeaser title="Belum ada yang pas? Susun sendiri" />
    </PageTransition>
  );
}
