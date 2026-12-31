import { notFound } from "next/navigation";
import { PageTransition } from "@/components/motion/page-transition";
import { BookingForm } from "@/components/booking-form";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { addDays, todayInJakarta } from "@/lib/format";
import { findPackage } from "@/lib/packages";
import { MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "@/lib/pricing";
import { privateMeta } from "@/lib/seo";

export const generateMetadata = () => privateMeta({ id: "Pesan perjalanan", en: "Book a trip" });

export default async function BookPage({ params }: PageProps<"/[lang]/pesan/[slug]">) {
  const { slug } = await params, { lang } = await getLocale();
  const pkg = await findPackage(slug, lang);
  if (!pkg) notFound();
  const user = await requireUser(`/pesan/${pkg.slug}`, lang);
  const today = todayInJakarta();
  return (
    <PageTransition>
      <BookingForm
        slug={pkg.slug} name={pkg.name} cover={pkg.cover.id} cities={pkg.cities} price={pkg.price} days={pkg.days} userName={user.name}
        minDate={addDays(today, MIN_LEAD_DAYS)} maxDate={addDays(today, MAX_LEAD_DAYS)}
      />
    </PageTransition>
  );
}
