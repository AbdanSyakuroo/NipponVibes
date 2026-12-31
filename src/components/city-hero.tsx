"use client";

import { useState } from "react";
import { Moon, Sun, Sunset } from "lucide-react";
import type { Destination } from "@/content/destinations";
import { useLocale } from "@/i18n/client";
import type { Pair } from "@/i18n/locale";
import type { Fall } from "@/scene/places";
import { JapanClock } from "./jst-clock";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

const times = {
  siang: { name: { id: "Siang", en: "Day" }, Icon: Sun },
  senja: { name: { id: "Senja", en: "Dusk" }, Icon: Sunset },
  malam: { name: { id: "Malam", en: "Night" }, Icon: Moon },
};

type Props = { city: Destination; weather: { celsius: number; text: Pair; fall: Fall | null } | null; /** Harga paket termurah ke kota ini. */ fare?: string };

/** Pembuka halaman kota, dengan pilihan waktu siang atau malam. */
export function CityHero({ city, weather, fare }: Props) {
  const { lang, t, to } = useLocale();
  const [index, setIndex] = useState(0);
  const views = city.views.map((view, i) => ({ ...view, i })).sort((a, b) => Number(b.time === "siang") - Number(a.time === "siang"));

  return (
    <Scene hero dim photos={city.views.map((v) => ({ ...v, name: city.name }))} index={index} fall={weather?.fall} quality={55} className="city-hero">
      <div className="wrap absolute inset-x-0 bottom-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 lg:gap-x-10 lg:gap-y-5">
        <div className="max-w-xl">
          <h1 className="sr-only">{city.name}</h1>
          <p className="font-display text-2xl leading-snug text-balance lg:text-3xl">{city.tagline}</p>
          <p className="mt-2 lg:mt-3">{t("Di sana sekarang pukul", "The time there is")} <JapanClock />{weather && `, ${weather.celsius}°C ${t("dan", "and")} ${weather.text[lang]}`}.</p>
          {fare && <p className="mt-4 lg:mt-5"><a href={to("#paket")} className="btn btn-light">{t("Lihat paket, mulai", "See packages, from")} {fare}</a></p>}
        </div>
        <div className="flex flex-col items-end gap-6">
          <p lang="ja" aria-hidden className="hero-kanji not-lg:hidden">{city.kanji}</p>
          <div className="flex items-center gap-3">
            <PauseButton className="max-md:order-last" />
            <fieldset className="switch">
              <legend className="sr-only">{t(`Lihat ${city.name} saat`, `See ${city.name} by time of day`)}</legend>
              {views.map(({ id, time, i }) => {
                const { name, Icon } = times[time];
                return (
                  <label key={id}>
                    <input type="radio" name="waktu" checked={i === index} onChange={() => setIndex(i)} className="sr-only" />
                    <Icon aria-hidden className="size-5" />{name[lang]}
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
