"use client";

import { useState } from "react";
import { Moon, Sun, Sunset } from "lucide-react";
import type { Destination } from "@/content/destinations";
import type { Fall } from "@/scene/places";
import { JapanClock } from "./jst-clock";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

const icons = { Siang: Sun, Senja: Sunset, Malam: Moon };

type Props = { city: Destination; weather: { celsius: number; text: string; fall: Fall | null } | null; /** Harga paket termurah ke kota ini. */ fare?: string };

/** Pembuka halaman kota, dengan pilihan waktu siang atau malam. */
export function CityHero({ city, weather, fare }: Props) {
  const [index, setIndex] = useState(0);
  const views = city.views.map((view, i) => ({ ...view, i })).sort((a, b) => Number(b.label === "Siang") - Number(a.label === "Siang"));

  return (
    <Scene hero dim photos={city.views.map((v) => ({ ...v, name: city.name }))} index={index} fall={weather?.fall} className="h-svh min-h-[36rem]">
      <div className="wrap absolute inset-x-0 bottom-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 sm:bottom-10">
        <div className="max-w-xl">
          <h1 className="sr-only">{city.name}</h1>
          <p className="font-display text-2xl leading-snug text-balance sm:text-3xl">{city.tagline}</p>
          <p className="mt-3">Di sana sekarang pukul <JapanClock />{weather && `, ${weather.celsius}°C dan ${weather.text}`}.</p>
          {fare && <p className="mt-5"><a href="#paket" className="btn btn-light">Lihat paket, mulai {fare}</a></p>}
        </div>
        <div className="flex flex-col items-end gap-6">
          <p lang="ja" aria-hidden className="hero-kanji max-lg:hidden">{city.kanji}</p>
          <div className="flex items-center gap-3">
            <PauseButton />
            <fieldset className="switch">
              <legend className="sr-only">Lihat {city.name} saat</legend>
              {views.map(({ id, label, i }) => {
                const Icon = icons[label];
                return (
                  <label key={id}>
                    <input type="radio" name="waktu" checked={i === index} onChange={() => setIndex(i)} className="sr-only" />
                    <Icon aria-hidden className="size-5" />{label}
                  </label>
                );
              })}
            </fieldset>
          </div>
        </div>
      </div>
    </Scene>
  );
}
