/** Tambahan yang bisa dicentang saat memesan. Harganya per orang. */
export const addons = [
  { id: "hotel", name: { id: "Naik ke hotel bintang 4", en: "Upgrade to a 4-star hotel" }, price: 750_000, perNight: true },
  /** Tarif kedutaan Rp 1.650.000 sejak Juli 2026, biaya JVAC Rp 290.000, sisanya jasa pengurusan. */
  { id: "visa", name: { id: "Visa Jepang, kami yang urus", en: "Japanese visa, arranged by us" }, price: 2_300_000, perNight: false },
  { id: "asuransi", name: { id: "Asuransi perjalanan", en: "Travel insurance" }, price: 350_000, perNight: false },
] as const;

export type AddonId = (typeof addons)[number]["id"];
