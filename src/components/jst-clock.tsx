"use client";

import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" });
const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 5000);
  return () => clearInterval(timer);
};

export function JapanClock() {
  const time = useSyncExternalStore(subscribe, () => format.format(new Date()), () => "");
  // Sebelum jamnya terbaca, tempatnya sudah disediakan selebar aslinya supaya baris di sekitarnya tidak bergeser.
  return <time className={time ? "tabular-nums" : "tabular-nums opacity-0"}>{time || "00.00"}</time>;
}
