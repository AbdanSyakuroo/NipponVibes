import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/motion/page-transition";
import { BookingForm } from "@/components/booking-form";
import { requireUser } from "@/lib/auth";
import { addDays, todayInJakarta } from "@/lib/format";
import { findPackage } from "@/lib/packages";
import { MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Pesan perjalanan", robots: { index: false } };

export default async function BookPage({ params }: PageProps<"/pesan/[slug]">) {
  const { slug } = await params;
  const pkg = await findPackage(slug);
  if (!pkg) notFound();
  const user = await requireUser(`/pesan/${pkg.slug}`);
  const today = todayInJakarta();
  return (
    <PageTransition>
      <BookingForm
        slug={pkg.slug} name={pkg.name} cities={pkg.cities} price={pkg.price} days={pkg.days} userName={user.name}
        minDate={addDays(today, MIN_LEAD_DAYS)} maxDate={addDays(today, MAX_LEAD_DAYS)}
      />
    </PageTransition>
  );
}
