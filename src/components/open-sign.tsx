"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { useLocale } from "@/i18n/client";

const days = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const short = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hoursOn = (day: number) => site.hours.findIndex(({ on }) => (on as readonly number[]).includes(day));

/** Keadaan loket saat ini menurut WIB, sebagai teks supaya mudah dibandingkan: "baris jam hari ini|buka, nanti, atau besok|nomor hari besok". */
function now() {
  const part = Object.fromEntries(clock.formatToParts(new Date()).map((p) => [p.type, p.value]));
  const day = short.indexOf(part.weekday!), time = `${part.hour}.${part.minute}`, row = hoursOn(day), { from, until } = site.hours[row]!;
  return `${row}|${time < from.id ? "nanti" : time < until.id ? "buka" : "besok"}|${(day + 1) % 7}`;
}

const subscribe = (notify: () => void) => { const timer = setInterval(notify, 15_000); return () => clearInterval(timer); };
const useNow = () => useSyncExternalStore(subscribe, now, () => "").split("|");

/** Papan LED kecil: buka atau tutup sekarang. */
export function OpenSign() {
  const { lang, t } = useLocale(), [row, state, next] = useNow(), open = state === "buka";
  const { from, until } = site.hours[Number(row)]!, tomorrow = Number(next);
  const note = open ? `${t("sampai", "until")} ${until[lang]}`
    : state === "nanti" ? `${t("buka pukul", "opens at")} ${from[lang]}`
    : `${t("buka lagi", "opens")} ${days[lang][tomorrow]} ${site.hours[hoursOn(tomorrow)]?.from[lang]}`;
  // Sebelum jamnya terbaca, papannya sudah selebar aslinya.
  return <p className="sign" data-open={row ? open : undefined} style={{ minWidth: t("15rem", "19rem") }}><b>{!row ? "\u00a0" : open ? t("Buka", "Open") : t("Tutup", "Closed")}</b><span>{row && `${note} ${t("WIB", "Jakarta time")}`}</span></p>;
}

/** Jam layanan, dengan hari ini ditandai. */
export function Hours() {
  const { lang, t } = useLocale(), [row] = useNow();
  return site.hours.map((h, i) => <span key={h.days.id} data-today={String(i) === row || undefined} className="hours-row"><span>{h.days[lang]}{String(i) === row && t(", hari ini", ", today")}</span><span>{h.from[lang]}–{h.until[lang]}</span></span>);
}
