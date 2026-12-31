import { shortMonths } from "@/content/months";
import { getLocale } from "@/i18n/server";

/** Setahun dalam satu baris: bulan yang disarankan berwarna jalur kotanya. */
export async function MonthStrip({ months, color }: { months: number[]; color: string }) {
  const { lang, t } = await getLocale();
  return (
    <ol aria-label={t("Bulan yang disarankan", "Recommended months")} className="grid grid-cols-6 gap-1.5 lg:grid-cols-12">
      {shortMonths[lang].map((name, i) => {
        const good = months.includes(i + 1);
        return (
          <li key={name} className={`grid h-10 place-items-center rounded-lg font-bold lg:h-14 lg:rounded-xl ${good ? "text-white" : "bg-mist text-slate"}`} style={good ? { background: color } : undefined}>
            {name}{good && <span className="sr-only">{t(", disarankan", ", recommended")}</span>}
          </li>
        );
      })}
    </ol>
  );
}
