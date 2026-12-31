import { CloseQuote, OfferForm } from "@/components/quote-desk";
import { QuoteState, quoteStateName } from "@/components/status";
import { parsePlan, stopsOf, styles } from "@/content/planner";
import { Link } from "@/i18n/client";
import { readParams } from "@/i18n/routes";
import { getLocale } from "@/i18n/server";
import { requireDesk } from "@/lib/auth";
import { all } from "@/lib/db";
import { shownQuote, type Quote, type ShownQuote } from "@/lib/quotes";
import { OWN_ROUTE, tripName } from "@/lib/trips";
import "@/app/styles/quote.css";

const order: ShownQuote[] = ["menunggu", "ditawarkan", "disetujui", "ditolak", "dibatalkan", "ditutup", "kedaluwarsa"];

export default async function AdminQuotes({ searchParams }: PageProps<"/[lang]/admin/penawaran">) {
  const { lang, t, many, rupiah, dateRange, dateTime } = await getLocale();
  const { demo } = await requireDesk(lang);
  const { status } = readParams(await searchParams, lang), wanted = order.find((s) => s === status);
  // Yang masih menunggu harga selalu di atas, mulai dari yang paling lama menunggu.
  const rows = await all<Quote & { email: string }>("SELECT q.*, u.email FROM quotes q JOIN users u ON u.id = q.user_id WHERE u.demo IS ? ORDER BY q.status <> 'menunggu', CASE q.status WHEN 'menunggu' THEN q.created_at ELSE -q.created_at END LIMIT 200", [demo]);
  const quotes = rows.map((q) => ({ ...q, shown: shownQuote(q) })), list = wanted ? quotes.filter((q) => q.shown === wanted) : quotes;
  const filters = [{ key: undefined, label: t("Semua", "All"), n: quotes.length }, ...order.map((s) => ({ key: s, label: quoteStateName(s, lang), n: quotes.filter((q) => q.shown === s).length }))].filter((f) => !f.key || f.n > 0 || f.key === wanted);
  return (
    <>
      <h1 className="title-section">{t("Penawaran", "Quotes")}</h1>
      <p className="mt-2 max-w-2xl text-slate">{t("Permintaan harga dari halaman Susun rute. Harga yang Anda kirim langsung muncul di akun pengunjungnya.", "Price requests from the Plan a route page. The price you send appears in the visitor’s account right away.")}</p>
      <nav aria-label={t("Saring status", "Filter by status")} className="mt-5 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f.label} href={f.key ? `/admin/penawaran?status=${f.key}` : "/admin/penawaran"} aria-current={f.key === wanted ? "true" : undefined} className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-bold transition-colors hover:bg-rule aria-[current]:bg-ink aria-[current]:text-white">
            {f.label}<span className="font-normal tabular-nums">{f.n}</span>
          </Link>
        ))}
      </nav>
      {list.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate">{wanted ? t("Tidak ada permintaan dengan status ini.", "No requests with this status.") : t("Belum ada permintaan harga.", "No price requests yet.")}</p>}
      <ul className="asks">
        {list.map((q) => {
          const stops = stopsOf(parsePlan(q.route, q.style)), facts: [string, string][] = [
            [t("Rute", "Route"), stops.map((s) => `${s.city.name} ${many(s.days, "hari", "day")}`).join(", ")],
            [t("Tanggal", "Dates"), dateRange(q.depart_on, q.return_on)],
            [t("Tamu", "Guests"), many(q.guests, "orang", "person", "people")],
            [t("Gaya", "Style"), styles.find((s) => s.id === q.style)!.name[lang]],
            ...(q.estimate ? [[t("Perkiraan", "Estimate"), `${rupiah(q.estimate)}, ${t("tanpa pesawat", "without flights")}`] as [string, string]] : []),
            [t("Pemesan", "Booked by"), `${q.contact_name}, ${q.phone}`],
            ["Email", q.email],
            ...(q.notes ? [[t("Catatan", "Notes"), q.notes] as [string, string]] : []),
          ];
          const open = q.shown === "menunggu" || q.shown === "ditawarkan";
          return (
            <li key={q.id} className="ask">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><h2 className="title-item">{tripName({ package_slug: OWN_ROUTE, route: q.route }, lang)}</h2><QuoteState value={q.shown} /></div>
                <p className="mt-1 text-sm text-slate">{q.code}, {t("dikirim", "sent")} {dateTime(q.created_at)}</p>
                <dl className="ask-facts">{facts.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                {q.price && <p className="mt-4 border-t border-rule pt-4">{t("Harga yang dikirim", "Price sent")}: <b>{rupiah(q.price)}</b>, {t("berlaku sampai", "valid until")} {dateTime(q.valid_until!)}</p>}
              </div>
              {open && (
                <div className="min-w-0">
                  <OfferForm id={q.id} guests={q.guests} estimate={q.estimate} price={q.price} reply={q.reply} visitor={q.lang} />
                  <CloseQuote id={q.id} code={q.code} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
