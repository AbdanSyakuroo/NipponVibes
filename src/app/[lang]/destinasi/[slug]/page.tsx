import type { Metadata } from "next";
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
import { getLeg, trainOf } from "@/content/rail";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { getWeather } from "@/lib/live";
import { departureOf, fareTo, listPackages } from "@/lib/packages";
import { Breadcrumbs, pageMeta } from "@/lib/seo";
import "@/app/styles/city.css";

type Props = PageProps<"/[lang]/destinasi/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, t } = await getLocale(), city = getDestination((await params).slug, lang);
  if (!city) return {};
  return pageMeta(`/destinasi/${city.slug}`, `${t("Wisata ke", "Travel to")} ${city.name}`, `${city.tagline}. ${city.intro[0]}`);
}

export default async function DestinationPage({ params }: Props) {
  const { lang, t, minutes } = await getLocale(), city = getDestination((await params).slug, lang);
  if (!city) notFound();

  const index = destinations[lang].indexOf(city);
  const previous = destinations[lang][index - 1];
  const next = destinations[lang][index + 1];
  // Di ujung jalur, keretanya berbalik arah.
  const to = next ?? previous!, back = next && previous, leg = getLeg(city.slug, to.slug);
  const [packages, weather] = await Promise.all([listPackages(lang), getWeather(city.coords)]);
  const matching = packages.filter((p) => p.cities.includes(city.slug));

  const [lead, ...rest] = city.intro;
  // Foto kecil tidak ikut rol besar, dan foto yang sudah tampil di bagian lain ditaruh paling belakang.
  const seen = (p: { id: string }) => [...city.views, ...city.highlights.map((h) => h.photo)].some((v) => v?.id === p.id);
  const gallery = city.gallery.filter((p) => photos[p.id].width > 900 && p.id !== city.views[0].id).sort((a, b) => Number(seen(a)) - Number(seen(b)));

  return (
    <PageTransition>
      <Breadcrumbs trail={[[t("Destinasi", "Cities"), "/destinasi"], [city.name, `/destinasi/${city.slug}`]]} />
      <SharedPhoto name={`kota-${city.slug}`}><CityHero city={city} weather={weather} fare={fareTo(packages, city.slug, lang)} /></SharedPhoto>

      <section className="wrap part page-sheet grid gap-9 not-lg:pt-8 md:grid-cols-[1.15fr_1fr] md:gap-11 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
        <div>
          <p className="font-display text-[1.3125rem] leading-[1.45] md:text-2xl lg:text-3xl lg:leading-[1.45]">{lead}</p>
          {rest.map((p) => <p key={p} className="mt-3 max-w-[64ch] text-slate lg:mt-4 lg:text-lg">{p}</p>)}
          <h2 className="mt-7 text-xl lg:mt-9">{t("Kapan sebaiknya datang", "When to come")}</h2>
          <p className="mt-1 mb-3 text-slate lg:mb-4">{city.season}.</p>
          <MonthStrip months={city.months} color={city.color} />
        </div>
        <div className="grid content-start gap-7 lg:gap-9">
          <StationSign city={city} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
            <dt className="text-slate">{t("Lama ideal", "Ideal stay")}</dt><dd className="font-bold">{city.stay}</dd>
            <dt className="text-slate">{t("Wajib dicoba", "Must try")}</dt><dd className="font-bold">{city.food}</dd>
          </dl>
          <StampCard slug={city.slug} />
        </div>
      </section>

      {matching.length > 0 && (
        <section id={t("paket", "packages")} className="scroll-mt-0 bg-mist">
          <div className="wrap part">
            <h2 data-lines className="title-section mb-5 md:mb-7 lg:mb-12">{t("Paket ke", "Packages to")} {city.name}</h2>
            <DepartureBoard departures={matching.map((p) => departureOf(p, lang))} />
          </div>
        </section>
      )}

      <section id={t("tempat", "places")} className="wrap part">
        <h2 data-lines className="title-section mb-5 md:mb-7 lg:mb-12">{t("Tiga tempat untuk memulai", "Three places to start")}</h2>
        <Highlights city={city} />
      </section>

      <div className="pb-12 md:pb-16 lg:pb-24"><Gallery items={gallery} name={city.name} video={city.video} /></div>
      <NextRide
        href={`/destinasi/${to.slug}`} shared={`kota-${to.slug}`} photo={{ ...to.views[0], name: to.name }}
        state={next ? t("Berikutnya", "Next") : t("Arah balik", "Heading back")} title={<>{to.name} <span lang="ja">{to.kanji}</span></>}
        text={to.tagline} detail={`${minutes(leg.minutes)}, ${trainOf(leg, lang)}`} action={`${t("Lanjut ke", "Continue to")} ${to.name}`}
      >
        {back && <p className="mt-2"><Link href={`/destinasi/${back.slug}`} className="link-light inline-flex min-h-11 items-center">{t("Kembali ke", "Back to")} {back.name}</Link></p>}
      </NextRide>
    </PageTransition>
  );
}
