import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/motion/page-transition";
import { NextRide } from "@/components/next-ride";
import { PackageGrid } from "@/components/package-grid";
import { Photo } from "@/components/photo";
import { StampBook } from "@/components/stamps";
import { Status } from "@/components/status";
import { getDestination } from "@/content/destinations";
import { getTravelPackage } from "@/content/packages";
import { requireUser } from "@/lib/auth";
import { bookingsOf, shownStatus, type Booking } from "@/lib/bookings";
import { longDate, rupiah, todayInJakarta } from "@/lib/format";
import { listPackages, packageName, wishlistOf } from "@/lib/packages";

export const metadata: Metadata = { title: "Perjalanan saya", robots: { index: false } };

export default async function Account() {
  const user = await requireUser("/akun");
  const [bookings, packages, saved] = await Promise.all([bookingsOf(user.id), listPackages(), wishlistOf(user.id)]);
  const wished = packages.filter((p) => saved.has(p.slug));
  const today = todayInJakarta();
  const live = (b: Booking) => ["menunggu", "dibayar"].includes(shownStatus(b));
  const trip = bookings.filter((b) => live(b) && b.depart_on >= today).sort((a, b) => a.depart_on.localeCompare(b.depart_on))[0];
  const cover = trip ? getTravelPackage(trip.package_slug)?.cover : undefined;
  const left = trip ? Math.round((Date.parse(trip.depart_on) - Date.parse(today)) / 864e5) : 0;

  return (
    <PageTransition>
      <div className="wrap pt-10 pb-16 lg:pt-14 lg:pb-24">
        <h1 className="title-page">Perjalanan saya</h1>
        <p className="mt-2 text-slate">{user.name}, {user.email}</p>

        <div className="mt-8">
          {trip && cover ? (
            <NextRide
              boxed href={`/akun/pesanan/${trip.code}`} photo={cover} state="Berangkat" title={left > 0 ? `${left} hari lagi` : "Hari ini"} text={packageName(trip.package_slug)}
              detail={`${longDate(trip.depart_on)} sampai ${longDate(trip.return_on)}, ${trip.guests} orang`} action={trip.status === "menunggu" ? "Bayar pesanan ini" : "Buka tiketnya"}
            />
          ) : (
            <NextRide
              boxed train href="/paket" photo={{ id: "fuji-danau", alt: "Kereta cepat putih melintas di atas Danau Kawaguchi saat fajar, dengan Gunung Fuji di belakangnya" }}
              state="Berangkat" title="Belum ada jadwal" text="Setelah Anda memesan, hitungan hari dan tiketnya muncul di sini." action="Pilih paket"
            />
          )}
        </div>

        <h2 className="title-section mt-14">Pesanan</h2>
        {bookings.length ? (
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {bookings.map((b) => {
              const pack = getTravelPackage(b.package_slug);
              return (
                <li key={b.id} className="relative flex items-center gap-5 py-5 sm:gap-7">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-mist sm:h-24 sm:w-36">{pack && <Photo id={pack.cover.id} alt="" sizes="9rem" />}</div>
                  <div className="flex grow flex-wrap items-center justify-between gap-x-8 gap-y-3">
                    <div>
                      <h3 className="text-xl"><Link href={`/akun/pesanan/${b.code}`} className="card-link">{packageName(b.package_slug)}</Link></h3>
                      <p className="mt-1">{longDate(b.depart_on)} sampai {longDate(b.return_on)}, {b.guests} orang</p>
                      <p className="text-slate">{pack?.cities.map((c) => getDestination(c)!.name).join(", ")}</p>
                    </div>
                    <div className="grid justify-items-start gap-1.5 sm:justify-items-end"><Status value={shownStatus(b)} /><p className="price">{rupiah(b.total)}</p></div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-4 text-slate">Belum ada pesanan. Mulai dari memilih paket.</p>}

        <h2 className="title-section mt-14">Paket tersimpan</h2>
        {wished.length ? (
          <div className="mt-6"><PackageGrid packages={wished} saved={saved} returnTo="/akun" /></div>
        ) : <p className="mt-4 text-slate">Tekan ikon hati di sebuah paket untuk menyimpannya di sini.</p>}

        <h2 className="title-section mt-14">Stempel stasiun</h2>
        <StampBook />
      </div>
    </PageTransition>
  );
}
