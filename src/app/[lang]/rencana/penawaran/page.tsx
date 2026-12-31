import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageTransition } from "@/components/motion/page-transition";
import { QuoteForm } from "@/components/quote-form";
import { QuoteWay } from "@/components/quote-way";
import { namesOf } from "@/content/cities";
import { costOf, daysOf, MAX_TRIP_DAYS, MIN_TRIP_DAYS, parsePlan, planQuery, routeText, styles } from "@/content/planner";
import { Link } from "@/i18n/client";
import { readParams } from "@/i18n/routes";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { addDays, todayInJakarta } from "@/lib/format";
import { getYenRate } from "@/lib/live";
import { MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "@/lib/pricing";
import { privateMeta } from "@/lib/seo";
import { ownTrip } from "@/lib/trips";

export const generateMetadata = () => privateMeta({ id: "Minta penawaran", en: "Ask for a quote" });

export default async function QuoteRequest({ searchParams }: PageProps<"/[lang]/rencana/penawaran">) {
  const say = await getLocale(), { lang, t, to, many } = say, params = readParams(await searchParams, lang);
  const plan = parsePlan(params.rute, params.gaya), days = daysOf(plan), back = `/rencana?${planQuery(plan)}`;
  if (days < MIN_TRIP_DAYS || days > MAX_TRIP_DAYS) redirect(to(days ? back : "/rencana"));
  const user = await requireUser(`/rencana/penawaran?${planQuery(plan)}`, lang), rate = await getYenRate();
  const trip = ownTrip(routeText(plan), lang), today = todayInJakarta(), style = styles.find((s) => s.id === plan.style)!;
  return (
    <PageTransition>
      <div className="wrap pt-5 pb-10 md:pt-6 lg:pt-10 lg:pb-24">
        <Link href={back} className="go font-bold max-md:hidden"><ChevronLeft aria-hidden className="-ml-1 size-5" />{t("Ubah rutenya", "Change the route")}</Link>
        <h1 className="title-page md:mt-2">{t("Minta penawaran", "Ask for a quote")}</h1>
        <p className="mt-2 text-slate lg:mt-3 lg:text-lg">{namesOf(trip.cities)}, {many(days, "hari", "day")}. {t("Harganya kami kirim ke halaman Perjalanan saya.", "We send the price to your My trips page.")} <Link href={back} className="link md:hidden">{t("Ubah rutenya", "Change the route")}</Link></p>
        <QuoteWay at={0} say={say} />
        <QuoteForm
          route={routeText(plan)} style={plan.style} styleName={style.name[lang]} label={trip.label} cities={trip.cities} cover={trip.cover.id} days={days} userName={user.name}
          estimate={rate && Math.round((costOf(plan).total * rate.rate) / 1000) * 1000} minDate={addDays(today, MIN_LEAD_DAYS)} maxDate={addDays(today, MAX_LEAD_DAYS)}
        />
      </div>
    </PageTransition>
  );
}
