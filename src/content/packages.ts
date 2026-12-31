import { pick, type Both } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import type { PlaceId } from "@/scene/places";
import { img, type Photo } from "./alts";
import type { DestinationSlug } from "./cities";

/** Satu hari di rencana perjalanan. city: kota yang disinggahi hari itu, kalau rutenya lebih dari satu kota. photo: pemandangan di jendelanya. */
export type Day = { title: string; text: string; city?: DestinationSlug; photo: Photo };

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
  cover: Photo<PlaceId>;
  includes: string[];
  excludes: string[];
  itinerary: Day[];
};

const includes = [
  { id: "Tiket pesawat pulang pergi dari Jakarta", en: "Return flights from Jakarta" },
  { id: "Hotel bintang 3 dengan sarapan", en: "3-star hotel with breakfast" },
  { id: "Kereta dan transportasi antar kota", en: "Trains and transport between cities" },
  { id: "Pemandu berbahasa Indonesia", en: "Indonesian-speaking guide" },
  { id: "Tiket masuk sesuai rencana perjalanan", en: "Entrance tickets as listed in the itinerary" },
];
const excludes = [{ id: "Visa Jepang", en: "Japanese visa" }, { id: "Makan siang dan makan malam", en: "Lunches and dinners" }, { id: "Pengeluaran pribadi", en: "Personal expenses" }];
const arrive = (city: string) => ({ id: `Tiba di ${city}`, en: `Arrive in ${city}` });
const home = { id: "Pulang", en: "Fly home" };

const trips: Both<TravelPackage>[] = [
  {
    slug: "kyoto-kota-kuil",
    name: { id: "Kyoto, kota kuil", en: "Kyoto, city of temples" },
    summary: { id: "Kuil emas, seribu torii, dan sore di Gion.", en: "A golden temple, a thousand torii and an afternoon in Gion." },
    cities: ["kyoto"],
    days: 5,
    basePrice: 18_500_000,
    baseSeats: 20,
    cover: img("kyoto-sakura"),
    includes: [...includes, { id: "Pengalaman upacara teh", en: "Tea ceremony experience" }],
    excludes,
    itinerary: [
      { title: arrive("Kyoto"), text: { id: "Penjemputan di Bandara Kansai, lalu kereta ke Kyoto. Sore bebas di sekitar hotel.", en: "Pick-up at Kansai Airport, then the train to Kyoto. A free afternoon around the hotel." }, photo: img("kyoto-senja") },
      { title: { id: "Fushimi Inari dan Gion", en: "Fushimi Inari and Gion" }, text: { id: "Berangkat pagi ke lorong torii. Sore menyusuri Gion sampai Pagoda Yasaka.", en: "An early start for the torii tunnels. In the afternoon, a walk through Gion to Yasaka Pagoda." }, photo: img("kyoto-fushimi") },
      { title: { id: "Kinkaku-ji dan Arashiyama", en: "Kinkaku-ji and Arashiyama" }, text: { id: "Paviliun emas, lalu hutan bambu dan jembatan Togetsukyo.", en: "The golden pavilion, then the bamboo grove and Togetsukyo Bridge." }, photo: img("kyoto-kinkakuji") },
      { title: { id: "Teh dan Kastil Nijo", en: "Tea and Nijo Castle" }, text: { id: "Upacara teh di pagi hari, dilanjutkan Kastil Nijo dan Pasar Nishiki.", en: "A tea ceremony in the morning, followed by Nijo Castle and Nishiki Market." }, photo: img("kyoto-yasaka") },
      { title: home, text: { id: "Waktu bebas untuk oleh-oleh sebelum kereta ke bandara.", en: "Free time for souvenirs before the train to the airport." }, photo: img("kereta") },
    ],
  },
  {
    slug: "osaka-dapur-jepang",
    name: { id: "Osaka, dapur Jepang", en: "Osaka, Japan’s kitchen" },
    summary: { id: "Tur makan malam, kastil, dan sehari di Universal.", en: "An evening food tour, the castle and a day at Universal." },
    cities: ["osaka"],
    days: 5,
    basePrice: 17_900_000,
    baseSeats: 24,
    cover: img("osaka-malam"),
    includes: [...includes, { id: "Tiket Universal Studios Japan 1 hari", en: "1-day ticket to Universal Studios Japan" }],
    excludes,
    itinerary: [
      { title: arrive("Osaka"), text: { id: "Penjemputan di Bandara Kansai. Malamnya jajan pertama di Dotonbori.", en: "Pick-up at Kansai Airport. Your first street food that night in Dotonbori." }, photo: img("osaka-dotonbori") },
      { title: { id: "Kastil Osaka dan Kuromon", en: "Osaka Castle and Kuromon" }, text: { id: "Kastil di pagi hari, makan siang keliling Pasar Kuromon.", en: "The castle in the morning, then lunch while exploring Kuromon Market." }, photo: img("osaka-kastil") },
      { title: "Universal Studios Japan", text: { id: "Sehari penuh di taman, termasuk area Harry Potter.", en: "A full day in the park, including the Harry Potter area." }, photo: img("osaka-universal") },
      { title: "Shinsekai", text: { id: "Menara Tsutenkaku, kushikatsu, lalu belanja di Shinsaibashi.", en: "Tsutenkaku Tower and kushikatsu, then shopping in Shinsaibashi." }, photo: img("osaka-shinsekai") },
      { title: home, text: { id: "Sarapan, lalu berangkat ke bandara.", en: "Breakfast, then off to the airport." }, photo: img("kereta") },
    ],
  },
  {
    slug: "nara-kota-rusa",
    name: { id: "Nara, kota rusa", en: "Nara, city of deer" },
    summary: { id: "Perjalanan pelan di taman, kuil, dan gang tua.", en: "A slow trip through parks, temples and old lanes." },
    cities: ["nara"],
    days: 4,
    basePrice: 15_900_000,
    baseSeats: 16,
    cover: img("nara-momiji"),
    includes,
    excludes,
    itinerary: [
      { title: arrive("Nara"), text: { id: "Penjemputan di Bandara Kansai dan perjalanan ke Nara.", en: "Pick-up at Kansai Airport and the journey to Nara." }, photo: img("nara-kasuga") },
      { title: { id: "Taman Nara dan Todai-ji", en: "Nara Park and Todai-ji" }, text: { id: "Bertemu rusa sejak pagi, lalu melihat Buddha raksasa.", en: "Meet the deer from early morning, then see the giant Buddha." }, photo: img("nara-todaiji") },
      { title: { id: "Kasuga Taisha dan Naramachi", en: "Kasuga Taisha and Naramachi" }, text: { id: "Kuil dengan ribuan lentera, sore di kafe rumah kayu.", en: "A shrine with thousands of lanterns, then an afternoon in a café in an old wooden house." }, photo: img("nara-lampion") },
      { title: home, text: { id: "Jalan pagi terakhir di taman sebelum ke bandara.", en: "One last morning walk in the park before the airport." }, photo: img("nara-momiji") },
    ],
  },
  {
    slug: "urayasu-disney",
    name: { id: "Urayasu untuk keluarga", en: "Urayasu for families" },
    summary: { id: "Dua hari di dua taman Disney, tanpa terburu-buru.", en: "Two days in two Disney parks, without rushing." },
    cities: ["urayasu"],
    days: 5,
    basePrice: 21_500_000,
    baseSeats: 24,
    cover: img("urayasu-kastil-malam"),
    includes: [...includes, { id: "Tiket Tokyo Disneyland dan DisneySea", en: "Tickets to Tokyo Disneyland and DisneySea" }],
    excludes,
    itinerary: [
      { title: arrive("Urayasu"), text: { id: "Penjemputan di Bandara Haneda atau Narita, istirahat di hotel.", en: "Pick-up at Haneda or Narita Airport, then rest at the hotel." }, photo: img("urayasu-kastil-malam") },
      { title: "Tokyo Disneyland", text: { id: "Sehari penuh, dari pembukaan sampai parade malam.", en: "A full day, from opening time to the night parade." }, photo: img("urayasu-kastil-siang") },
      { title: "Tokyo DisneySea", text: { id: "Sehari penuh di taman bertema laut.", en: "A full day in the sea-themed park." }, photo: img("urayasu-disneysea") },
      { title: { id: "Hari bebas", en: "Free day" }, text: { id: "Belanja di Ikspiari atau kereta 15 menit ke pusat Tokyo.", en: "Shopping at Ikspiari, or a 15-minute train ride to central Tokyo." }, photo: img("tokyo-malam") },
      { title: home, text: { id: "Sarapan dan perjalanan ke bandara.", en: "Breakfast and the journey to the airport." }, photo: img("kereta") },
    ],
  },
  {
    slug: "shibuya-akhir-pekan",
    name: { id: "Shibuya akhir pekan panjang", en: "Shibuya long weekend" },
    summary: { id: "Mode, kopi, dan kota malam dalam empat hari.", en: "Fashion, coffee and the city at night in four days." },
    cities: ["shibuya"],
    days: 4,
    basePrice: 17_500_000,
    baseSeats: 20,
    cover: img("shibuya-malam"),
    includes,
    excludes,
    itinerary: [
      { title: arrive("Shibuya"), text: { id: "Check-in, lalu menyeberangi Shibuya Crossing malam hari.", en: "Check in, then cross Shibuya Crossing at night." }, photo: img("shibuya-malam") },
      { title: { id: "Harajuku dan Kuil Meiji", en: "Harajuku and Meiji Shrine" }, text: { id: "Kuil di pagi hari, Takeshita Street dan Omotesando siangnya.", en: "The shrine in the morning, Takeshita Street and Omotesando in the afternoon." }, photo: img("shibuya-meiji") },
      { title: { id: "Hari belanja", en: "Shopping day" }, text: { id: "Rute toko pilihan pemandu, dari vintage sampai desainer lokal.", en: "A round of shops picked by your guide, from vintage to local designers." }, photo: img("shibuya-takeshita") },
      { title: home, text: { id: "Kopi terakhir di Taman Yoyogi, lalu ke bandara.", en: "One last coffee in Yoyogi Park, then the airport." }, photo: img("shibuya-yoyogi") },
    ],
  },
  {
    slug: "tokyo-ibu-kota",
    name: { id: "Tokyo, ibu kota", en: "Tokyo, the capital" },
    summary: { id: "Asakusa, Skytree, dan Akihabara dalam satu rute.", en: "Asakusa, Skytree and Akihabara in one route." },
    cities: ["tokyo"],
    days: 5,
    basePrice: 18_900_000,
    baseSeats: 24,
    cover: img("tokyo-menara"),
    includes: [...includes, { id: "Tiket dek pandang Tokyo Skytree", en: "Tokyo Skytree observation deck ticket" }],
    excludes,
    itinerary: [
      { title: arrive("Tokyo"), text: { id: "Penjemputan di bandara, makan malam ramen dekat hotel.", en: "Pick-up at the airport, then ramen for dinner near the hotel." }, photo: img("tokyo-malam") },
      { title: { id: "Asakusa dan Skytree", en: "Asakusa and Skytree" }, text: { id: "Senso-ji di pagi hari, dek pandang menjelang matahari terbenam.", en: "Senso-ji in the morning, the observation deck just before sunset." }, photo: img("tokyo-sensoji") },
      { title: { id: "Akihabara dan Ueno", en: "Akihabara and Ueno" }, text: { id: "Toko elektronik, museum, dan Taman Ueno.", en: "Electronics shops, museums and Ueno Park." }, photo: img("tokyo-akihabara") },
      { title: { id: "Tokyo Tower dan Ginza", en: "Tokyo Tower and Ginza" }, text: { id: "Taman istana, Ginza, lalu Tokyo Tower malam hari.", en: "The palace gardens and Ginza, then Tokyo Tower at night." }, photo: img("tokyo-menara") },
      { title: home, text: { id: "Waktu bebas sebelum ke bandara.", en: "Free time before the airport." }, photo: img("kereta") },
    ],
  },
  {
    slug: "jalur-kansai",
    name: { id: "Jalur Kansai", en: "Kansai line" },
    summary: { id: "Kyoto, Nara, dan Osaka: tiga kota yang berdekatan.", en: "Kyoto, Nara and Osaka: three cities close together." },
    cities: ["kyoto", "nara", "osaka"],
    days: 7,
    basePrice: 21_900_000,
    baseSeats: 20,
    cover: img("kyoto-fushimi"),
    includes,
    excludes,
    itinerary: [
      { title: arrive("Kyoto"), text: { id: "Penjemputan di Bandara Kansai dan kereta ke Kyoto.", en: "Pick-up at Kansai Airport and the train to Kyoto." }, city: "kyoto", photo: img("kyoto-senja") },
      { title: { id: "Kyoto timur", en: "Eastern Kyoto" }, text: { id: "Fushimi Inari, Kiyomizu-dera, dan sore di Gion.", en: "Fushimi Inari, Kiyomizu-dera and a late afternoon in Gion." }, city: "kyoto", photo: img("kyoto-fushimi") },
      { title: { id: "Kyoto barat", en: "Western Kyoto" }, text: { id: "Kinkaku-ji dan hutan bambu Arashiyama.", en: "Kinkaku-ji and the bamboo grove of Arashiyama." }, city: "kyoto", photo: img("kyoto-kinkakuji") },
      { title: { id: "Pindah ke Nara", en: "On to Nara" }, text: { id: "Kereta sekitar 45 menit. Taman Nara dan Todai-ji.", en: "About 45 minutes by train. Nara Park and Todai-ji." }, city: "nara", photo: img("nara-todaiji") },
      { title: { id: "Pindah ke Osaka", en: "On to Osaka" }, text: { id: "Pagi di Naramachi, malam di Dotonbori.", en: "Morning in Naramachi, night in Dotonbori." }, city: "osaka", photo: img("osaka-dotonbori") },
      { title: "Osaka", text: { id: "Kastil Osaka, Pasar Kuromon, dan Shinsekai.", en: "Osaka Castle, Kuromon Market and Shinsekai." }, city: "osaka", photo: img("osaka-shinsekai") },
      { title: home, text: { id: "Berangkat ke Bandara Kansai.", en: "Departure from Kansai Airport." }, city: "osaka", photo: img("kereta") },
    ],
  },
  {
    slug: "enam-kota",
    name: { id: "Enam kota, satu jalur", en: "Six cities, one line" },
    summary: { id: "Seluruh jalur dari Teluk Tokyo sampai Osaka.", en: "The whole line, from Tokyo Bay to Osaka." },
    cities: ["urayasu", "tokyo", "shibuya", "kyoto", "nara", "osaka"],
    days: 10,
    basePrice: 32_900_000,
    baseSeats: 16,
    cover: img("fuji-chureito"),
    includes: [...includes, { id: "Shinkansen Tokyo ke Kyoto", en: "Shinkansen from Tokyo to Kyoto" }, { id: "Tiket Tokyo DisneySea", en: "Tokyo DisneySea ticket" }],
    excludes,
    itinerary: [
      { title: arrive("Urayasu"), text: { id: "Penjemputan di bandara, istirahat di hotel tepi teluk.", en: "Pick-up at the airport, then rest at a hotel by the bay." }, city: "urayasu", photo: img("urayasu-pelabuhan") },
      { title: "Tokyo DisneySea", text: { id: "Sehari penuh di taman.", en: "A full day in the park." }, city: "urayasu", photo: img("urayasu-disneysea") },
      { title: "Tokyo", text: { id: "Senso-ji, Skytree, dan Akihabara.", en: "Senso-ji, Skytree and Akihabara." }, city: "tokyo", photo: img("tokyo-sensoji") },
      { title: "Shibuya", text: { id: "Kuil Meiji, Harajuku, dan Shibuya Crossing.", en: "Meiji Shrine, Harajuku and Shibuya Crossing." }, city: "shibuya", photo: img("shibuya-crossing") },
      { title: { id: "Shinkansen ke Kyoto", en: "Shinkansen to Kyoto" }, text: { id: "Sekitar dua jam lebih. Duduk di sisi kanan untuk melihat Gunung Fuji.", en: "A little over two hours. Sit on the right-hand side to see Mount Fuji." }, city: "kyoto", photo: img("kereta-danau") },
      { title: "Kyoto", text: { id: "Fushimi Inari, Kinkaku-ji, dan Gion.", en: "Fushimi Inari, Kinkaku-ji and Gion." }, city: "kyoto", photo: img("kyoto-fushimi") },
      { title: "Nara", text: { id: "Taman rusa dan Todai-ji.", en: "The deer park and Todai-ji." }, city: "nara", photo: img("nara-todaiji") },
      { title: "Osaka", text: { id: "Kastil Osaka dan jajan malam di Dotonbori.", en: "Osaka Castle, then street food at night in Dotonbori." }, city: "osaka", photo: img("osaka-dotonbori") },
      { title: { id: "Hari bebas di Osaka", en: "Free day in Osaka" }, text: { id: "Universal Studios Japan (tiket terpisah) atau belanja.", en: "Universal Studios Japan (ticket not included) or shopping." }, city: "osaka", photo: img("osaka-universal") },
      { title: home, text: { id: "Berangkat dari Bandara Kansai.", en: "Departure from Kansai Airport." }, city: "osaka", photo: img("kereta") },
    ],
  },
];

export const travelPackages: Record<Lang, TravelPackage[]> = { id: pick<TravelPackage[]>(trips, "id"), en: pick<TravelPackage[]>(trips, "en") };

export const getTravelPackage = (slug: string, lang: Lang) => travelPackages[lang].find((p) => p.slug === slug);

/** Harga awal sebelum disesuaikan Desember 2026, supaya database lama ikut diperbarui sekali. Harga yang sudah diubah admin tidak disentuh. */
export const oldPrices: Record<string, number> = {
  "kyoto-kota-kuil": 16_900_000, "osaka-dapur-jepang": 15_900_000, "nara-kota-rusa": 14_500_000,
  "urayasu-disney": 18_900_000, "shibuya-akhir-pekan": 14_900_000, "tokyo-ibu-kota": 16_500_000,
};
