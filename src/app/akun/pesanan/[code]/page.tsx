import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageTransition } from "@/components/motion/page-transition";
import { CancelButton, PaymentForm, PrintButton, ReviewForm } from "@/components/booking-actions";
import { ReviewList } from "@/components/reviews";
import { Status } from "@/components/status";
import { Ticket } from "@/components/ticket";
import { addons } from "@/content/packages";
import { requireUser } from "@/lib/auth";
import { canReview, findBooking, shownStatus } from "@/lib/bookings";
import { all } from "@/lib/db";
import { dateTime, longDate, rupiah } from "@/lib/format";
import { packageName, type Review } from "@/lib/packages";

export const metadata: Metadata = { title: "Detail pesanan", robots: { index: false } };

export default async function BookingPage({ params }: PageProps<"/akun/pesanan/[code]">) {
  const { code } = await params;
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`);
  const booking = await findBooking(code, user.id);
  if (!booking) notFound();

  const status = shownStatus(booking);
  const paid = status === "dibayar" || status === "selesai";
  const chosen: string[] = JSON.parse(booking.addons);
  const extras = addons.filter((a) => chosen.includes(a.id)).map((a) => a.name);
  const reviews = await all<Review>("SELECT r.*, ? AS author FROM reviews r WHERE booking_id = ?", [booking.contact_name, booking.id]);

  const rows: [string, string][] = [
    ["Kode pesanan", booking.code],
    ["Berangkat", longDate(booking.depart_on)],
    ["Pulang", longDate(booking.return_on)],
    ["Tamu", `${booking.guests} orang`],
    ["Pemesan", `${booking.contact_name}, ${booking.phone}`],
    ["Tambahan", extras.join(", ") || "Tidak ada"],
    ["Jenis perjalanan", booking.business ? "Bisnis" : "Liburan"],
    ...(booking.notes ? [["Catatan", booking.notes] as [string, string]] : []),
    ["Total", rupiah(booking.total)],
  ];

  return (
    <PageTransition>
      <div className="wrap pt-8 pb-16 print:pt-0 lg:pt-10 lg:pb-24">
        <div className="no-print">
          <Link href="/akun" className="go font-bold"><ChevronLeft aria-hidden className="-ml-1 size-5" />Semua pesanan</Link>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3"><h1 className="title-page">{packageName(booking.package_slug)}</h1><Status value={status} /></div>
        </div>
        {paid && <div className="mt-8 grid gap-6 print:mt-0"><Ticket booking={booking} fresh={booking.paid_at !== null && Date.now() - booking.paid_at < 15_000} /><div><PrintButton /></div></div>}

        <div className="no-print grid gap-10 pt-10 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <section>
          <h2 className="title-item">Rincian pesanan</h2>
          <dl className="mt-5 divide-y divide-rule border-y border-rule">
            {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-x-4 py-3 sm:grid-cols-[11rem_1fr]"><dt className="text-slate">{k}</dt><dd className="font-bold break-words">{v}</dd></div>)}
          </dl>
        </section>
        <section className={`h-fit rounded-2xl bg-mist p-6 empty:hidden sm:p-8 ${status === "menunggu" ? "max-lg:order-first" : ""}`}>
          {status === "menunggu" && (
            <>
              <p className="mb-6 text-lg">Bayar sebelum <b>{dateTime(booking.expires_at)}</b>. Setelah itu kursi Anda dilepas.</p>
              <PaymentForm code={booking.code} total={rupiah(booking.total)} />
              <div className="mt-3"><CancelButton code={booking.code} /></div>
            </>
          )}
          {(status === "kedaluwarsa" || status === "dibatalkan") && (
            <>
              <p>{status === "kedaluwarsa" ? "Batas waktu pembayaran sudah lewat dan kursi sudah dilepas." : "Pesanan ini sudah dibatalkan."}</p>
              <Link href={`/pesan/${booking.package_slug}`} className="btn btn-main mt-5">Pesan ulang</Link>
            </>
          )}
          {status === "selesai" && <p>Terima kasih sudah berjalan bersama kami.</p>}
          {status === "dibayar" && <p>Perlu mengubah tanggal atau membatalkan? <Link href="/kontak" className="link">Hubungi kami</Link> dan sertakan kode pesanan.</p>}
        </section>
      </div>

      {canReview(booking) && (
        <section className="no-print mt-16">
          <h2 className="title-section mb-6">{reviews.length ? "Ulasan Anda" : "Bagaimana perjalanannya?"}</h2>
          {reviews.length ? <ReviewList reviews={reviews} /> : <ReviewForm code={booking.code} />}
        </section>
      )}
      </div>
    </PageTransition>
  );
}
