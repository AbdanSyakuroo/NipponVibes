import { getDestination, type DestinationSlug } from "@/content/destinations";

export type TicketCell = { label: string; value: string; empty?: boolean };

type Props = { title: string; cities: DestinationSlug[]; cells: TicketCell[]; label?: string; compact?: boolean; punched?: boolean };

/** Tiket bergaya karcis Shinkansen, dengan sobekan di tepi kanan. */
export function TicketFace({ title, cities, cells, label = "Tiket", compact = false, punched = false }: Props) {
  const last = getDestination(cities.at(-1) ?? "");
  return (
    <section aria-label={label} className={`ticket print-exact ${compact ? "p-5 pr-9" : "p-5 pr-9 sm:p-9 sm:pr-14"} ${punched ? "max-lg:pb-20!" : ""}`}>
      <span aria-hidden className="ticket-weave" />
      <div className="relative">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ticket-deep pb-3 text-ticket-deep">
          <p className="font-display text-lg">Tiket NipponVibes</p>
          <p lang="ja" aria-hidden className="font-display text-lg">乗車券</p>
        </div>
        <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 ${compact ? "py-4" : "py-6 sm:gap-8"}`}>
          <div><p className={`font-display tracking-tight ${compact ? "text-2xl" : "text-2xl sm:text-3xl"}`}>Jakarta</p><p lang="ja" className="text-sm font-bold">ジャカルタ</p></div>
          <svg aria-label="ke" role="img" viewBox="0 0 60 20" className={`text-ticket-deep ${compact ? "w-10" : "w-10 sm:w-20"}`}><path d="M0 7h40V0l20 10-20 10v-7H0z" fill="currentColor" /></svg>
          <div className="text-right"><p className={`font-display tracking-tight ${compact ? "text-2xl" : "text-2xl sm:text-3xl"}`}>{last?.name}</p><p lang="ja" className="text-sm font-bold">{last?.kanji}</p></div>
        </div>
        <p className="font-bold">{title}{cities.length > 1 && `: ${cities.map((c) => getDestination(c)!.name).join(", ")}`}</p>
        <dl className={`mt-4 grid grid-cols-2 gap-x-6 ${compact ? "gap-y-2.5" : `gap-y-4 ${cells.length > 4 ? "sm:grid-cols-3" : ""}`}`}>
          {cells.map(({ label: name, value, empty }) => (
            <div key={name} className="min-w-0">
              <dt className="text-sm text-ticket-deep">{name}</dt>
              <dd key={value} className={`break-words ${empty ? "text-ticket-deep" : "stamp-in font-bold"}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {punched && <span aria-hidden className="ticket-stamp">Lunas</span>}
    </section>
  );
}
