import { BookingControls } from "@/components/admin-forms";
import { Status, statusName } from "@/components/status";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { requireDesk } from "@/lib/auth";
import { BOOKINGS, shownStatus, type Booking, type ShownStatus } from "@/lib/bookings";
import { all } from "@/lib/db";
import { readParams } from "@/i18n/routes";
import { tripName } from "@/lib/trips";

const order: ShownStatus[] = ["menunggu", "dibayar", "selesai", "dibatalkan", "kedaluwarsa"];

export default async function AdminBookings({ searchParams }: PageProps<"/[lang]/admin/pesanan">) {
  const { lang, t, many, rupiah, longDate, dateTime } = await getLocale();
  const { demo } = await requireDesk(lang);
  const { status } = readParams(await searchParams, lang);
  const wanted = order.find((s) => s === status);
  const rows = await all<Booking & { email: string }>(
    `SELECT b.*, u.email FROM ${BOOKINGS} b JOIN users u ON u.id = b.user_id WHERE u.demo IS ? ORDER BY b.created_at DESC LIMIT 200`, [demo],
  );
  const bookings = rows.map((b) => ({ ...b, shown: shownStatus(b) }));
  const list = wanted ? bookings.filter((b) => b.shown === wanted) : bookings;
  const filters = [{ key: undefined, label: t("Semua", "All"), n: bookings.length }, ...order.map((s) => ({ key: s, label: statusName(s, lang), n: bookings.filter((b) => b.shown === s).length }))].filter((f) => !f.key || f.n > 0 || f.key === wanted);
  return (
    <>
      <h1 className="title-section">{t("Pesanan", "Bookings")}</h1>
      <nav aria-label={t("Saring status", "Filter by status")} className="mt-5 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f.label} href={f.key ? `/admin/pesanan?status=${f.key}` : "/admin/pesanan"} aria-current={f.key === wanted ? "true" : undefined} className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-bold transition-colors hover:bg-rule aria-[current]:bg-ink aria-[current]:text-white">
            {f.label}<span className="font-normal tabular-nums">{f.n}</span>
          </Link>
        ))}
      </nav>
      {list.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate">{wanted ? t("Tidak ada pesanan dengan status ini.", "No bookings with this status.") : t("Belum ada pesanan masuk.", "No bookings yet.")}</p>}
      <ul className="mt-6 grid gap-3">
        {list.map((b) => (
          <li key={b.id} className="grid gap-x-8 gap-y-3 rounded-2xl bg-white p-4 md:gap-y-4 md:p-6 md:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_13rem_11rem] xl:items-center">
            <div className="min-w-0"><p className="text-lg font-bold">{tripName(b, lang)}</p><p>{longDate(b.depart_on)}, {many(b.guests, "orang", "person", "people")}</p><p className="text-sm text-slate">{b.code}, {t("dipesan", "booked")} {dateTime(b.created_at)}</p></div>
            <div className="min-w-0 break-words"><p className="font-bold">{b.contact_name}</p><p className="text-sm">{b.phone}<br />{b.email}</p>{b.notes && <p className="mt-1 text-sm text-slate">{t("Catatan", "Notes")}: {b.notes}</p>}</div>
            <div className="flex flex-wrap items-center gap-3 xl:flex-col xl:items-end xl:gap-1.5"><Status value={b.shown} /><p className="font-display text-xl tracking-tight">{rupiah(b.total)}</p></div>
            <BookingControls id={b.id} status={b.shown} code={b.code} />
          </li>
        ))}
      </ul>
    </>
  );
}
