"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/content/site";

const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const short = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hoursOn = (day: number) => site.hours.findIndex(([, , on]) => (on as readonly number[]).includes(day));

/** Keadaan loket saat ini menurut WIB, sebagai teks supaya mudah dibandingkan: "baris jam hari ini|buka|keterangan". */
function now() {
  const part = Object.fromEntries(clock.formatToParts(new Date()).map((p) => [p.type, p.value]));
  const day = short.indexOf(part.weekday!), time = `${part.hour}.${part.minute}`, row = hoursOn(day);
  const [from, until] = site.hours[row]![1].split("–") as [string, string];
  if (time >= from && time < until) return `${row}|ya|sampai ${until} WIB`;
  if (time < from) return `${row}|tidak|buka pukul ${from} WIB`;
  const next = (day + 1) % 7;
  return `${row}|tidak|buka lagi ${days[next]} ${site.hours[hoursOn(next)]![1].split("–")[0]} WIB`;
}

const subscribe = (notify: () => void) => { const timer = setInterval(notify, 15_000); return () => clearInterval(timer); };
const useNow = () => useSyncExternalStore(subscribe, now, () => "").split("|");

/** Papan LED kecil: buka atau tutup sekarang. */
export function OpenSign() {
  const [row, open, note] = useNow();
  return <p className="sign" data-open={row ? open === "ya" : undefined} style={{ minWidth: "15rem" }}><b>{row ? (open === "ya" ? "Buka" : "Tutup") : "\u00a0"}</b><span>{note}</span></p>;
}

/** Jam layanan, dengan hari ini ditandai. */
export function Hours() {
  const [row] = useNow();
  return site.hours.map(([day, time], i) => <span key={day} data-today={String(i) === row || undefined} className="hours-row"><span>{day}{String(i) === row && ", hari ini"}</span><span>{time}</span></span>);
}
