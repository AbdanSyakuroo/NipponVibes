export type DestinationSlug = "urayasu" | "tokyo" | "shibuya" | "kyoto" | "nara" | "osaka";

export type City = {
  slug: DestinationSlug;
  name: string;
  kanji: string;
  kana: string;
  /** Warna jalur kota ini, dipakai konsisten di seluruh situs. */
  color: string;
};

/** Nama kota sama di semua bahasa. Urutannya adalah urutan perhentian di jalur, dari timur ke barat. Ceritanya ada di destinations.ts. */
export const cities: City[] = [
  { slug: "urayasu", name: "Urayasu", kanji: "浦安", kana: "うらやす", color: "#B5366F" },
  { slug: "tokyo", name: "Tokyo", kanji: "東京", kana: "とうきょう", color: "#1F5FA8" },
  { slug: "shibuya", name: "Shibuya", kanji: "渋谷", kana: "しぶや", color: "#2B7A3D" },
  { slug: "kyoto", name: "Kyoto", kanji: "京都", kana: "きょうと", color: "#7A4B9A" },
  { slug: "nara", name: "Nara", kanji: "奈良", kana: "なら", color: "#8F5411" },
  { slug: "osaka", name: "Osaka", kanji: "大阪", kana: "おおさか", color: "#B84708" },
];

export const getCity = (slug: string) => cities.find((c) => c.slug === slug);

/** Deretan nama kota, misalnya "Kyoto, Nara, Osaka". */
export const namesOf = (slugs: readonly DestinationSlug[]) => slugs.map((s) => getCity(s)!.name).join(", ");
