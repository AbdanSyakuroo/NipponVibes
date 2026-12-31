import { Heart, LogOut, Ticket } from "lucide-react";
import { logout } from "@/actions/auth";
import { PageTransition } from "@/components/motion/page-transition";
import { NextRide } from "@/components/next-ride";
import { PackageGrid } from "@/components/package-grid";
import { Photo } from "@/components/photo";
import { RouteDots } from "@/components/route-dots";
import { StampBook } from "@/components/stamps";
import { QuoteState, Status } from "@/components/status";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { bookingsOf, shownStatus, type Booking } from "@/lib/bookings";
import { photoIn } from "@/content/alts";
import { todayInJakarta } from "@/lib/format";
import { listPackages, wishlistOf } from "@/lib/packages";
import { quotesOf, shownQuote } from "@/lib/quotes";
import { privateMeta } from "@/lib/seo";
import { ownTrip, tripName, tripOf } from "@/lib/trips";
import "@/app/styles/order.css";

export const generateMetadata = () => privateMeta({ id: "Perjalanan saya", en: "My trips" });

export default async function Account() {
  const { lang, t, many, rupiah, longDate, dateRange } = await getLocale();
  const user = await requireUser("/akun", lang);
  const [bookings, asked, packages, saved] = await Promise.all([bookingsOf(user.id), quotesOf(user.id), listPackages(lang), wishlistOf(user.id)]);
  // Yang sudah disetujui muncul sebagai pesanan. Yang menunggu jawaban didahulukan.
  const quotes = asked.map((q) => ({ ...q, shown: shownQuote(q) })).filter((q) => q.shown !== "disetujui").sort((a, b) => Number(b.shown === "ditawarkan") - Number(a.shown === "ditawarkan"));
  const offer = quotes.find((q) => q.shown === "ditawarkan");
  const wished = packages.filter((p) => saved.has(p.slug));
  const today = todayInJakarta();
  const live = (b: Booking) => ["menunggu", "dibayar"].includes(shownStatus(b));
  const trip = bookings.filter((b) => live(b) && b.depart_on >= today).sort((a, b) => a.depart_on.localeCompare(b.depart_on))[0];
  const cover = trip ? tripOf(trip, lang)?.cover : undefined;
  const left = trip ? Math.round((Date.parse(trip.depart_on) - Date.parse(today)) / 864e5) : 0;

  return (
    <PageTransition>
      <div className="wrap pt-5 pb-10 md:pt-7 md:pb-14 lg:pt-14 lg:pb-24">
        <h1 className="title-page">{t("Perjalanan saya", "My trips")}</h1>
        <p className="mt-2 text-slate not-lg:hidden">{user.name}, {user.email}</p>
        {/* Di komputer keluar dan admin ada di header. */}
        <div className="mt-3 flex items-center gap-3 lg:hidden">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-ink font-display text-xl text-white">{[...user.name][0]?.toUpperCase()}</span>
          <p className="min-w-0 grow leading-snug"><b className="block truncate">{user.name}</b><span className="block truncate text-sm text-slate">{user.email}</span></p>
          {user.role === "admin" && <Link href="/admin" className="btn btn-plain btn-small">Admin</Link>}
          <form action={logout.bind(null, lang)}><button className="btn btn-plain btn-small"><LogOut aria-hidden className="size-4" />{t("Keluar", "Sign out")}</button></form>
        </div>

        <div className="mt-5 lg:mt-8">
          {trip && cover ? (
            <NextRide
              boxed href={`/akun/pesanan/${trip.code}`} photo={cover} state={t("Berangkat", "Departs")} title={left > 0 ? t(`${left} hari lagi`, `In ${many(left, "", "day")}`) : t("Hari ini", "Today")} text={tripName(trip, lang)}
              detail={`${longDate(trip.depart_on)} ${t("sampai", "to")} ${longDate(trip.return_on)}, ${many(trip.guests, "orang", "person", "people")}`} action={trip.status === "menunggu" ? t("Bayar pesanan ini", "Pay for this booking") : t("Buka tiketnya", "Open the ticket")}
            />
          ) : offer ? (
            <NextRide
              boxed href={`/akun/penawaran/${offer.code}`} photo={ownTrip(offer.route, lang).cover} state={t("Penawaran", "Quote")} title={t("Harga siap", "Price ready")} text={`${ownTrip(offer.route, lang).name}, ${rupiah(offer.price!)}`}
              detail={`${dateRange(offer.depart_on, offer.return_on)}, ${many(offer.guests, "orang", "person", "people")}`} action={t("Lihat penawarannya", "See the quote")}
            />
          ) : (
            <NextRide
              boxed train href="/paket" photo={photoIn("fuji-danau", lang)}
              state={t("Berangkat", "Departs")} title={t("Belum ada jadwal", "Nothing scheduled")} text={t("Setelah Anda memesan, hitungan hari dan tiketnya muncul di sini.", "Once you book, the countdown and your ticket appear here.")} action={t("Pilih paket", "Choose a package")}
            />
          )}
        </div>

        {quotes.length > 0 && (
          <>
            <h2 className="title-section mt-12 lg:mt-20">{t("Penawaran rute", "Route quotes")}</h2>
            <ul className="orders">
              {quotes.map((q) => {
                const { name, cities, cover } = ownTrip(q.route, lang);
                return (
                  <li key={q.id} data-state={q.shown === "menunggu" ? undefined : q.shown} className="order-card">
                    <div className="order-photo"><Photo id={cover.id} alt="" sizes="12rem" /></div>
                    <div className="order-main">
                      <h3 className="title-item"><Link href={`/akun/penawaran/${q.code}`} className="card-link">{name}</Link></h3>
                      <p>{dateRange(q.depart_on, q.return_on)}, {many(q.guests, "orang", "person", "people")}</p>
                      <RouteDots cities={cities} className="mt-1.5" />
                    </div>
                    <div className="order-stub"><QuoteState value={q.shown} />{q.price && <p className="price">{rupiah(q.price)}</p>}</div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <h2 className="title-section mt-12 lg:mt-20">{t("Pesanan", "Bookings")}</h2>
        {bookings.length ? (
          <ul className="orders">
            {bookings.map((b) => {
              const pack = tripOf(b, lang), status = shownStatus(b);
              return (
                <li key={b.id} data-state={status} className="order-card">
                  <div className="order-photo">{pack && <Photo id={pack.cover.id} alt="" sizes="12rem" />}</div>
                  <div className="order-main">
                    <h3 className="title-item"><Link href={`/akun/pesanan/${b.code}`} className="card-link">{pack?.name ?? b.package_slug}</Link></h3>
                    <p>{dateRange(b.depart_on, b.return_on)}, {many(b.guests, "orang", "person", "people")}</p>
                    {pack && <RouteDots cities={pack.cities} className="mt-1.5" />}
                  </div>
                  <div className="order-stub"><Status value={status} /><p className="price">{rupiah(b.total)}</p></div>
                </li>
              );
            })}
          </ul>
        ) : <p className="no-ticket"><Ticket aria-hidden />{t("Belum ada pesanan. Mulai dari memilih paket.", "No bookings yet. Start by choosing a package.")}</p>}

        <h2 className="title-section mt-12 lg:mt-20">{t("Paket tersimpan", "Saved packages")}</h2>
        {wished.length ? (
          <div className="mt-6"><PackageGrid packages={wished} saved={saved} returnTo="/akun" /></div>
        ) : <p className="no-ticket"><Heart aria-hidden />{t("Tekan ikon hati di sebuah paket untuk menyimpannya di sini.", "Press the heart on a package to save it here.")}</p>}

        <h2 className="title-section mt-12 lg:mt-20">{t("Stempel stasiun", "Station stamps")}</h2>
        <StampBook />
      </div>
    </PageTransition>
  );
}
