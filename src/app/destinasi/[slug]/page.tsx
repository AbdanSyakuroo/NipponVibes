import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CityHero } from "@/components/city-hero";
import { DepartureBoard } from "@/components/departure-board";
import { Gallery } from "@/components/gallery";
import { Highlights } from "@/components/highlights";
import { MonthStrip } from "@/components/months";
import { PageTransition, SharedPhoto } from "@/components/motion/page-transition";
import { NextRide } from "@/components/next-ride";
import { StampCard } from "@/components/stamps";
import { StationSign } from "@/components/station-sign";
import { destinations, getDestination } from "@/content/destinations";
import photos from "@/content/photos.json";
import { formatMinutes, getLeg } from "@/content/rail";
import { getWeather } from "@/lib/live";
import { departureOf, fareTo, listPackages } from "@/lib/packages";
import { Breadcrumbs, pageMeta } from "@/lib/seo";

type Props = PageProps<"/destinasi/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = getDestination((await params).slug);
  if (!city) return {};
  return pageMeta(`/destinasi/${city.slug}`, `Wisata ke ${city.name}`, `${city.tagline}. ${city.intro[0]}`, city.cover.src);
}

export default async function DestinationPage({ params }: Props) {
  const city = getDestination((await params).slug);
  if (!city) notFound();

  const index = destinations.indexOf(city);
  const previous = destinations[index - 1];
  const next = destinations[index + 1];
  // Di ujung jalur, keretanya berbalik arah.
  const to = next ?? previous!, back = next && previous;
  const [packages, weather] = await Promise.all([listPackages(), getWeather(city.coords)]);
  const matching = packages.filter((p) => p.cities.includes(city.slug));

  const [lead, ...rest] = city.intro;
  // Foto kecil tidak ikut rol besar, dan foto yang sudah tampil di bagian lain ditaruh paling belakang.
  const seen = (p: { id: string }) => [...city.views, ...city.highlights.map((h) => h.photo)].some((v) => v?.id === p.id);
  const gallery = city.gallery.filter((p) => photos[p.id].width > 900 && p.id !== city.views[0].id).sort((a, b) => Number(seen(a)) - Number(seen(b)));

  return (
    <PageTransition>
      <Breadcrumbs trail={[["Destinasi", "/destinasi"], [city.name, `/destinasi/${city.slug}`]]} />
      <SharedPhoto name={`kota-${city.slug}`}><CityHero city={city} weather={weather} fare={fareTo(packages, city.slug)} /></SharedPhoto>

      <section className="wrap part grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
        <div>
          <p className="font-display text-2xl leading-[1.5] sm:text-3xl sm:leading-[1.45]">{lead}</p>
          {rest.map((p) => <p key={p} className="mt-4 max-w-[64ch] text-lg text-slate">{p}</p>)}
          <h2 className="mt-9 text-xl">Kapan sebaiknya datang</h2>
          <p className="mt-1 mb-4 text-slate">{city.season}.</p>
          <MonthStrip months={city.months} color={city.color} />
        </div>
        <div className="grid content-start gap-9">
          <StationSign city={city} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
            <dt className="text-slate">Lama ideal</dt><dd className="font-bold">{city.stay}</dd>
            <dt className="text-slate">Wajib dicoba</dt><dd className="font-bold">{city.food}</dd>
          </dl>
          <StampCard slug={city.slug} />
        </div>
      </section>

      {matching.length > 0 && (
        <section id="paket" className="scroll-mt-0 bg-mist">
          <div className="wrap part">
            <h2 data-lines className="title-section mb-12">Paket ke {city.name}</h2>
            <DepartureBoard departures={matching.map(departureOf)} />
          </div>
        </section>
      )}

      <section id="tempat" className="wrap part">
        <h2 data-lines className="title-section mb-12">Tiga tempat untuk memulai</h2>
        <Highlights city={city} />
      </section>

      <div className="pb-16 sm:pb-20 lg:pb-24"><Gallery items={gallery} name={city.name} video={city.video} /></div>
      <NextRide
        href={`/destinasi/${to.slug}`} shared={`kota-${to.slug}`} photo={{ ...to.views[0], name: to.name }}
        state={next ? "Berikutnya" : "Arah balik"} title={<>{to.name} <span lang="ja">{to.kanji}</span></>}
        text={to.tagline} detail={`${formatMinutes(getLeg(city.slug, to.slug).minutes)}, ${getLeg(city.slug, to.slug).train}`} action={`Lanjut ke ${to.name}`}
      >
        {back && <p className="mt-2"><Link href={`/destinasi/${back.slug}`} className="link-light inline-flex min-h-11 items-center">Kembali ke {back.name}</Link></p>}
      </NextRide>
    </PageTransition>
  );
}
