import type { Metadata } from "next";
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
import { photoIn } from "@/content/alts";
import { site } from "@/content/site";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { addDays, todayInJakarta } from "@/lib/format";
import { departureOf, listPackages, listReviews, railCities } from "@/lib/packages";
import { absolute, JsonLd, pageMeta } from "@/lib/seo";

export const generateMetadata = async (): Promise<Metadata> => ({ ...(await pageMeta("/", site.title, site.description)), title: { absolute: site.title[(await getLocale()).lang] } });

const chosen = ["jalur-kansai", "enam-kota", "urayasu-disney"];

export default async function Home() {
  const { lang, t, rupiah, shortDate } = await getLocale();
  const [packages, reviews] = await Promise.all([listPackages(lang), listReviews(undefined, 3)]);
  const board = packages.toSorted((a, b) => (chosen.indexOf(a.slug) + 9) % 9 - (chosen.indexOf(b.slug) + 9) % 9);
  const depart = addDays(todayInJakarta(), 60);

  const cheapest = packages.length ? rupiah(Math.min(...packages.map((p) => p.price))) : null;

  return (
    <PageTransition>
      <JsonLd data={{ "@type": "TravelAgency", "@id": absolute("/#agen"), name: site.name, url: absolute("/"), description: site.description[lang], image: absolute("/images/kyoto-yasaka.webp"), logo: absolute("/icon.svg"), telephone: site.phone, address: { "@type": "PostalAddress", streetAddress: site.address, addressCountry: "ID" }, sameAs: [site.instagram.url] }} />
      <Film opening={{ ...photoIn("fuji-danau", lang), name: t("Jepang", "Japan") }} cities={railCities(packages, lang)}>
        <div className="plate open-plate">
          <div>
            <h1 className="font-display text-xl leading-tight tracking-tight sm:text-[1.75rem]">{t("Enam kota di Jepang, satu jalur perjalanan", "Six cities in Japan, one train line")}</h1>
            {cheapest && <p className="mt-1.5 text-slate">{t("Mulai", "From")} <b className="whitespace-nowrap text-ink">{cheapest}</b><span className="max-xs:hidden">{t(", termasuk pesawat dan hotel", ", flights and hotel included")}</span><span className="xs:hidden">{t(" per orang", " per person")}</span></p>}
          </div>
          <SearchPlate packages={packages} />
        </div>
      </Film>

      {/* Tiap Suspense dihidupkan React dalam giliran tersendiri, jadi layar pertama langsung bisa dipakai. */}
      <div className="after-film">
        {board.length > 0 && (
          <section className="wrap part">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-1 md:mb-5 lg:mb-12 lg:gap-y-2">
              <h2 data-lines className="title-section">{t("Papan keberangkatan", "Departure board")}</h2>
              <p className="flex flex-wrap items-center gap-x-8 lg:mb-1.5"><span className="text-slate">{t("Di Jepang pukul", "Time in Japan")} <b className="text-ink tabular-nums"><JapanClock /></b></span><Link href="/paket" className="go font-bold max-md:hidden">{t("Saring paket", "Filter packages")}<ChevronRight aria-hidden className="size-5" /></Link></p>
            </div>
            <Suspense><DepartureBoard departures={board.map((p) => departureOf(p, lang))} /></Suspense>
          </section>
        )}
        <Suspense><PassingTrain /></Suspense>
        <Suspense><RouteTeaser /></Suspense>
        <Suspense><HowToBook depart={shortDate(depart)} back={shortDate(addDays(depart, 6))} /></Suspense>

        {reviews.length > 0 && (
          <section className="cloth on-night">
            <div className="wrap part">
              <h2 data-lines className="title-section">{t("Cerita dari yang sudah pulang", "Stories from travellers who are back home")}</h2>
              <FeaturedReviews reviews={reviews} />
            </div>
          </section>
        )}

        <Suspense>
        <Scene dim photos={[photoIn("kyoto-sakura", lang)]} className="h-[60svh] min-h-[24rem] md:h-[52svh] lg:h-svh lg:min-h-[34rem]">
          <div className="wrap absolute inset-x-0 bottom-8 md:bottom-10 lg:bottom-20">
            <h2 data-lines className={`title-page ${t("max-w-[13ch]", "max-w-[18ch]")}`}>{t("Sakura mekar akhir Maret. Mau ikut?", "Cherry blossoms open in late March. Coming along?")}</h2>
            <p className="mt-5 flex flex-wrap gap-2.5 lg:mt-7 lg:gap-3"><Link href="/paket" className="btn btn-main">{t("Lihat semua paket", "See all packages")}</Link><Link href="/destinasi" className="btn btn-light"><span className="md:hidden">{t("Pilih bulan", "Choose a month")}</span><span className="max-md:hidden">{t("Pilih bulan berangkat", "Choose a departure month")}</span></Link></p>
          </div>
          <PauseButton className="absolute top-6 right-5 sm:right-8" />
        </Scene>
        </Suspense>
      </div>
    </PageTransition>
  );
}
