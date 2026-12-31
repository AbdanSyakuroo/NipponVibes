import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Itinerary } from "@/components/itinerary";
import { PageTransition } from "@/components/motion/page-transition";
import { DropQuote, QuoteAnswer } from "@/components/quote-answer";
import { QuoteWay } from "@/components/quote-way";
import { QuoteState } from "@/components/status";
import { TicketFace } from "@/components/ticket-face";
import { getCity } from "@/content/cities";
import { parsePlan, stopsOf, styles } from "@/content/planner";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { askAgain, findQuote, shownQuote } from "@/lib/quotes";
import { privateMeta } from "@/lib/seo";
import { ownTrip } from "@/lib/trips";
import "@/app/styles/order.css";

export const generateMetadata = () => privateMeta({ id: "Penawaran rute", en: "Route quote" });

export default async function QuotePage({ params }: PageProps<"/[lang]/akun/penawaran/[code]">) {
  const { code } = await params, say = await getLocale(), { lang, t, many, rupiah, shortDate, dateTime } = say;
  const user = await requireUser(`/akun/penawaran/${encodeURIComponent(code)}`, lang);
  const quote = await findQuote(code, user.id);
  if (!quote) notFound();
  const status = shownQuote(quote), trip = ownTrip(quote.route, lang), open = status === "menunggu" || status === "ditawarkan";
  const booking = status === "disetujui" ? await one<{ code: string }>("SELECT code FROM bookings WHERE quote_id = ?", [quote.id]) : undefined;
  const people = many(quote.guests, "orang", "person", "people");
  const rows: [string, string][] = [
    [t("Lama tinggal", "Length of stay"), stopsOf(parsePlan(quote.route, quote.style)).map((s) => `${getCity(s.city.slug)!.name} ${many(s.days, "hari", "day")}`).join(", ")],
    [t("Gaya perjalanan", "Travel style"), styles.find((s) => s.id === quote.style)!.name[lang]],
    [t("Nomor HP", "Mobile number"), quote.phone],
    ...(quote.notes ? [[t("Catatan", "Notes"), quote.notes] as [string, string]] : []),
  ];
  return (
    <PageTransition>
      <div className="wrap pt-5 pb-10 md:pt-6 md:pb-14 lg:pt-10 lg:pb-24">
        <Link href="/akun" className="go font-bold max-md:hidden"><ChevronLeft aria-hidden className="-ml-1 size-5" />{t("Perjalanan saya", "My trips")}</Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-2 lg:gap-y-3"><h1 className="title-page">{trip.name}</h1><QuoteState value={status} /></div>
        {(open || booking) && <QuoteWay at={status === "menunggu" ? 1 : status === "ditawarkan" ? 2 : 3} say={say} />}

        <div className="order">
          <div data-tilt="4" data-void={(!open && !booking) || undefined} className="ticket-lift">
            <TicketFace
              label={t("Tiket sementara", "Provisional ticket")} title={trip.label} cities={trip.cities}
              cells={[
                { label: t("Berangkat", "Departs"), value: shortDate(quote.depart_on) },
                { label: t("Pulang", "Returns"), value: shortDate(quote.return_on) },
                { label: t("Pemesan", "Booked by"), value: quote.contact_name },
                { label: t("Tamu", "Guests"), value: people },
                quote.price ? { label: "Total", value: rupiah(quote.price) } : { label: "Total", value: t("Menunggu harga", "Awaiting price"), empty: true },
                { label: t("Kode permintaan", "Request code"), value: quote.code },
              ]}
            />
            <span aria-hidden className="glint" />
          </div>
          <aside className="order-next">
            {status === "menunggu" && (
              <>
                <p className="font-display text-xl leading-snug lg:text-2xl">{t("Kami sedang menghitung harganya.", "We are working out the price.")}</p>
                <p className="mt-3">{t("Begitu siap, harganya muncul di halaman ini dan ada titik merah di menu akun Anda. Kami belum mengirim email, jadi sempatkan membuka lagi.", "Once it is ready, the price appears on this page and a red dot shows on your account in the menu. We do not send emails yet, so please check back.")}</p>
                {quote.estimate && <p className="mt-3 text-slate">{t("Perkiraan awal", "First estimate")}: <b className="text-ink">{rupiah(quote.estimate)}</b> {t(`untuk ${people}, belum termasuk pesawat.`, `for ${people}, without flights.`)}</p>}
                <div className="mt-5"><DropQuote code={quote.code} ask={t("Batalkan permintaan ini?", "Cancel this request?")} label={t("Batalkan permintaan", "Cancel request")} /></div>
              </>
            )}
            {status === "ditawarkan" && (
              <>
                <p>{t(`Harga untuk ${people}`, `Price for ${people}`)}</p>
                <p className="quote-price">{rupiah(quote.price!)}</p>
                {quote.guests > 1 && <p className="mt-1 text-slate">{rupiah(Math.round(quote.price! / quote.guests))} {t("per orang", "per person")}</p>}
                <p lang={quote.lang} className="mt-4 border-t border-rule pt-4 break-words whitespace-pre-line">{quote.reply}</p>
                <p className="mt-4 border-t border-rule pt-4">{t("Berlaku sampai", "Valid until")} <b>{dateTime(quote.valid_until!)}</b>.</p>
                <QuoteAnswer code={quote.code} price={quote.price!} />
              </>
            )}
            {booking && (
              <>
                <p className="font-display text-xl leading-snug lg:text-2xl">{t("Harganya sudah Anda setujui.", "You accepted this price.")}</p>
                <Link href={`/akun/pesanan/${booking.code}`} className="btn btn-main mt-5 w-full">{t("Buka pesanannya", "Open the booking")}</Link>
              </>
            )}
            {!open && !booking && (
              <>
                <p className="text-lg">{{
                  kedaluwarsa: t("Masa berlakunya sudah habis. Rutenya masih tersimpan, tinggal minta harga baru.", "This has expired. Your route is still saved, so you only need to ask for a new price."),
                  ditolak: t("Anda menolak harga ini. Ubah rute atau gaya perjalanannya kalau ingin harga lain.", "You declined this price. Change the route or travel style if you would like a different one."),
                  dibatalkan: t("Permintaan ini sudah Anda batalkan.", "You cancelled this request."),
                  ditutup: t("Maaf, kami tidak bisa melayani rute ini pada tanggal tersebut. Coba tanggal atau rute lain.", "Sorry, we cannot run this route on those dates. Try another date or route."),
                }[status as "kedaluwarsa" | "ditolak" | "dibatalkan" | "ditutup"]}</p>
                <div className="mt-5 grid gap-2.5">
                  <Link href={askAgain(quote)} className="btn btn-main">{t("Minta harga baru", "Ask for a new price")}</Link>
                  <Link href={`/rencana?${askAgain(quote).split("?")[1]}`} className="btn btn-plain">{t("Ubah rutenya", "Change the route")}</Link>
                </div>
              </>
            )}
          </aside>
          <section aria-labelledby="rincian" className="order-facts">
            <h2 id="rincian" className="sr-only">{t("Rincian permintaan", "Request details")}</h2>
            <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
        </div>

        {open && (
          <section className="mt-12 lg:mt-24">
            <h2 className="title-section">{t("Usulan rencana harian", "Suggested itinerary")}</h2>
            <p className="mt-2 mb-4 max-w-[60ch] text-slate lg:mb-8">{t("Gambaran yang disusun dari rute Anda. Urutan dan tempatnya masih bisa berubah.", "An outline built from your route. The order and places may still change.")}</p>
            <Itinerary days={trip.itinerary} cities={trip.cities} start={quote.depart_on} />
          </section>
        )}
      </div>
    </PageTransition>
  );
}
