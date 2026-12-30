import type { Metadata } from "next";
import { PageTransition } from "@/components/motion/page-transition";
import { Planner } from "@/components/planner";
import { parsePlan } from "@/content/planner";
import { getYenRate } from "@/lib/live";
import { listPackages } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/rencana", "Susun rute ke Jepang", "Pilih kota dan lama menginap, lihat waktu kereta serta perkiraan biaya perjalanan ke Jepang dalam rupiah.");

export default async function PlanPage({ searchParams }: PageProps<"/rencana">) {
  const [params, rate, packages] = await Promise.all([searchParams, getYenRate(), listPackages()]);
  const initial = parsePlan(params.rute ?? "tokyo.3,kyoto.3,osaka.2", params.gaya);
  return (
    <PageTransition>
      <Planner
        initial={initial}
        rate={rate}
        packages={packages.map(({ slug, name, days, price, cities }) => ({ slug, name, days, price, cities }))}
      />
    </PageTransition>
  );
}
