import { PageTransition } from "@/components/motion/page-transition";
import { Planner } from "@/components/planner";
import type { DestinationSlug } from "@/content/cities";
import { destinations } from "@/content/destinations";
import { parsePlan } from "@/content/planner";
import { getLocale } from "@/i18n/server";
import { readParams } from "@/i18n/routes";
import { getYenRate } from "@/lib/live";
import { listPackages } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta("/rencana", { id: "Susun rute ke Jepang", en: "Plan your route in Japan" }, {
  id: "Pilih kota dan lama menginap, lihat waktu kereta serta perkiraan biaya perjalanan ke Jepang dalam rupiah.",
  en: "Choose your cities and how long to stay, then see the train times and an estimate of what the trip to Japan costs.",
});

export default async function PlanPage({ searchParams }: PageProps<"/[lang]/rencana">) {
  const { lang } = await getLocale();
  const [query, rate, packages] = await Promise.all([searchParams, getYenRate(), listPackages(lang)]);
  const params = readParams(query, lang);
  const initial = parsePlan(params.rute ?? "tokyo.3,kyoto.3,osaka.2", params.gaya);
  return (
    <PageTransition>
      <Planner
        initial={initial}
        rate={rate}
        packages={packages.map(({ slug, name, days, price, cities }) => ({ slug, name, days, price, cities }))}
        stays={Object.fromEntries(destinations[lang].map((d) => [d.slug, d.stay])) as Record<DestinationSlug, string>}
      />
    </PageTransition>
  );
}
