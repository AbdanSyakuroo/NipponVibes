import type { Lang } from "@/i18n/routes";

/** Tanggal murni "YYYY-MM-DD", dibaca tanpa pergeseran zona waktu. */
const pure = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Cara menulis harga, tanggal, dan jumlah dalam satu bahasa. */
export function formatIn(lang: Lang) {
  const en = lang === "en", region = en ? "en-GB" : "id-ID";
  const money = new Intl.NumberFormat(region, { style: "currency", currency: "IDR", maximumFractionDigits: 0 }), number = new Intl.NumberFormat(region);
  const date = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(region, { timeZone: "UTC", ...options });
  const long = date({ dateStyle: "long" }), short = date({ dateStyle: "medium" }), day = date({ weekday: "long", day: "numeric", month: "short" }), month = date({ month: "long", year: "numeric" });
  const moment = date({ dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }), decimal = new Intl.NumberFormat(region, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return {
    rupiah: (value: number) => money.format(value),
    yen: (value: number) => `¥${number.format(value)}`,
    longDate: (iso: string) => long.format(pure(iso)),
    /** Tanggal ringkas untuk tiket. */
    shortDate: (iso: string) => short.format(pure(iso)),
    /** Rentang tanggal seringkas mungkin: "3–9 Mar 2027", atau "29 Apr – 3 Mei 2027". */
    dateRange: (from: string, to: string) => short.formatRange(pure(from), pure(to)),
    /** Hari dan tanggal untuk rencana harian, misalnya "Selasa, 9 Feb". */
    dayDate: (iso: string) => day.format(pure(iso)),
    monthName: (iso: string) => month.format(pure(iso)),
    /** Tanggal dan jam di Jakarta. */
    dateTime: (ms: number) => `${moment.format(ms)} ${en ? "Jakarta time" : "WIB"}`,
    /** Lama di kereta: "2 jam 15 menit". */
    minutes: (total: number) => {
      const h = Math.floor(total / 60), m = total % 60;
      return [h && `${h} ${en ? "hr" : "jam"}`, m && `${m} ${en ? "min" : "menit"}`].filter(Boolean).join(" ");
    },
    /** Nilai bintang dengan satu angka di belakang koma. */
    score: (value: number) => decimal.format(value),
    /** Jumlah dengan bendanya. Bahasa Indonesia tidak mengenal bentuk jamak, bahasa Inggris iya: "5 hari", "5 days". */
    many: (n: number, id: string, one: string, more = `${one}s`) => `${number.format(n)} ${en ? (n === 1 ? one : more) : id}`,
  };
}

const stamp = (timeZone?: string) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone });

/** Tanggal di cap stasiun, sama di semua bahasa: "31.12.2026". Tanpa zona waktu, yang dipakai jam perangkatnya. */
export const stampDate = (ms: number, timeZone?: string) => stamp(timeZone).format(ms).replaceAll("/", ".");

/** Tanggal di Jakarta pada saat itu, sebagai "YYYY-MM-DD". */
export const isoInJakarta = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(ms);

export const todayInJakarta = () => isoInJakarta(Date.now());

export function addDays(iso: string, days: number) {
  const date = pure(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
