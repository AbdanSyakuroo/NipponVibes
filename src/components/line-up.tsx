"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { monthNames, shortMonths } from "@/content/months";
import { Link, useLocale } from "@/i18n/client";
import type { RailCity } from "@/lib/packages";
import { Photo } from "./photo";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";
import "@/app/styles/line-map.css";
import "@/app/styles/cities.css";

/** Enam kota berdampingan di atas satu pemandangan. Menunjuk satu kota membawa kamera ke sana; memilih bulan meredupkan kota yang sedang di luar musimnya. Di HP kotanya digeser satu per satu, dengan peta jalur di bawahnya. */
export function LineUp({ cities }: { cities: RailCity[] }) {
  const { lang, t } = useLocale(), names = monthNames[lang];
  const [open, setOpen] = useState(3);
  const [month, setMonth] = useState<number | null>(null);
  const strip = useRef<HTMLOListElement>(null), rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Jarak antara dua kartu di deretan HP. Nol di layar lebar, karena kartunya tidak digeser. */
  const step = () => { const el = strip.current!, [a, b] = el.children as unknown as HTMLElement[]; return el.scrollWidth > el.clientWidth ? b!.offsetLeft - a!.offsetLeft : 0; };
  // Kameranya baru berjalan setelah geserannya berhenti, supaya gesernya tetap lancar.
  const settle = () => {
    clearTimeout(rest.current);
    rest.current = setTimeout(() => { const far = strip.current && step(); if (far) setOpen(Math.min(cities.length - 1, Math.round(strip.current!.scrollLeft / far))); }, 110);
  };
  useEffect(() => { settle(); return () => clearTimeout(rest.current); }, []);
  const go = (i: number) => {
    setOpen(i);
    const far = step();
    if (far) strip.current!.scrollTo({ left: far * i, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  const fits = cities.filter((c) => month === null || c.months.includes(month));
  const pick = (m: number) => {
    const next = month === m ? null : m;
    setMonth(next);
    // Kota yang bagus sepanjang tahun baru dipilih kalau tidak ada yang sedang musimnya.
    const best = (c: RailCity) => next !== null && c.months.includes(next) && c.months.length < 12;
    if (next === null || best(cities[open]!)) return;
    const first = cities.findIndex(best);
    go(first >= 0 ? first : cities.findIndex((c) => c.months.includes(next)));
  };

  return (
    <Scene hero quality={55} sizes="(max-width: 47.99rem) 120vw, (max-aspect-ratio: 1/1) 75vh, 100vw" photos={cities.map((c) => c.photo)} index={open} className="line-scene">
      <div className="line-up">
        <div className="wrap relative z-1 grid items-end gap-x-9 gap-y-4 pt-[calc(var(--bar)+0.75rem)] pb-4 md:grid-cols-[auto_1fr] md:pt-[calc(var(--bar)+1.5rem)] md:pb-6 lg:grid-cols-[1fr_1.1fr] lg:gap-x-16 lg:gap-y-7 lg:pt-[calc(var(--bar)+2rem)] lg:pb-8">
          <h1 className="title-page">{t("Enam kota", "Six cities")} <br className="max-sm:hidden" />{t("di satu jalur", "on one line")}</h1>
          <fieldset className="months-panel">
            <legend className="float-left font-bold">{t("Kapan mau berangkat?", "When do you want to go?")}</legend>
            <PauseButton className="float-right -mt-2 -mr-1 mb-1" />
            <div className="months months-dark clear-both">
              {shortMonths[lang].map((name, i) => (
                <button key={name} type="button" aria-pressed={month === i + 1} aria-label={names[i]} onClick={() => pick(i + 1)}>{name}</button>
              ))}
            </div>
            <p role="status" className="mt-2 min-h-[3lh] md:min-h-[2lh] lg:min-h-7">
              {month === null ? t("Pilih bulan untuk melihat kota yang sedang bagus-bagusnya.", "Choose a month to see which cities are at their best.") : `${names[month - 1]}: ${fits.map((c) => c.name).join(", ")}.`}
            </p>
          </fieldset>
        </div>
        <ol ref={strip} onScroll={settle} className="line-cities">
          {cities.map((c, i) => {
            const away = month !== null && !c.months.includes(month);
            return (
              <li key={c.slug} data-on={i === open || undefined} data-away={away || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)} onFocus={() => setOpen(i)} style={{ "--city": c.color } as CSSProperties}>
                <span className="absolute inset-0 overflow-hidden lg:hidden"><Photo id={c.photo.id} alt="" sizes="(min-width: 48rem) 48vw, 110vw" /><span aria-hidden className="shade-card" /></span>
                <Link href={`/destinasi/${c.slug}`} className="line-city">
                  <span lang="ja" aria-hidden className="line-kanji">{c.kanji}</span>
                  <span>
                    <span className="title-item block" role="heading" aria-level={2}>{c.name}</span>
                    <span className="mt-1 block text-balance lg:min-h-[3lh]">{away ? `${t("Lebih bagus", "Better in")} ${c.months.map((m) => names[m - 1]).slice(0, 2).join(t(" atau ", " or "))}` : c.tagline}</span>
                    {c.fare && <span className="mt-2 block text-sm">{t("Mulai", "From")} <b className="whitespace-nowrap">{c.fare}</b></span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <nav aria-label={t("Pilih kota", "Choose a city")} style={{ "--at": open } as CSSProperties} className="line-map line-dots md:hidden">
          <ol>
            {cities.map((c, i) => <li key={c.slug}><button type="button" aria-label={c.name} aria-current={i === open || undefined} onClick={() => go(i)} className="line-stop"><b>{c.name}</b></button></li>)}
          </ol>
        </nav>
      </div>
    </Scene>
  );
}
