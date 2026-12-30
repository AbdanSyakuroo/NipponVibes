import type { PlaceId } from "@/scene/places";
import type { DestinationSlug, Photo } from "./destinations";

export type TravelPackage = {
  slug: string;
  name: string;
  summary: string;
  cities: DestinationSlug[];
  days: number;
  /**
   * Harga awal per orang dalam rupiah. Admin bisa mengubahnya, nilai aktif ada di database.
   * Dihitung Desember 2026 (¥1 = Rp 113): tiket pesawat rombongan 8,5 jt, separuh kamar bintang 3 per malam 0,9–1,5 jt,
   * pemandu, transportasi, dan tiket masuk, lalu 12% untuk agen. Dibandingkan dengan paket sejenis dari agen di Jakarta.
   */
  basePrice: number;
  baseSeats: number;
  cover: Photo & { id: PlaceId };
  includes: string[];
  excludes: string[];
  /** city: kota yang disinggahi hari itu, kalau rutenya lebih dari satu kota. */
  itinerary: { title: string; text: string; city?: DestinationSlug }[];
};

const includes = [
  "Tiket pesawat pulang pergi dari Jakarta",
  "Hotel bintang 3 dengan sarapan",
  "Kereta dan transportasi antar kota",
  "Pemandu berbahasa Indonesia",
  "Tiket masuk sesuai rencana perjalanan",
];
const excludes = ["Visa Jepang", "Makan siang dan makan malam", "Pengeluaran pribadi"];

const cover = (id: PlaceId, alt: string) => ({ id, src: `/images/${id}.webp`, alt });

export const travelPackages: TravelPackage[] = [
  {
    slug: "kyoto-kota-kuil",
    name: "Kyoto, kota kuil",
    summary: "Kuil emas, seribu torii, dan sore di Gion.",
    cities: ["kyoto"],
    days: 5,
    basePrice: 18_500_000,
    baseSeats: 20,
    cover: cover("kyoto-sakura", "Perahu di sungai Kyoto yang diapit pohon sakura"),
    includes: [...includes, "Pengalaman upacara teh"],
    excludes,
    itinerary: [
      { title: "Tiba di Kyoto", text: "Penjemputan di Bandara Kansai, lalu kereta ke Kyoto. Sore bebas di sekitar hotel." },
      { title: "Fushimi Inari dan Gion", text: "Berangkat pagi ke lorong torii. Sore menyusuri Gion sampai Pagoda Yasaka." },
      { title: "Kinkaku-ji dan Arashiyama", text: "Paviliun emas, lalu hutan bambu dan jembatan Togetsukyo." },
      { title: "Teh dan Kastil Nijo", text: "Upacara teh di pagi hari, dilanjutkan Kastil Nijo dan Pasar Nishiki." },
      { title: "Pulang", text: "Waktu bebas untuk oleh-oleh sebelum kereta ke bandara." },
    ],
  },
  {
    slug: "osaka-dapur-jepang",
    name: "Osaka, dapur Jepang",
    summary: "Tur makan malam, kastil, dan sehari di Universal.",
    cities: ["osaka"],
    days: 5,
    basePrice: 17_900_000,
    baseSeats: 24,
    cover: cover("osaka-malam", "Restoran berlampu di Shinsekai saat malam"),
    includes: [...includes, "Tiket Universal Studios Japan 1 hari"],
    excludes,
    itinerary: [
      { title: "Tiba di Osaka", text: "Penjemputan di Bandara Kansai. Malamnya jajan pertama di Dotonbori." },
      { title: "Kastil Osaka dan Kuromon", text: "Kastil di pagi hari, makan siang keliling Pasar Kuromon." },
      { title: "Universal Studios Japan", text: "Sehari penuh di taman, termasuk area Harry Potter." },
      { title: "Shinsekai", text: "Menara Tsutenkaku, kushikatsu, lalu belanja di Shinsaibashi." },
      { title: "Pulang", text: "Sarapan, lalu berangkat ke bandara." },
    ],
  },
  {
    slug: "nara-kota-rusa",
    name: "Nara, kota rusa",
    summary: "Perjalanan pelan di taman, kuil, dan gang tua.",
    cities: ["nara"],
    days: 4,
    basePrice: 15_900_000,
    baseSeats: 16,
    cover: cover("nara-momiji", "Pohon maple merah di Taman Nara"),
    includes,
    excludes,
    itinerary: [
      { title: "Tiba di Nara", text: "Penjemputan di Bandara Kansai dan perjalanan ke Nara." },
      { title: "Taman Nara dan Todai-ji", text: "Bertemu rusa sejak pagi, lalu melihat Buddha raksasa." },
      { title: "Kasuga Taisha dan Naramachi", text: "Kuil dengan ribuan lentera, sore di kafe rumah kayu." },
      { title: "Pulang", text: "Jalan pagi terakhir di taman sebelum ke bandara." },
    ],
  },
  {
    slug: "urayasu-disney",
    name: "Urayasu untuk keluarga",
    summary: "Dua hari di dua taman Disney, tanpa terburu-buru.",
    cities: ["urayasu"],
    days: 5,
    basePrice: 21_500_000,
    baseSeats: 24,
    cover: cover("urayasu-kastil-malam", "Kastil Cinderella menyala di malam hari"),
    includes: [...includes, "Tiket Tokyo Disneyland dan DisneySea"],
    excludes,
    itinerary: [
      { title: "Tiba di Urayasu", text: "Penjemputan di Bandara Haneda atau Narita, istirahat di hotel." },
      { title: "Tokyo Disneyland", text: "Sehari penuh, dari pembukaan sampai parade malam." },
      { title: "Tokyo DisneySea", text: "Sehari penuh di taman bertema laut." },
      { title: "Hari bebas", text: "Belanja di Ikspiari atau kereta 15 menit ke pusat Tokyo." },
      { title: "Pulang", text: "Sarapan dan perjalanan ke bandara." },
    ],
  },
  {
    slug: "shibuya-akhir-pekan",
    name: "Shibuya akhir pekan panjang",
    summary: "Mode, kopi, dan kota malam dalam empat hari.",
    cities: ["shibuya"],
    days: 4,
    basePrice: 17_500_000,
    baseSeats: 20,
    cover: cover("shibuya-malam", "Papan iklan Shibuya menyala di malam hari"),
    includes,
    excludes,
    itinerary: [
      { title: "Tiba di Shibuya", text: "Check-in, lalu menyeberangi Shibuya Crossing malam hari." },
      { title: "Harajuku dan Kuil Meiji", text: "Kuil di pagi hari, Takeshita Street dan Omotesando siangnya." },
      { title: "Hari belanja", text: "Rute toko pilihan pemandu, dari vintage sampai desainer lokal." },
      { title: "Pulang", text: "Kopi terakhir di Taman Yoyogi, lalu ke bandara." },
    ],
  },
  {
    slug: "tokyo-ibu-kota",
    name: "Tokyo, ibu kota",
    summary: "Asakusa, Skytree, dan Akihabara dalam satu rute.",
    cities: ["tokyo"],
    days: 5,
    basePrice: 18_900_000,
    baseSeats: 24,
    cover: cover("tokyo-menara", "Sakura mekar di tepi air dengan Tokyo Tower di belakang"),
    includes: [...includes, "Tiket dek pandang Tokyo Skytree"],
    excludes,
    itinerary: [
      { title: "Tiba di Tokyo", text: "Penjemputan di bandara, makan malam ramen dekat hotel." },
      { title: "Asakusa dan Skytree", text: "Senso-ji di pagi hari, dek pandang menjelang matahari terbenam." },
      { title: "Akihabara dan Ueno", text: "Toko elektronik, museum, dan Taman Ueno." },
      { title: "Tokyo Tower dan Ginza", text: "Taman istana, Ginza, lalu Tokyo Tower malam hari." },
      { title: "Pulang", text: "Waktu bebas sebelum ke bandara." },
    ],
  },
  {
    slug: "jalur-kansai",
    name: "Jalur Kansai",
    summary: "Kyoto, Nara, dan Osaka: tiga kota yang berdekatan.",
    cities: ["kyoto", "nara", "osaka"],
    days: 7,
    basePrice: 21_900_000,
    baseSeats: 20,
    cover: cover("kyoto-fushimi", "Lorong gerbang torii merah di Fushimi Inari"),
    includes,
    excludes,
    itinerary: [
      { title: "Tiba di Kyoto", text: "Penjemputan di Bandara Kansai dan kereta ke Kyoto.", city: "kyoto" },
      { title: "Kyoto timur", text: "Fushimi Inari, Kiyomizu-dera, dan sore di Gion.", city: "kyoto" },
      { title: "Kyoto barat", text: "Kinkaku-ji dan hutan bambu Arashiyama.", city: "kyoto" },
      { title: "Pindah ke Nara", text: "Kereta sekitar 45 menit. Taman Nara dan Todai-ji.", city: "nara" },
      { title: "Pindah ke Osaka", text: "Pagi di Naramachi, malam di Dotonbori.", city: "osaka" },
      { title: "Osaka", text: "Kastil Osaka, Pasar Kuromon, dan Shinsekai.", city: "osaka" },
      { title: "Pulang", text: "Berangkat ke Bandara Kansai.", city: "osaka" },
    ],
  },
  {
    slug: "enam-kota",
    name: "Enam kota, satu jalur",
    summary: "Seluruh jalur dari Teluk Tokyo sampai Osaka.",
    cities: ["urayasu", "tokyo", "shibuya", "kyoto", "nara", "osaka"],
    days: 10,
    basePrice: 32_900_000,
    baseSeats: 16,
    cover: cover("fuji-chureito", "Pagoda Chureito dan pohon maple dengan Gunung Fuji di belakang"),
    includes: [...includes, "Shinkansen Tokyo ke Kyoto", "Tiket Tokyo DisneySea"],
    excludes,
    itinerary: [
      { title: "Tiba di Urayasu", text: "Penjemputan di bandara, istirahat di hotel tepi teluk.", city: "urayasu" },
      { title: "Tokyo DisneySea", text: "Sehari penuh di taman.", city: "urayasu" },
      { title: "Tokyo", text: "Senso-ji, Skytree, dan Akihabara.", city: "tokyo" },
      { title: "Shibuya", text: "Kuil Meiji, Harajuku, dan Shibuya Crossing.", city: "shibuya" },
      { title: "Shinkansen ke Kyoto", text: "Sekitar dua jam lebih. Duduk di sisi kanan untuk melihat Gunung Fuji.", city: "kyoto" },
      { title: "Kyoto", text: "Fushimi Inari, Kinkaku-ji, dan Gion.", city: "kyoto" },
      { title: "Nara", text: "Taman rusa dan Todai-ji.", city: "nara" },
      { title: "Osaka", text: "Kastil Osaka dan jajan malam di Dotonbori.", city: "osaka" },
      { title: "Hari bebas di Osaka", text: "Universal Studios Japan (tiket terpisah) atau belanja.", city: "osaka" },
      { title: "Pulang", text: "Berangkat dari Bandara Kansai.", city: "osaka" },
    ],
  },
];

export const getTravelPackage = (slug: string) => travelPackages.find((p) => p.slug === slug);

export const addons = [
  { id: "hotel", name: "Naik ke hotel bintang 4", price: 750_000, perNight: true },
  /** Tarif kedutaan Rp 1.650.000 sejak Juli 2026, biaya JVAC Rp 290.000, sisanya jasa pengurusan. */
  { id: "visa", name: "Visa Jepang, kami yang urus", price: 2_300_000, perNight: false },
  { id: "asuransi", name: "Asuransi perjalanan", price: 350_000, perNight: false },
] as const;

export type AddonId = (typeof addons)[number]["id"];

/** Harga awal sebelum disesuaikan Desember 2026, supaya database lama ikut diperbarui sekali. Harga yang sudah diubah admin tidak disentuh. */
export const oldPrices: Record<string, number> = {
  "kyoto-kota-kuil": 16_900_000, "osaka-dapur-jepang": 15_900_000, "nara-kota-rusa": 14_500_000,
  "urayasu-disney": 18_900_000, "shibuya-akhir-pekan": 14_900_000, "tokyo-ibu-kota": 16_500_000,
};
