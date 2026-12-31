import type { CSSProperties } from "react";
import { Photo } from "@/components/photo";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { OWN_SIDE, requireDesk } from "@/lib/auth";
import { BOOKINGS } from "@/lib/bookings";
import { all, one } from "@/lib/db";
import type { Locale } from "@/i18n/locale";
import { todayInJakarta } from "@/lib/format";
import { listAllPackages } from "@/lib/packages";
import { tripOf } from "@/lib/trips";

/** Denah kursi satu keberangkatan, dua kursi di tiap sisi lorong seperti gerbong hijau. */
function Seats({ taken, max }: { taken: number; max: number }) {
  return (
    <span aria-hidden className="seats" style={{ "--rows": Math.ceil(max / 4) } as CSSProperties}>
      {Array.from({ length: max }, (_, i) => <i key={i} data-taken={i < taken || undefined} />)}
    </span>
  );
}

const inDays = (n: number, { t }: Locale) => (n === 0 ? t("Hari ini", "Today") : n === 1 ? t("Besok", "Tomorrow") : t(`${n} hari lagi`, `In ${n} days`));

export default async function AdminHome() {
  const say = await getLocale(), { lang, t, rupiah, longDate } = say;
  const { demo } = await requireDesk(lang);
  const now = Date.now(), today = todayInJakarta();
  const [totals, departures, packages] = await Promise.all([
    one<{ revenue: number; recent: number; paid: number; waiting: number; users: number; unread: number; asked: number }>(
      `SELECT
        (SELECT COALESCE(SUM(total), 0) FROM bookings WHERE status IN ('dibayar','selesai') AND ${OWN_SIDE}) AS revenue,
        (SELECT COALESCE(SUM(total), 0) FROM bookings WHERE status IN ('dibayar','selesai') AND paid_at >= ? AND ${OWN_SIDE}) AS recent,
        (SELECT COUNT(*) FROM bookings WHERE status IN ('dibayar','selesai') AND ${OWN_SIDE}) AS paid,
        (SELECT COUNT(*) FROM bookings WHERE status = 'menunggu' AND expires_at > ? AND ${OWN_SIDE}) AS waiting,
        (SELECT COUNT(*) FROM users WHERE demo IS ?) AS users,
        (SELECT COUNT(*) FROM messages WHERE read_at IS NULL AND demo IS ?) AS unread,
        (SELECT COUNT(*) FROM quotes WHERE status = 'menunggu' AND depart_on > ? AND ${OWN_SIDE}) AS asked`,
      [demo, Date.parse(`${today.slice(0, 7)}-01T00:00:00+07:00`), demo, demo, now, demo, demo, demo, today, demo],
    ),
    all<{ package_slug: string; route: string | null; quote_id: number | null; depart_on: string; guests: number }>(
      `SELECT package_slug, route, quote_id, depart_on, SUM(guests) AS guests FROM ${BOOKINGS}
       WHERE status = 'dibayar' AND depart_on >= ? AND ${OWN_SIDE} GROUP BY package_slug, quote_id, depart_on ORDER BY depart_on LIMIT 10`,
      [today, demo],
    ),
    listAllPackages(lang),
  ]);
  const seats = new Map(packages.map((p) => [p.slug, p.seats]));
  const stats: [label: string, value: number, href?: string][] = [
    [t("Rute menunggu harga", "Routes awaiting a price"), totals!.asked, "/admin/penawaran?status=menunggu"],
    [t("Pesanan dibayar", "Paid bookings"), totals!.paid, "/admin/pesanan?status=dibayar"],
    [t("Menunggu bayar", "Awaiting payment"), totals!.waiting, "/admin/pesanan?status=menunggu"],
    [t("Pesan belum dibaca", "Unread messages"), totals!.unread, "/admin/pesan"],
    [t("Pengguna", "Users"), totals!.users],
  ];
  return (
    <>
      <h1 className="title-section">{t("Ringkasan", "Overview")}</h1>
      <dl className="mt-6 grid overflow-hidden rounded-2xl bg-white xl:grid-cols-[1.35fr_2fr]">
        <div className="on-night relative flex min-h-48 flex-col justify-end overflow-hidden bg-night p-6 text-white sm:p-8">
          <Photo id="kereta" alt="" sizes="(min-width: 1280px) 40vw, 100vw" className="object-cover" />
          <span aria-hidden className="shade-card !h-full" />
          <dt className="relative font-bold">{t("Pendapatan", "Revenue")}</dt>
          <dd className="relative mt-1 price text-[clamp(1.375rem,7.6vw,1.875rem)]">{rupiah(totals!.revenue)}</dd>
          <dd className="relative mt-0.5">{rupiah(totals!.recent)} {t("bulan ini", "this month")}</dd>
        </div>
        <div className="grid grid-cols-2 gap-px bg-rule">
          {stats.map(([label, value, href]) => (
            <div key={label} className="relative bg-white p-5 transition-colors first:col-span-2 first:flex first:items-center first:justify-between first:gap-4 has-[a]:hover:bg-mist sm:p-7 sm:first:py-5">
              <dt className="text-slate">{href ? <Link href={href} className="after:absolute after:inset-0">{label}</Link> : label}</dt>
              <dd className="mt-1 price text-3xl tabular-nums">{value}</dd>
            </div>
          ))}
        </div>
      </dl>
      <h2 className="title-item mt-12">{t("Keberangkatan terdekat", "Next departures")}</h2>
      {departures.length ? (
        <ul className="departures mt-5">
          {departures.map((d) => {
            const max = Math.max(seats.get(d.package_slug) ?? 0, d.guests), trip = tripOf(d, lang), cover = trip?.cover;
            const left = inDays(Math.round((Date.parse(d.depart_on) - Date.parse(today)) / 864e5), say);
            return (
              <li key={d.package_slug + d.depart_on + d.quote_id}>
                <div className="departure-photo">{cover && <Photo id={cover.id} alt="" sizes="(min-width: 48rem) 20rem, 40vw" className="object-cover" />}</div>
                <div className="departure-what">
                  <p className="sign departure-sign">{left}</p>
                  <p className="departure-name">{trip?.name ?? d.package_slug}</p>
                  <p className="text-slate">{longDate(d.depart_on)}<span className="departure-left">, {left.toLowerCase()}</span></p>
                </div>
                <div className="departure-seats">{!d.quote_id && <Seats taken={d.guests} max={max} />}<p>{d.quote_id ? t(`${d.guests} orang, rute sendiri`, `${d.guests} ${d.guests === 1 ? "person" : "people"}, own route`) : d.guests >= max ? t(`Penuh, ${max} kursi`, `Full, ${max} seats`) : t(`${d.guests} dari ${max} kursi terisi`, `${d.guests} of ${max} seats taken`)}</p></div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-5 rounded-2xl bg-white p-6 text-slate">{t("Belum ada pesanan yang dibayar. Keberangkatan akan muncul di sini.", "No paid bookings yet. Departures will appear here.")}</p>}
    </>
  );
}
