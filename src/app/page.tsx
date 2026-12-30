import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { JapanClock } from "@/components/jst-clock";
import { DepartureBoard } from "@/components/departure-board";
import { HowToBook } from "@/components/how-to-book";
import { PageTransition } from "@/components/motion/page-transition";
import { FeaturedReviews } from "@/components/reviews";
import { RouteTeaser } from "@/components/route-teaser";
import { Scene } from "@/components/scene/scene";
import { PauseButton } from "@/components/scene/pause-button";
import { Film } from "@/components/scene/film";
import { SearchPlate } from "@/components/search-plate";
import { PassingTrain } from "@/components/passing-train";
import { addDays, rupiah, shortDate, todayInJakarta } from "@/lib/format";
import { departureOf, listPackages, listReviews, railCities } from "@/lib/packages";
import { site } from "@/content/site";
import { absolute, JsonLd, pageMeta } from "@/lib/seo";

const title = "NipponVibes: paket wisata ke enam kota di Jepang";
export const metadata: Metadata = { ...pageMeta("/", title, site.description, "/images/kereta-danau.webp"), title: { absolute: title } };

const chosen = ["jalur-kansai", "enam-kota", "urayasu-disney"];

export default async function Home() {
  const [packages, reviews] = await Promise.all([listPackages(), listReviews(undefined, 3)]);
  const board = packages.toSorted((a, b) => (chosen.indexOf(a.slug) + 9) % 9 - (chosen.indexOf(b.slug) + 9) % 9);
  const depart = addDays(todayInJakarta(), 60);

  const cheapest = packages.length ? rupiah(Math.min(...packages.map((p) => p.price))) : null;

  return (
    <PageTransition>
      <JsonLd data={{ "@type": "TravelAgency", "@id": absolute("/#agen"), name: site.name, url: absolute("/"), description: site.description, image: absolute("/images/kyoto-yasaka.webp"), logo: absolute("/icon.svg"), telephone: site.phone, address: { "@type": "PostalAddress", streetAddress: site.address, addressCountry: "ID" }, sameAs: [site.instagram.url] }} />
      <Film opening={{ id: "fuji-danau", name: "Jepang", alt: "Kereta cepat putih melintas di atas Danau Kawaguchi saat fajar, dengan Gunung Fuji di belakangnya" }} cities={railCities(packages)}>
        <div className="plate open-plate">
          <div>
            <h1 className="font-display text-xl leading-tight tracking-tight sm:text-[1.75rem]">Enam kota di Jepang, satu jalur perjalanan</h1>
            {cheapest && <p className="mt-1.5 text-slate">Mulai <b className="whitespace-nowrap text-ink">{cheapest}</b><span className="max-xs:hidden">, termasuk pesawat dan hotel</span><span className="xs:hidden"> per orang</span></p>}
          </div>
          <SearchPlate packages={packages} />
        </div>
      </Film>

      {/* Tiap Suspense dihidupkan React dalam giliran tersendiri, jadi layar pertama langsung bisa dipakai. */}
      <div className="after-film">
        {board.length > 0 && (
          <section className="wrap part">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:mb-12">
              <h2 data-lines className="title-section">Papan keberangkatan</h2>
              <p className="flex flex-wrap items-center gap-x-8 lg:mb-1.5"><span className="text-slate">Di Jepang pukul <b className="text-ink tabular-nums"><JapanClock /></b></span><Link href="/paket" className="go font-bold">Saring paket<ChevronRight aria-hidden className="size-5" /></Link></p>
            </div>
            <Suspense><DepartureBoard departures={board.map(departureOf)} /></Suspense>
          </section>
        )}
        <Suspense><PassingTrain /></Suspense>
        <Suspense><RouteTeaser /></Suspense>
        <Suspense><HowToBook depart={shortDate(depart)} back={shortDate(addDays(depart, 6))} /></Suspense>

        {reviews.length > 0 && (
          <section className="wrap part">
            <h2 data-lines className="title-section mb-10 lg:mb-14">Cerita dari yang sudah pulang</h2>
            <FeaturedReviews reviews={reviews} />
          </section>
        )}

        <Suspense>
        <Scene dim photos={[{ id: "kyoto-sakura", alt: "Perahu melintas di kanal Kyoto di bawah pohon sakura yang mekar" }]} className="h-svh min-h-[34rem]">
          <div className="wrap absolute inset-x-0 bottom-14 sm:bottom-20">
            <h2 data-lines className="title-page max-w-[13ch]">Sakura mekar akhir Maret. Mau ikut?</h2>
            <p className="mt-7 flex flex-wrap gap-3"><Link href="/paket" className="btn btn-main">Lihat semua paket</Link><Link href="/destinasi" className="btn btn-light">Pilih bulan berangkat</Link></p>
          </div>
          <PauseButton className="absolute top-6 right-5 sm:right-8" />
        </Scene>
        </Suspense>
      </div>
    </PageTransition>
  );
}
