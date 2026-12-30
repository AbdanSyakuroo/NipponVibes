export const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const shortMonths = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Setahun dalam satu baris: bulan yang disarankan berwarna jalur kotanya. */
export function MonthStrip({ months, color }: { months: number[]; color: string }) {
  return (
    <ol aria-label="Bulan yang disarankan" className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
      {shortMonths.map((name, i) => {
        const good = months.includes(i + 1);
        return (
          <li key={name} className={`grid h-14 place-items-center rounded-xl font-bold ${good ? "text-white" : "bg-mist text-slate"}`} style={good ? { background: color } : undefined}>
            {name}{good && <span className="sr-only">, disarankan</span>}
          </li>
        );
      })}
    </ol>
  );
}
