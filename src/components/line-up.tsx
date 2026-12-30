"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { RailCity } from "@/lib/packages";
import { monthNames, shortMonths } from "./months";
import { Photo } from "./photo";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

/** Enam kota berdampingan di atas satu pemandangan. Menunjuk satu kota membawa kamera ke sana; memilih bulan meredupkan kota yang sedang di luar musimnya. */
export function LineUp({ cities }: { cities: RailCity[] }) {
  const [open, setOpen] = useState(3);
  const [month, setMonth] = useState<number | null>(null);
  const fits = cities.filter((c) => month === null || c.months.includes(month));
  const pick = (m: number) => {
    const next = month === m ? null : m;
    setMonth(next);
    // Kota yang bagus sepanjang tahun baru dipilih kalau tidak ada yang sedang musimnya.
    const best = (c: RailCity) => next !== null && c.months.includes(next) && c.months.length < 12;
    if (next === null || best(cities[open]!)) return;
    const first = cities.findIndex(best);
    setOpen(first >= 0 ? first : cities.findIndex((c) => c.months.includes(next)));
  };

  return (
    <Scene hero photos={cities.map((c) => c.photo)} index={open} className="line-scene">
      <div className="line-up">
        <div className="wrap relative z-1 grid items-end gap-x-16 gap-y-7 pt-[calc(var(--bar)+2rem)] pb-8 lg:grid-cols-[1fr_1.1fr]">
          <h1 className="title-page">Enam kota <br className="max-sm:hidden" />di satu jalur</h1>
          <fieldset className="months-panel">
            <legend className="float-left font-bold">Kapan mau berangkat?</legend>
            <PauseButton className="float-right -mt-2 -mr-1 mb-1" />
            <div className="months months-dark clear-both">
              {shortMonths.map((name, i) => (
                <button key={name} type="button" aria-pressed={month === i + 1} aria-label={monthNames[i]} onClick={() => pick(i + 1)}>{name}</button>
              ))}
            </div>
            <p role="status" className="mt-2 min-h-7">
              {month === null ? "Pilih bulan untuk melihat kota yang sedang bagus-bagusnya." : `${monthNames[month - 1]}: ${fits.map((c) => c.name).join(", ")}.`}
            </p>
          </fieldset>
        </div>
        <ol className="line-cities">
          {cities.map((c, i) => {
            const away = month !== null && !c.months.includes(month);
            return (
              <li key={c.slug} data-on={i === open || undefined} data-away={away || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)} onFocus={() => setOpen(i)} style={{ "--city": c.color } as CSSProperties}>
                <span className="absolute inset-0 overflow-hidden lg:hidden"><Photo id={c.photo.id} alt="" sizes="100vw" /><span aria-hidden className="shade-card" /></span>
                <Link href={`/destinasi/${c.slug}`} className="line-city">
                  <span lang="ja" aria-hidden className="line-kanji">{c.kanji}</span>
                  <span>
                    <span className="title-item block" role="heading" aria-level={2}>{c.name}</span>
                    <span className="mt-1 block lg:min-h-[4.8rem]">{away ? `Lebih bagus ${c.months.map((m) => monthNames[m - 1]).slice(0, 2).join(" atau ")}` : c.tagline}</span>
                    {c.fare && <span className="mt-2 block text-sm">Mulai <b className="whitespace-nowrap">{c.fare}</b></span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Scene>
  );
}
