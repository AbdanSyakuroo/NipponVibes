import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Star, X } from "lucide-react";
import { Itinerary } from "@/components/itinerary";
import { PageTransition, SharedPhoto } from "@/components/motion/page-transition";
import { NextRide } from "@/components/next-ride";
import { ReviewList } from "@/components/reviews";
import { RouteLine } from "@/components/route-line";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { WishlistButton } from "@/components/wishlist-button";
import { getTravelPackage } from "@/content/packages";
import { getUser } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { listPackages, listReviews, routeOf, wishlistOf } from "@/lib/packages";
import { absolute, Breadcrumbs, JsonLd, pageMeta } from "@/lib/seo";

type Props = PageProps<"/paket/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getTravelPackage((await params).slug);
  return p ? pageMeta(`/paket/${p.slug}`, `${p.name}: paket wisata ${p.days} hari`, `${p.summary} Paket ${p.days} hari dari Jakarta, sudah termasuk tiket pesawat, hotel bintang 3, dan pemandu berbahasa Indonesia.`, p.cover.src) : {};
}

export default async function PackagePage({ params }: Props) {
  const { slug } = await params;
  const packages = await listPackages(), index = packages.findIndex((p) => p.slug === slug), pkg = packages[index];
  if (!pkg) notFound();
  const next = packages[(index + 1) % packages.length]!;
  const [reviews, user] = await Promise.all([listReviews(slug), getUser()]);
  const saved = await wishlistOf(user?.id);

  const lists = [
    { title: "Sudah termasuk", items: pkg.includes, Icon: Check, tone: "text-ticket-deep" },
    { title: "Belum termasuk", items: pkg.excludes, Icon: X, tone: "text-slate" },
  ];

  return (
    <PageTransition>
      <Breadcrumbs trail={[["Paket", "/paket"], [pkg.name, `/paket/${pkg.slug}`]]} />
      <JsonLd data={{
        "@type": ["Product", "TouristTrip"], name: pkg.name, description: pkg.summary, image: absolute(pkg.cover.src), url: absolute(`/paket/${pkg.slug}`), brand: { "@type": "Brand", name: "NipponVibes" },
        offers: { "@type": "Offer", price: pkg.price, priceCurrency: "IDR", availability: "https://schema.org/InStock", url: absolute(`/paket/${pkg.slug}`) },
        itinerary: { "@type": "ItemList", itemListElement: pkg.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.text })) },
        ...(pkg.rating !== null && { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(pkg.rating.toFixed(1)), reviewCount: pkg.reviewCount } }),
      }} />
      <SharedPhoto name={`paket-${pkg.slug}`}>
        <Scene hero dim photos={[pkg.cover]} sizes="(max-aspect-ratio: 1/1) 63vh, 100vw" quality={60} className="h-[84svh] min-h-[32rem]">
          <div className="wrap absolute inset-x-0 bottom-8 sm:bottom-10">
            <div className="lg:max-w-[60%]">
              <h1 className="title-page">{pkg.name}</h1>
              <p className="mt-4 text-lg">{pkg.summary}</p>
              <p className="font-bold">{routeOf(pkg)}, {pkg.days} hari</p>
            </div>
          </div>
          <PauseButton className="absolute top-24 right-5 sm:right-8" />
        </Scene>
      </SharedPhoto>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[minmax(0,1fr)_23rem] xl:gap-x-20">
        {/* Harga dan tombol pesan ikut turun di samping, jadi selalu terjangkau saat rencananya dibaca. Di HP keduanya ada di bilah bawah. */}
        <aside className="plate relative z-10 mt-8 h-fit p-6 lg:sticky lg:top-24 lg:order-last lg:-mt-36 lg:mb-24 lg:p-7">
          <p className="max-lg:hidden"><b className="price text-3xl">{rupiah(pkg.price)}</b><span className="block text-slate">per orang, {pkg.days} hari</span></p>
          {pkg.rating !== null && (
            <p className="mb-3 flex items-center gap-1.5 font-bold lg:mt-3 lg:mb-0"><Star aria-hidden className="size-5 fill-lamp text-lamp" />{pkg.rating.toFixed(1).replace(".", ",")} dari {pkg.reviewCount} ulasan</p>
          )}
          <p className="text-sm text-slate lg:mt-4 lg:border-t lg:border-rule lg:pt-4">Maksimal {pkg.seats} orang per keberangkatan. Rombongan 5 orang ke atas hemat 5%, 8 orang ke atas hemat 10%.</p>
          <div className="mt-5 grid gap-2.5">
            <Link href={`/pesan/${pkg.slug}`} className="btn btn-main max-lg:hidden">Pesan paket ini</Link>
            <WishlistButton slug={pkg.slug} name={pkg.name} saved={saved.has(pkg.slug)} returnTo={`/paket/${pkg.slug}`} wide />
          </div>
        </aside>

        <div className="pt-10 pb-16 lg:pt-16 lg:pb-24">
          {pkg.cities.length > 1 && <RouteLine cities={pkg.cities} itinerary={pkg.itinerary} />}
          <div className="grid gap-x-12 gap-y-9 sm:grid-cols-2">
            {lists.map(({ title, items, Icon, tone }) => (
              <section key={title}>
                <h2 className="title-item">{title}</h2>
                <ul className="mt-4 grid gap-2.5">{items.map((t) => <li key={t} className="flex gap-3"><Icon aria-hidden className={`mt-1 size-5 shrink-0 ${tone}`} />{t}</li>)}</ul>
              </section>
            ))}
          </div>
          <section className="mt-14 lg:mt-20">
            <h2 data-lines className="title-section mb-6">Rencana {pkg.days} hari</h2>
            <Itinerary days={pkg.itinerary} cities={pkg.cities} />
          </section>
          {reviews.length > 0 && (
            <section className="mt-14 lg:mt-20">
              <h2 data-lines className="title-section mb-5">Ulasan</h2>
              <ReviewList reviews={reviews} />
            </section>
          )}
        </div>
      </div>

      {/* Bilah harga ikut turun sampai isi paket ini habis, lalu tertinggal saat paket berikutnya muncul. */}
      <div className="sticky bottom-0 z-30 flex items-center justify-between gap-4 bg-white px-5 py-3 shadow-[0_-1px_0_var(--color-rule)] sm:px-8 lg:hidden">
        <p className="leading-tight"><b className="price">{rupiah(pkg.price)}</b><span className="block text-sm text-slate">per orang</span></p>
        <Link href={`/pesan/${pkg.slug}`} className="btn btn-main">Pesan</Link>
      </div>

      {next !== pkg && (
        <NextRide
          href={`/paket/${next.slug}`} shared={`paket-${next.slug}`} photo={next.cover}
          state="Paket berikutnya" title={next.name} text={next.summary} detail={`${routeOf(next)}, ${next.days} hari, ${rupiah(next.price)} per orang`} action="Lihat paketnya"
        />
      )}
    </PageTransition>
  );
}
