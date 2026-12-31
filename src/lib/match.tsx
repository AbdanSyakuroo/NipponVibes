import type { ReactNode } from "react";

/** Huruf kecil tanpa tanda baca, jadi "todaiji" tetap menemukan "Todai-ji". */
export const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’.-]/g, "");
export const wordsOf = (query: string) => plain(query).split(/[\s,;:!?()"“”&/+]+/).filter(Boolean);
export const hasAll = (text: string, words: string[]) => { const t = plain(text); return words.every((w) => t.includes(w)); };

/** Paket ini lewat kota dan selama itu? Dipakai halaman paket dan hitungan di laci saringannya. */
export const fits = (p: { cities: readonly string[]; days: number }, kota: string, lama: string) =>
  (!kota || p.cities.includes(kota)) && (lama !== "pendek" || p.days <= 5) && (lama !== "panjang" || p.days > 5);

/** Bagian yang cocok dengan kata pencarian diberi tanda. */
export function Marked({ text, words }: { text: string; words: string[] }): ReactNode {
  if (!words.length) return text;
  // Letak tiap huruf asli di teks yang sudah disederhanakan
  const at: number[] = [];
  let flat = "";
  [...text].forEach((c, i) => { for (const p of plain(c)) { flat += p; at.push(i); } });
  const on = new Set<number>();
  for (const w of words) for (let i = flat.indexOf(w); i >= 0; i = flat.indexOf(w, i + 1)) for (let k = at[i]!; k <= at[i + w.length - 1]!; k++) on.add(k);
  const parts: { hit: boolean; text: string }[] = [];
  [...text].forEach((c, i) => {
    const hit = on.has(i), last = parts.at(-1);
    if (last?.hit === hit) last.text += c;
    else parts.push({ hit, text: c });
  });
  return parts.map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : p.text));
}
