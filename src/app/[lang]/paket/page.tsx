import { PageTransition } from "@/components/motion/page-transition";
import { ActiveFilters, PackageFilters, type Filters } from "@/components/package-filters";
import { PackageGrid } from "@/components/package-grid";
import { choicesOf } from "@/components/search-plate";
import { RouteTeaser } from "@/components/route-teaser";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { photoIn } from "@/content/alts";
import { namesOf } from "@/content/cities";
import { destinations } from "@/content/destinations";
import { travelPackages } from "@/content/packages";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { otherLang, readParams, type Lang } from "@/i18n/routes";
import { getUser } from "@/lib/auth";
import { fits, hasAll, wordsOf } from "@/lib/match";
import { listPackages, wishlistOf, type ListedPackage } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta("/paket", { id: "Paket wisata Jepang", en: "Japan tour packages" }, {
  id: "Bandingkan paket wisata Jepang dari Jakarta menurut kota, lama, dan harga. Semuanya sudah termasuk tiket pesawat, hotel, dan kereta.",
  en: "Compare Japan tour packages from Jakarta by city, length and price. All of them include flights, hotel and trains.",
});

const sorters: Record<string, (a: ListedPackage, b: ListedPackage) => number> = {
  murah: (a, b) => a.price - b.price,
  mahal: (a, b) => b.price - a.price,
  singkat: (a, b) => a.days - b.days,
};

/** Semua tulisan yang bisa dicari di tiap paket. */
const textsIn = (lang: Lang) => new Map(travelPackages[lang].map((p) => [p.slug, [p.name, p.summary, namesOf(p.cities), ...p.itinerary.flatMap((d) => [d.title, d.text])].join(" ")]));

export default async function Packages({ searchParams }: PageProps<"/[lang]/paket">) {
  const say = await getLocale(), { lang, t, many } = say;
  const params = readParams(await searchParams, lang), read = (key: string) => params[key]?.trim() ?? "";
  const filters: Filters = { q: read("q"), kota: read("kota"), lama: read("lama"), urut: read("urut") };

  const [packages, user] = await Promise.all([listPackages(lang), getUser()]);
  const saved = await wishlistOf(user?.id);
  // Kata yang tidak ada di bahasa ini dicari di bahasa satunya, misalnya sesudah pengunjung pindah bahasa di tengah pencarian.
  const texts = textsIn(lang), words = wordsOf(filters.q);
  const known = [...texts.values()].some((text) => hasAll(text, words)) ? texts : textsIn(otherLang(lang));
  const pool = packages.filter((p) => hasAll(known.get(p.slug)!, words));
  const found = pool.filter((p) => fits(p, filters.kota, filters.lama));
  // Tanpa urutan khusus, perjalanan dengan kota terbanyak tampil lebih dulu.
  found.sort((Object.hasOwn(sorters, filters.urut) && sorters[filters.urut]) || ((a, b) => b.cities.length - a.cities.length));

  const places = destinations[lang].flatMap((d) => d.highlights.map((h) => ({ name: h.name, city: d.name, photo: h.photo?.id ?? d.cover.id, count: packages.filter((p) => hasAll(texts.get(p.slug)!, wordsOf(h.name))).length }))).filter((p) => p.count);
  const choices = choicesOf(packages, say);
  // Tamu yang menyimpan paket diminta masuk dulu, lalu kembali ke saringan yang sama.
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const narrowed = filters.q || filters.kota || filters.lama;

  return (
    <PageTransition>
      <Scene hero dim photos={[photoIn("tokyo-menara", lang)]} quality={55} sizes="(max-aspect-ratio: 1/1) 48vh, 100vw" className="h-[17rem] md:h-[22rem] lg:h-[64svh] lg:min-h-[27rem]">
        <div className="wrap absolute inset-x-0 bottom-11 lg:bottom-28">
          <h1 className="title-page">{t("Paket perjalanan", "Tour packages")}</h1>
          <p className="mt-2 max-w-[52ch] lg:mt-4 lg:text-lg">{t("Semua harga sudah termasuk tiket pesawat pulang pergi dari Jakarta, hotel, dan kereta.", "Every price includes return flights from Jakarta, hotel and trains.")}</p>
        </div>
        <PauseButton className="corner" />
      </Scene>
      <div className="wrap page-sheet pt-5 pb-12 md:pt-6 md:pb-16 lg:relative lg:z-1 lg:-mt-14 lg:pt-0 lg:pb-32">
        <PackageFilters value={filters} places={places} pool={pool.map(({ cities, days }) => ({ cities, days }))} {...choices} />
        <div className="mt-3 mb-2 flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1 md:mt-5 md:mb-3 md:gap-x-5 lg:mt-10 lg:mb-5">
          <p role="status" className="text-lg font-bold">{many(found.length, "paket", "package")}</p>
          <ActiveFilters value={filters} {...choices} />
          {narrowed && found.length > 0 && <Link href="/paket" scroll={false} className="link content-center not-lg:min-h-11 max-md:hidden">{t("Hapus filter", "Clear filters")}</Link>}
        </div>
        <h2 className="sr-only">{t("Daftar paket", "Package list")}</h2>
        {found.length ? (
          <PackageGrid packages={found} saved={saved} returnTo={query ? `/paket?${query}` : "/paket"} />
        ) : (
          <div className="max-w-xl">
            <p>{t("Tidak ada paket yang cocok. Coba kata lain, atau susun rute sendiri dan minta penawaran.", "No packages match. Try another word, or plan your own route and ask for a quote.")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/paket" className="btn btn-plain">{t("Hapus filter", "Clear filters")}</Link>
              <Link href="/rencana" className="btn btn-main">{t("Susun rute", "Plan a route")}</Link>
            </div>
          </div>
        )}
      </div>
      <RouteTeaser title={t("Belum ada yang pas? Susun sendiri", "Nothing that\u00a0fits? Plan\u00a0your\u00a0own")} />
    </PageTransition>
  );
}
