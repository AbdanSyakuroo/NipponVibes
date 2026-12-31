import { notFound } from "next/navigation";
import { CalendarPlus, ChevronLeft } from "lucide-react";
import { PageTransition } from "@/components/motion/page-transition";
import { CancelButton, PaymentForm, PrintButton, ReviewForm } from "@/components/booking-actions";
import { Countdown } from "@/components/countdown";
import { Itinerary } from "@/components/itinerary";
import { FeaturedReviews } from "@/components/reviews";
import { Status } from "@/components/status";
import { Ticket } from "@/components/ticket";
import { addons } from "@/content/addons";
import { methods } from "@/content/payments";
import { styles } from "@/content/planner";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { canReview, findBooking, shownStatus } from "@/lib/bookings";
import { all } from "@/lib/db";
import { todayInJakarta } from "@/lib/format";
import type { Review } from "@/lib/packages";
import { askAgain } from "@/lib/quotes";
import { privateMeta } from "@/lib/seo";
import { tripOf } from "@/lib/trips";
import "@/app/styles/order.css";

export const generateMetadata = () => privateMeta({ id: "Detail pesanan", en: "Booking details" });

export default async function BookingPage({ params }: PageProps<"/[lang]/akun/pesanan/[code]">) {
  const { code } = await params, { lang, t, to, many, rupiah, longDate, dateTime } = await getLocale();
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`, lang);
  const booking = await findBooking(code, user.id);
  if (!booking) notFound();

  const status = shownStatus(booking);
  const chosen: string[] = JSON.parse(booking.addons);
  const extras = addons.filter((a) => chosen.includes(a.id)).map((a) => a.name[lang]);
  const reviews = await all<Review>("SELECT r.*, ? AS author, ? AS route FROM reviews r WHERE booking_id = ?", [booking.contact_name, booking.route, booking.id]);

  const left = Math.round((Date.parse(booking.depart_on) - Date.parse(todayInJakarta())) / 864e5);
  const trip = tripOf(booking, lang), own = booking.route && booking.style ? { route: booking.route, style: booking.style } : undefined;

  // Yang sudah tertulis di tiketnya tidak diulang.
  const rows: [string, string][] = [
    [t("Nomor HP", "Mobile number"), booking.phone],
    ...(own ? [
      [t("Gaya perjalanan", "Travel style"), styles.find((s) => s.id === own.style)!.name[lang]] as [string, string],
    ] : [
      [t("Tambahan", "Extras"), extras.join(", ") || t("Tidak ada", "None")] as [string, string],
      [t("Jenis perjalanan", "Type of trip"), booking.business ? t("Bisnis", "Business") : t("Liburan", "Holiday")] as [string, string],
    ]),
    ...(booking.payment_method ? [[t("Dibayar lewat", "Paid by"), methods.find((m) => m.value === booking.payment_method)?.name[lang] ?? booking.payment_method] as [string, string]] : []),
    ...(booking.notes ? [[t("Catatan", "Notes"), booking.notes] as [string, string]] : []),
  ];

  return (
    <PageTransition>
      <div className="wrap pt-5 pb-10 md:pt-6 md:pb-14 print:pt-0 lg:pt-10 lg:pb-24">
        <div className="no-print">
          <Link href="/akun" className="go font-bold max-md:hidden"><ChevronLeft aria-hidden className="-ml-1 size-5" />{t("Semua pesanan", "All bookings")}</Link>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-2 lg:gap-y-3"><h1 className="title-page">{trip?.name ?? booking.package_slug}</h1><Status value={status} /></div>
        </div>

        <div className="order">
          <Ticket booking={booking} fresh={booking.paid_at !== null && Date.now() - booking.paid_at < 15_000} />
          <aside className="order-next no-print">
            {status === "menunggu" && (
              <>
                <p className="sign next-sign"><span>{t("Sisa waktu membayar", "Time left to pay")}</span><b><Countdown until={booking.expires_at} /></b></p>
                <p className="mt-4 mb-5">{t("Bayar sebelum", "Pay before")} <b>{dateTime(booking.expires_at)}</b>. {own ? t("Setelah itu pesanannya batal.", "After that the booking is cancelled.") : t("Setelah itu kursi Anda dilepas.", "After that your seats are released.")}</p>
                <PaymentForm code={booking.code} total={rupiah(booking.total)} />
                <div className="mt-3"><CancelButton code={booking.code} own={!!own} /></div>
              </>
            )}
            {status === "dibayar" && (
              <>
                <p className="sign next-sign"><span>{t("Berangkat", "Departs")}</span><b>{left > 0 ? t(`${left} hari lagi`, `In ${many(left, "", "day")}`) : left === 0 ? t("Hari ini", "Today") : longDate(booking.depart_on)}</b></p>
                <div className="mt-5 grid gap-2.5">
                  <a href={to(`/akun/pesanan/${booking.code}/kalender`)} download className="btn btn-main"><CalendarPlus aria-hidden className="size-5" />{t("Simpan ke kalender", "Save to calendar")}</a>
                  <PrintButton />
                </div>
                <p className="mt-5 text-slate">{t("Perlu mengubah tanggal atau membatalkan?", "Need to change the date or cancel?")} <Link href="/kontak" className="link">{t("Hubungi kami", "Contact us")}</Link> {t("dan sertakan kode pesanan.", "and include your booking code.")}</p>
              </>
            )}
            {status === "selesai" && (
              <>
                <p className="font-display text-xl leading-snug lg:text-2xl">{t("Terima kasih sudah berjalan bersama kami.", "Thank you for travelling with us.")}</p>
                <div className="mt-5 grid gap-2.5"><Link href="/paket" className="btn btn-main">{t("Pilih perjalanan berikutnya", "Choose your next trip")}</Link><PrintButton /></div>
              </>
            )}
            {(status === "kedaluwarsa" || status === "dibatalkan") && (
              <>
                <p className="text-lg">{status === "kedaluwarsa" ? own ? t("Batas waktu pembayaran sudah lewat.", "The payment deadline has passed.") : t("Batas waktu pembayaran sudah lewat dan kursi sudah dilepas.", "The payment deadline has passed and your seats have been released.") : t("Pesanan ini sudah dibatalkan.", "This booking has been cancelled.")}</p>
                <Link href={own ? askAgain(own) : `/pesan/${booking.package_slug}`} className="btn btn-main mt-5 w-full">{own ? t("Minta harga baru", "Ask for a new price") : t("Pesan ulang", "Book again")}</Link>
              </>
            )}
          </aside>
          <section aria-labelledby="rincian" className="order-facts no-print">
            <h2 id="rincian" className="sr-only">{t("Rincian pesanan", "Booking details")}</h2>
            <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {booking.reply && <p className="mt-5 max-w-[65ch] break-words whitespace-pre-line text-slate">{booking.reply}</p>}
          </section>
        </div>

        {canReview(booking) && (
          <section className="cloth cloth-inset on-night no-print mt-12 lg:mt-20">
            <h2 className="title-section">{reviews.length ? t("Ulasan Anda", "Your review") : t("Bagaimana perjalanannya?", "How was the trip?")}</h2>
            {reviews.length ? <FeaturedReviews reviews={reviews} fresh={Date.now() - reviews[0]!.created_at < 15_000} /> : <div className="mails"><ReviewForm code={booking.code} photo={trip?.cover.id} /></div>}
          </section>
        )}

        {trip && (status === "menunggu" || status === "dibayar") && (
          <section className="no-print mt-12 lg:mt-24">
            <h2 className="title-section mb-4 lg:mb-8">{t("Rencana perjalanan Anda", "Your itinerary")}</h2>
            <Itinerary days={trip.itinerary} cities={trip.cities} start={booking.depart_on} />
          </section>
        )}
      </div>
    </PageTransition>
  );
}
