import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Star, Users } from "lucide-react";
import { Itinerary } from "@/components/itinerary";
import { PageTransition, SharedPhoto } from "@/components/motion/page-transition";
import { NextRide } from "@/components/next-ride";
import { Perks } from "@/components/perks";
import { ReviewList } from "@/components/reviews";
import { RouteLine } from "@/components/route-line";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { WishlistButton } from "@/components/wishlist-button";
import { getTravelPackage } from "@/content/packages";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { listPackages, listReviews, routeOf, wishlistOf } from "@/lib/packages";
import { absolute, Breadcrumbs, JsonLd, pageMeta } from "@/lib/seo";

type Props = PageProps<"/[lang]/paket/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, t } = await getLocale(), p = getTravelPackage((await params).slug, lang);
  if (!p) return {};
  return pageMeta(`/paket/${p.slug}`, `${p.name}: ${t(`paket wisata ${p.days} hari`, `${p.days}-day tour`)}`, `${p.summary} ${t(
    `Paket ${p.days} hari dari Jakarta, sudah termasuk tiket pesawat, hotel bintang 3, dan pemandu berbahasa Indonesia.`,
    `${p.days}-day package from Jakarta, including flights, a 3-star hotel and an Indonesian-speaking guide.`,
  )}`);
}

export default async function PackagePage({ params }: Props) {
  const { slug } = await params, { lang, t, to, many, rupiah, score } = await getLocale();
  const packages = await listPackages(lang), index = packages.findIndex((p) => p.slug === slug), pkg = packages[index];
  if (!pkg) notFound();
  const next = packages[(index + 1) % packages.length]!;
  const [reviews, user] = await Promise.all([listReviews(slug), getUser()]);
  const saved = await wishlistOf(user?.id);

  return (
    <PageTransition>
      <Breadcrumbs trail={[[t("Paket", "Packages"), "/paket"], [pkg.name, `/paket/${pkg.slug}`]]} />
      <JsonLd data={{
        "@type": ["Product", "TouristTrip"], name: pkg.name, description: pkg.summary, image: absolute(`/images/${pkg.cover.id}.webp`), url: absolute(to(`/paket/${pkg.slug}`)), brand: { "@type": "Brand", name: "NipponVibes" },
        offers: { "@type": "Offer", price: pkg.price, priceCurrency: "IDR", availability: "https://schema.org/InStock", url: absolute(to(`/paket/${pkg.slug}`)) },
        itinerary: { "@type": "ItemList", itemListElement: pkg.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.text })) },
        ...(pkg.rating !== null && { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(pkg.rating.toFixed(1)), reviewCount: pkg.reviewCount } }),
      }} />
      <SharedPhoto name={`paket-${pkg.slug}`}>
        <Scene hero dim photos={[pkg.cover]} sizes="(max-aspect-ratio: 1/1) 63vh, 100vw" quality={55} className="h-[58svh] max-h-[34rem] min-h-[22rem] lg:h-[84svh] lg:max-h-none lg:min-h-[32rem]">
          <div className="wrap absolute inset-x-0 bottom-11 lg:bottom-10">
            <div className="lg:max-w-[60%]">
              <h1 className="title-page">{pkg.name}</h1>
              <p className="mt-2 lg:mt-4 lg:text-lg">{pkg.summary}</p>
              <p className="font-bold">{routeOf(pkg, lang)}, {many(pkg.days, "hari", "day")}</p>
            </div>
          </div>
          <PauseButton className="corner" />
        </Scene>
      </SharedPhoto>

      <div className="wrap page-sheet grid grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[minmax(0,1fr)_23rem] xl:gap-x-20">
        {/* Harga dan tombol pesan ikut turun di samping, jadi selalu terjangkau saat rencananya dibaca. Di HP dan tablet keduanya ada di bilah bawah. */}
        <aside className="plate relative z-10 h-fit not-lg:mt-6 not-lg:bg-mist not-lg:px-4 not-lg:py-3.5 not-lg:shadow-none lg:sticky lg:top-24 lg:order-last lg:-mt-36 lg:mb-24 lg:p-7">
          <p className="not-lg:hidden"><b className="price text-3xl">{rupiah(pkg.price)}</b><span className="block text-slate">{t("per orang", "per person")}, {many(pkg.days, "hari", "day")}</span></p>
          {pkg.rating !== null && (
            <p className="mb-1.5 flex items-center gap-1.5 font-bold lg:mt-3 lg:mb-0"><Star aria-hidden className="size-5 fill-lamp text-lamp" />{score(pkg.rating)} {t("dari", "from")} {many(pkg.reviewCount, "ulasan", "review")}</p>
          )}
          <p className="flex gap-3 text-sm text-slate lg:mt-4 lg:border-t lg:border-rule lg:pt-4"><Users aria-hidden className="mt-0.5 size-5 shrink-0 lg:hidden" />{t(`Maksimal ${pkg.seats} orang per keberangkatan. Rombongan 5 orang ke atas hemat 5%, 8 orang ke atas hemat 10%.`, `Up to ${pkg.seats} people per departure. Groups of 5 or more save 5%, and 8 or more save 10%.`)}</p>
          <div className="mt-5 grid gap-2.5 not-lg:hidden">
            <Link href={`/pesan/${pkg.slug}`} className="btn btn-main">{t("Pesan paket ini", "Book this package")}</Link>
            <WishlistButton slug={pkg.slug} name={pkg.name} saved={saved.has(pkg.slug)} returnTo={`/paket/${pkg.slug}`} wide />
          </div>
        </aside>

        <div className="pt-6 pb-10 lg:pt-16 lg:pb-24">
          {pkg.cities.length > 1 && <RouteLine cities={pkg.cities} itinerary={pkg.itinerary} />}
          <Perks includes={pkg.includes} excludes={pkg.excludes} />
          <section className="mt-10 lg:mt-20">
            <h2 data-lines className="title-section mb-4 lg:mb-6">{t(`Rencana ${pkg.days} hari`, `${pkg.days}-day itinerary`)}</h2>
            <Itinerary days={pkg.itinerary} cities={pkg.cities} />
          </section>
          {reviews.length > 0 && (
            <section className="mt-10 lg:mt-20">
              <h2 data-lines className="title-section mb-4 lg:mb-5">{t("Ulasan", "Reviews")}</h2>
              <ReviewList reviews={reviews} />
            </section>
          )}
        </div>
      </div>

      {/* Bilah harga ikut turun sampai isi paket ini habis, lalu tertinggal saat paket berikutnya muncul. */}
      <div className="page-bar lg:hidden">
        <p className="mr-auto leading-tight"><b className="price">{rupiah(pkg.price)}</b><span className="block text-sm text-slate">{t("per orang", "per person")}</span></p>
        <WishlistButton slug={pkg.slug} name={pkg.name} saved={saved.has(pkg.slug)} returnTo={`/paket/${pkg.slug}`} />
        <Link href={`/pesan/${pkg.slug}`} className="btn btn-main">{t("Pesan", "Book")}</Link>
      </div>

      {next !== pkg && (
        <NextRide
          href={`/paket/${next.slug}`} shared={`paket-${next.slug}`} photo={next.cover}
          state={t("Paket berikutnya", "Next package")} title={next.name} text={next.summary} detail={`${routeOf(next, lang)}, ${many(next.days, "hari", "day")}, ${rupiah(next.price)} ${t("per orang", "per person")}`} action={t("Lihat paketnya", "See this package")}
        />
      )}
    </PageTransition>
  );
}
