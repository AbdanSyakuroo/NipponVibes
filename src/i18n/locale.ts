import { formatIn } from "@/lib/format";
import { localField, localPath, type Lang } from "./routes";

/** Satu tulisan dalam dua bahasa, untuk daftar dan isi yang disusun di luar komponen. */
export type Pair = { id: string; en: string };

const speak = (lang: Lang) => ({
  lang,
  /** Tulisan di tempat pemakaiannya: Indonesia dulu, lalu Inggris. */
  t: <T>(id: T, en: T): T => (lang === "en" ? en : id),
  /** Alamat halaman ini dalam bahasa yang sedang dibuka. */
  to: (href: string) => localPath(href, lang),
  /** name dan value untuk isian yang ikut tertulis di alamat. */
  field: (name: string, value: string) => localField(name, value, lang),
  ...formatIn(lang),
});

export type Locale = ReturnType<typeof speak>;

/** Semua yang bergantung pada bahasa. Komponen server memakainya lewat getLocale(), komponen browser lewat useLocale(). */
export const locales: Record<Lang, Locale> = { id: speak("id"), en: speak("en") };

/** Bentuk sumber sebuah isi: tiap tulisannya boleh berpasangan { id, en }, sisanya sama untuk semua bahasa. */
export type Both<T> = T extends string ? T | { id: T; en: T } : T extends object ? { [K in keyof T]: Both<T[K]> } : T;

/** Isi dalam satu bahasa: setiap pasangan { id, en } diganti tulisan bahasa itu. */
export function pick<T>(source: Both<T>, lang: Lang): T {
  const walk = (value: unknown): unknown => {
    if (typeof value !== "object" || value === null) return value;
    if (Array.isArray(value)) return value.map(walk);
    if ("en" in value) return (value as Pair)[lang];
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, walk(inner)]));
  };
  return walk(source) as T;
}
