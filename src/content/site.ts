export const site = {
  name: "NipponVibes",
  title: { id: "NipponVibes: paket wisata ke enam kota di Jepang", en: "NipponVibes: tour packages to six cities in Japan" },
  description: {
    id: "Paket wisata ke enam kota di Jepang: Urayasu, Tokyo, Shibuya, Kyoto, Nara, dan Osaka. Pilih paket, tentukan tanggal, dan pesan langsung.",
    en: "Tour packages to six cities in Japan: Urayasu, Tokyo, Shibuya, Kyoto, Nara and Osaka. Choose a package, pick a date and book right away.",
  },
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  address: "Jl. Poras no. 7, Sindang Barang Loji",
  phone: "+62 812 1234 1234",
  instagram: { handle: "nippon_vibess", url: "https://www.instagram.com/nippon_vibess/" },
  /** Jam layanan menurut WIB, dan nomor harinya (0 = Minggu). */
  hours: [
    { days: { id: "Senin–Kamis", en: "Monday–Thursday" }, from: { id: "08.00", en: "08:00" }, until: { id: "21.00", en: "21:00" }, on: [1, 2, 3, 4] },
    { days: { id: "Jumat–Sabtu", en: "Friday–Saturday" }, from: { id: "08.00", en: "08:00" }, until: { id: "13.00", en: "13:00" }, on: [5, 6] },
    { days: { id: "Minggu", en: "Sunday" }, from: { id: "09.00", en: "09:00" }, until: { id: "22.00", en: "22:00" }, on: [0] },
  ],
} as const;
