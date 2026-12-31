"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { addDays } from "@/lib/format";

const weekdays = { id: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] };
const firstOf = (iso: string) => `${iso.slice(0, 7)}-01`;
const addMonths = (iso: string, n: number) => {
  const d = new Date(`${firstOf(iso)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

type Props = { name: string; value: string; onChange: (iso: string) => void; min: string; max: string; days: number; error?: string };

/** Kalender keberangkatan. Seluruh hari perjalanan ikut tersorot, dari berangkat sampai pulang. */
export function DatePicker({ name, value, onChange, min, max, days, error }: Props) {
  const { lang, t, longDate, monthName } = useLocale();
  const [month, setMonth] = useState(firstOf(value || min));
  const [focus, setFocus] = useState(value || min);
  const [way, setWay] = useState<"next" | "back">("next");
  const grid = useRef<HTMLDivElement>(null);

  const start = new Date(`${month}T00:00:00Z`);
  const lead = (start.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  const back = value ? addDays(value, days - 1) : "";
  const allowed = (iso: string) => iso >= min && iso <= max;

  const turn = (n: 1 | -1) => {
    const next = addMonths(month, n);
    setWay(n === 1 ? "next" : "back");
    setMonth(next);
    setFocus(next < min ? min : next);
  };
  const move = (e: KeyboardEvent, iso: string) => {
    const jump = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let to = jump ? addDays(iso, jump) : e.key === "PageUp" ? addMonths(iso, -1) : e.key === "PageDown" ? addMonths(iso, 1) : "";
    if (!to) return;
    e.preventDefault();
    to = to < min ? min : to > max ? max : to;
    // Digambar seketika, supaya Enter yang ditekan cepat setelah panah memilih tanggal yang baru.
    flushSync(() => {
      if (firstOf(to) !== month) {
        setWay(to > iso ? "next" : "back");
        setMonth(firstOf(to));
      }
      setFocus(to);
    });
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${to}"]`)?.focus();
  };
  const tabStop = firstOf(focus) === month && allowed(focus) ? focus : month < min ? min : month;

  return (
    <div role="group" data-wrong={error ? "" : undefined} aria-labelledby={`${name}-label`} aria-describedby={`${name}-info`} className={`rounded-xl p-3 ring-2 ring-inset sm:p-5 ${error ? "ring-red" : "ring-rule"}`}>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center justify-between">
        <button type="button" aria-label={t("Bulan sebelumnya", "Previous month")} disabled={month <= firstOf(min)} onClick={() => turn(-1)} className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-mist"><ChevronLeft aria-hidden /></button>
        <p id={`${name}-label`} aria-live="polite" className="text-lg font-extrabold"><span className="sr-only">{t("Tanggal berangkat", "Departure date")}, </span>{monthName(month)}</p>
        <button type="button" aria-label={t("Bulan berikutnya", "Next month")} disabled={month >= firstOf(max)} onClick={() => turn(1)} className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-mist"><ChevronRight aria-hidden /></button>
      </div>
      <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-sm text-slate">{weekdays[lang].map((d) => <span key={d}>{d}</span>)}</div>
      <div ref={grid} key={month} data-way={way} className="month-turn mt-1 grid min-h-[17.25rem] auto-rows-[2.75rem] grid-cols-7 gap-y-0.5">
        {Array.from({ length }, (_, i) => {
          const iso = `${month.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
          const edge = iso === value || iso === back;
          const inside = value && iso > value && iso < back;
          return (
            <button
              key={iso}
              type="button"
              data-day={iso}
              disabled={!allowed(iso)}
              tabIndex={iso === tabStop ? 0 : -1}
              aria-label={`${longDate(iso)}${iso === back && value ? t(", tanggal pulang", ", return date") : ""}`}
              aria-pressed={iso === value}
              onClick={() => { onChange(iso); setFocus(iso); }}
              onKeyDown={(e) => move(e, iso)}
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={`relative grid place-items-center font-bold tabular-nums transition-colors duration-150 disabled:font-normal disabled:text-slate disabled:line-through disabled:opacity-60 ${
                edge ? `bg-red text-white ${iso === value ? "rounded-l-lg" : "rounded-r-lg"}` : inside ? "bg-red/12" : "rounded-lg enabled:hover:bg-mist"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p id={`${name}-info`} className="mt-3 border-t border-rule pt-3 text-sm">
        {error ? <b className="text-red">{error}</b> : value ? <>{t("Berangkat", "Departs")} <b>{longDate(value)}</b>, {t("pulang", "returns")} <b>{longDate(back)}</b></> : <span className="text-slate">{t("Paling cepat", "Earliest date")} {longDate(min)}</span>}
      </p>
    </div>
  );
}
