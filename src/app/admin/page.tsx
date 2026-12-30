import Link from "next/link";
import { Photo } from "@/components/photo";
import { getTravelPackage } from "@/content/packages";
import { requireAdmin } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { longDate, rupiah, todayInJakarta } from "@/lib/format";
import { listAllPackages, packageName } from "@/lib/packages";

export default async function AdminHome() {
  await requireAdmin();
  const now = Date.now();
  const [totals, departures, packages] = await Promise.all([
    one<{ revenue: number; paid: number; waiting: number; users: number; unread: number }>(
      `SELECT
        (SELECT COALESCE(SUM(total), 0) FROM bookings WHERE status IN ('dibayar','selesai')) AS revenue,
        (SELECT COUNT(*) FROM bookings WHERE status IN ('dibayar','selesai')) AS paid,
        (SELECT COUNT(*) FROM bookings WHERE status = 'menunggu' AND expires_at > ?) AS waiting,
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM messages WHERE read_at IS NULL) AS unread`,
      [now],
    ),
    all<{ package_slug: string; depart_on: string; guests: number }>(
      `SELECT package_slug, depart_on, SUM(guests) AS guests FROM bookings
       WHERE status = 'dibayar' AND depart_on >= ? GROUP BY package_slug, depart_on ORDER BY depart_on LIMIT 10`,
      [todayInJakarta()],
    ),
    listAllPackages(),
  ]);
  const seats = new Map(packages.map((p) => [p.slug, p.seats]));
  const stats: [label: string, value: number, href?: string][] = [
    ["Pesanan dibayar", totals!.paid, "/admin/pesanan?status=dibayar"],
    ["Menunggu bayar", totals!.waiting, "/admin/pesanan?status=menunggu"],
    ["Pesan belum dibaca", totals!.unread, "/admin/pesan"],
    ["Pengguna", totals!.users],
  ];
  return (
    <>
      <h1 className="title-section">Ringkasan</h1>
      <dl className="mt-6 grid overflow-hidden rounded-2xl bg-white xl:grid-cols-[1.35fr_2fr]">
        <div className="on-night relative flex min-h-48 flex-col justify-end overflow-hidden bg-night p-6 text-white sm:p-8">
          <Photo id="kereta" alt="" sizes="(min-width: 1280px) 40vw, 100vw" className="object-cover" />
          <span aria-hidden className="shade-card !h-full" />
          <dt className="relative font-bold">Pendapatan</dt>
          <dd className="relative mt-1 price text-3xl">{rupiah(totals!.revenue)}</dd>
        </div>
        <div className="grid grid-cols-2 gap-px bg-rule">
          {stats.map(([label, value, href]) => (
            <div key={label} className="relative bg-white p-5 transition-colors has-[a]:hover:bg-mist sm:p-7">
              <dt className="text-slate">{href ? <Link href={href} className="after:absolute after:inset-0">{label}</Link> : label}</dt>
              <dd className="mt-1 price text-3xl tabular-nums">{value}</dd>
            </div>
          ))}
        </div>
      </dl>
      <h2 className="title-item mt-12">Keberangkatan terdekat</h2>
      {departures.length ? (
        <ul className="mt-5 grid gap-3">
          {departures.map((d) => {
            const max = seats.get(d.package_slug) ?? d.guests, cover = getTravelPackage(d.package_slug)?.cover;
            return (
              <li key={d.package_slug + d.depart_on} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-5 gap-y-3 rounded-2xl bg-white p-3 pr-6 sm:grid-cols-[6.5rem_1fr_16rem]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-rule">{cover && <Photo id={cover.id} alt="" sizes="7rem" className="object-cover" />}</div>
                <div><p className="text-lg font-bold">{packageName(d.package_slug)}</p><p className="text-slate">{longDate(d.depart_on)}</p></div>
                <div className="max-sm:col-span-full max-sm:px-2 max-sm:pb-2"><p className="mb-1.5 text-sm font-bold">{d.guests} dari {max} kursi terisi</p><meter min={0} max={max} value={d.guests} className="w-full" aria-label="Kursi terisi" /></div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-5 rounded-2xl bg-white p-6 text-slate">Belum ada pesanan yang dibayar. Keberangkatan akan muncul di sini.</p>}
    </>
  );
}
