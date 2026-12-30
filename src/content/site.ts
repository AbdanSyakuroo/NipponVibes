export const site = {
  name: "NipponVibes",
  description: "Paket wisata ke enam kota di Jepang: Urayasu, Tokyo, Shibuya, Kyoto, Nara, dan Osaka. Pilih paket, tentukan tanggal, dan pesan langsung.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  address: "Jl. Poras no. 7, Sindang Barang Loji",
  phone: "+62 812 1234 1234",
  instagram: { handle: "nippon_vibess", url: "https://www.instagram.com/nippon_vibess/" },
  /** Hari, jam, dan nomor harinya (0 = Minggu). */
  hours: [
    ["Senin–Kamis", "08.00–21.00", [1, 2, 3, 4]],
    ["Jumat–Sabtu", "08.00–13.00", [5, 6]],
    ["Minggu", "09.00–22.00", [0]],
  ],
} as const;
