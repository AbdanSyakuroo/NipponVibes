"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "@/i18n/client";

const clock = (region: string) => new Intl.DateTimeFormat(region, { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" });
const clocks = { id: clock("id-ID"), en: clock("en-GB") };
const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 5000);
  return () => clearInterval(timer);
};

export function JapanClock() {
  const { lang } = useLocale();
  const time = useSyncExternalStore(subscribe, () => clocks[lang].format(new Date()), () => "");
  // Sebelum jamnya terbaca, tempatnya sudah disediakan selebar aslinya supaya baris di sekitarnya tidak bergeser.
  return <time className={time ? "tabular-nums" : "tabular-nums opacity-0"}>{time || "00.00"}</time>;
}
