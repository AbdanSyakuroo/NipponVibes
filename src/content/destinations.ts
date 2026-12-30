import type { PhotoId, PlaceId } from "@/scene/places";

export type DestinationSlug = "urayasu" | "tokyo" | "shibuya" | "kyoto" | "nara" | "osaka";

export type Photo = { id: PhotoId; src: string; alt: string };

/** Satu pemandangan yang bisa dimasuki, dengan keterangan waktunya. */
export type View = { id: PlaceId; alt: string; label: "Siang" | "Senja" | "Malam" };

export type Destination = {
  slug: DestinationSlug;
  name: string;
  kanji: string;
  kana: string;
  /** Warna jalur kota ini, dipakai konsisten di seluruh situs. */
  color: string;
  tagline: string;
  intro: string[];
  season: string;
  /** Bulan yang disarankan (1–12), sejalan dengan `season`. */
  months: number[];
  stay: string;
  food: string;
  cover: Photo;
  /** Dua pemandangan utama. Yang pertama dipakai di beranda dan saat halaman kota dibuka. */
  views: [View, View];
  gallery: Photo[];
  highlights: { name: string; text: string; photo?: Photo }[];
  /** poster: foto yang tidak dipakai di bagian lain halaman kota. */
  video: { id: string; title: string; poster: PhotoId };
  coords: [lat: number, lon: number];
};

const img = (id: PhotoId, alt: string): Photo => ({ id, src: `/images/${id}.webp`, alt });

/** Urutannya adalah urutan perhentian di jalur, dari timur ke barat. */
export const destinations: Destination[] = [
  {
    slug: "urayasu",
    name: "Urayasu",
    kanji: "浦安",
    kana: "うらやす",
    color: "#B5366F",
    tagline: "Dua taman Disney di tepi Teluk Tokyo",
    intro: [
      "Urayasu adalah rumah bagi Tokyo Disney Resort. Ada dua taman di sini: Tokyo Disneyland dengan kastil Cinderella, dan Tokyo DisneySea yang bertema pelabuhan dan petualangan laut.",
      "Kota ini hanya sekitar 15 menit naik kereta dari Stasiun Tokyo, jadi mudah digabung dengan liburan di ibu kota. Cocok untuk keluarga, juga untuk rombongan teman.",
    ],
    season: "April–Mei dan Oktober–November, saat cuaca nyaman untuk antre di luar",
    months: [4, 5, 10, 11],
    stay: "2–3 hari",
    food: "Popcorn aneka rasa dan camilan berbentuk karakter",
    cover: img("urayasu-kastil-siang", "Kastil Cinderella di Tokyo Disneyland"),
    views: [
      { id: "urayasu-kastil-siang", alt: "Kastil Cinderella di bawah langit biru, dilihat dari seberang taman", label: "Siang" },
      { id: "urayasu-kastil-malam", alt: "Kastil Cinderella menyala ungu dan biru di malam hari", label: "Malam" },
    ],
    gallery: [
      img("urayasu-disneysea", "Gunung Prometheus dan benteng di Tokyo DisneySea"),
      img("urayasu-pelabuhan", "Perairan di tengah taman dengan deretan bangunan bergaya Mediterania"),
      img("urayasu-kapal", "Kapal uap putih melintas di sungai taman"),
      img("urayasu-arabian", "Kubah biru bermotif emas di area Arabian Coast"),
    ],
    highlights: [
      { name: "Tokyo Disneyland", text: "Parade, wahana klasik, dan kastil yang jadi titik foto utama.", photo: img("urayasu-kastil-siang", "Kastil Cinderella di Tokyo Disneyland") },
      { name: "Tokyo DisneySea", text: "Taman bertema laut dengan gunung berapi dan kota pelabuhan.", photo: img("urayasu-disneysea", "Gunung Prometheus dan benteng di Tokyo DisneySea") },
      { name: "Tepi Teluk Tokyo", text: "Jalur pejalan kaki yang tenang setelah seharian di taman." },
    ],
    video: { id: "ZnBDqE95Egs", title: "Ulasan Tokyo Disneyland, oleh Coaster Studios", poster: "urayasu-arabian" },
    coords: [35.63, 139.88],
  },
  {
    slug: "tokyo",
    name: "Tokyo",
    kanji: "東京",
    kana: "とうきょう",
    color: "#1F5FA8",
    tagline: "Menara, kuil tua, dan distrik yang tak pernah sama",
    intro: [
      "Tokyo bergerak cepat, tapi sudut tenangnya selalu dekat. Pagi di gerbang Kaminarimon, siang di toko elektronik Akihabara, malam melihat kota dari menara.",
      "Tiap distrik punya karakter sendiri. Asakusa menyimpan suasana lama, Akihabara jadi pusat anime dan gim, sementara taman di sekitar Istana Kekaisaran memberi jeda dari keramaian.",
    ],
    season: "Akhir Maret–awal April untuk sakura, November untuk daun gugur",
    months: [3, 4, 11],
    stay: "3–4 hari",
    food: "Sushi, ramen, dan monjayaki",
    cover: img("tokyo-malam", "Tokyo Tower menyala di antara gedung saat senja"),
    views: [
      { id: "tokyo-malam", alt: "Tokyo Tower menyala di antara gedung saat senja", label: "Malam" },
      { id: "tokyo-menara", alt: "Sakura mekar di tepi air dengan Tokyo Tower di belakang", label: "Siang" },
    ],
    gallery: [
      img("tokyo-sensoji", "Gerbang merah Kaminarimon di kuil Senso-ji"),
      img("tokyo-akihabara", "Papan neon di jalan Akihabara"),
      img("tokyo-menara", "Sakura mekar di tepi air dengan Tokyo Tower di belakang"),
      img("tokyo-skytree", "Lorong kaca melingkar di Tokyo Skytree"),
    ],
    highlights: [
      { name: "Kuil Senso-ji", text: "Kuil tertua di Tokyo, dengan jalan jajanan Nakamise di depannya.", photo: img("tokyo-sensoji", "Gerbang merah Kaminarimon di kuil Senso-ji") },
      { name: "Tokyo Skytree", text: "Menara setinggi 634 meter dengan dua dek pandang.", photo: img("tokyo-skytree", "Lorong kaca melingkar di Tokyo Skytree") },
      { name: "Akihabara", text: "Toko elektronik, figur, dan gim bertingkat-tingkat.", photo: img("tokyo-akihabara", "Papan neon di jalan Akihabara") },
    ],
    video: { id: "pJwjgXcJ4zQ", title: "Jalan kaki di Shinjuku, oleh Growing With Thuong", poster: "tokyo-sensoji" },
    coords: [35.68, 139.77],
  },
  {
    slug: "shibuya",
    name: "Shibuya",
    kanji: "渋谷",
    kana: "しぶや",
    color: "#2B7A3D",
    tagline: "Persimpangan tersibuk dan pusat gaya anak muda",
    intro: [
      "Shibuya adalah distrik di Tokyo yang dikenal lewat persimpangannya. Setiap lampu hijau, ratusan orang menyeberang dari segala arah sekaligus.",
      "Berjalan sedikit ke utara, Anda sampai di Harajuku dengan Takeshita Street yang penuh warna. Di sebelahnya, hutan Kuil Meiji dan Taman Yoyogi terasa seperti kota lain.",
    ],
    season: "Sepanjang tahun, paling hidup saat sore sampai malam",
    months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    stay: "1–2 hari",
    food: "Crepe Harajuku dan izakaya di gang Nonbei Yokocho",
    cover: img("shibuya-crossing", "Penyeberangan Shibuya dilihat dari atas"),
    views: [
      { id: "shibuya-crossing", alt: "Penyeberangan Shibuya dilihat dari atas", label: "Siang" },
      { id: "shibuya-malam", alt: "Papan iklan Shibuya menyala di malam hari", label: "Malam" },
    ],
    gallery: [
      img("shibuya-takeshita", "Kerumunan di gerbang Takeshita Street, Harajuku"),
      img("shibuya-malam", "Shibuya saat malam dengan lampu papan iklan"),
      img("shibuya-meiji", "Halaman dalam Kuil Meiji"),
      img("shibuya-yoyogi", "Pohon sakura di Taman Yoyogi"),
    ],
    highlights: [
      { name: "Shibuya Crossing", text: "Seberangi sekali, lalu lihat lagi dari lantai atas gedung sekitar.", photo: img("shibuya-crossing", "Penyeberangan Shibuya dilihat dari atas") },
      { name: "Takeshita Street", text: "Jalan pejalan kaki berisi toko pakaian, aksesori, dan crepe.", photo: img("shibuya-takeshita", "Kerumunan di gerbang Takeshita Street, Harajuku") },
      { name: "Kuil Meiji", text: "Kuil Shinto di tengah hutan kota, gratis dan buka sejak pagi.", photo: img("shibuya-meiji", "Halaman dalam Kuil Meiji") },
    ],
    video: { id: "VdjN7YVhAns", title: "Berjalan di Shibuya saat salju turun", poster: "shibuya-yoyogi" },
    coords: [35.66, 139.7],
  },
  {
    slug: "kyoto",
    name: "Kyoto",
    kanji: "京都",
    kana: "きょうと",
    color: "#7A4B9A",
    tagline: "Ribuan gerbang merah dan kuil berlapis emas",
    intro: [
      "Kyoto pernah menjadi ibu kota Jepang selama lebih dari seribu tahun. Jejaknya masih mudah ditemui: Kinkaku-ji yang berlapis emas, lorong gerbang Fushimi Inari, dan jalan batu di Gion.",
      "Kota ini juga tempat terbaik untuk mencoba upacara teh dan kaiseki, hidangan berurutan yang mengikuti musim. Datang pagi-pagi supaya kuil masih lengang.",
    ],
    season: "Awal April untuk sakura, pertengahan–akhir November untuk momiji",
    months: [4, 11],
    stay: "3 hari",
    food: "Matcha Uji, yudofu, dan kaiseki",
    cover: img("kyoto-yasaka", "Dua orang berkimono berjalan menuju Pagoda Yasaka"),
    views: [
      { id: "kyoto-yasaka", alt: "Dua orang berkimono berjalan menuju Pagoda Yasaka saat senja", label: "Senja" },
      { id: "kyoto-fushimi", alt: "Lorong gerbang torii merah di Fushimi Inari", label: "Siang" },
    ],
    gallery: [
      img("kyoto-fushimi", "Lorong gerbang torii merah di Fushimi Inari"),
      img("kyoto-senja", "Atap rumah Kyoto dan Pagoda Yasaka saat senja"),
      img("kyoto-kinkakuji", "Paviliun emas Kinkaku-ji memantul di kolam"),
      img("kyoto-sakura", "Perahu di sungai yang diapit pohon sakura"),
    ],
    highlights: [
      { name: "Kinkaku-ji", text: "Paviliun tiga lantai dengan tiga gaya arsitektur berbeda.", photo: img("kyoto-kinkakuji", "Paviliun emas Kinkaku-ji memantul di kolam") },
      { name: "Fushimi Inari Taisha", text: "Jalur ribuan torii yang mendaki sampai puncak bukit.", photo: img("kyoto-fushimi", "Lorong gerbang torii merah di Fushimi Inari") },
      { name: "Gion", text: "Distrik geisha dengan rumah kayu dan lampion.", photo: img("kyoto-yasaka", "Dua orang berkimono berjalan menuju Pagoda Yasaka") },
    ],
    video: { id: "uo8nx1eDUlc", title: "Kyoto in 2022, oleh Japan Guide", poster: "kyoto-sakura" },
    coords: [35.01, 135.77],
  },
  {
    slug: "nara",
    name: "Nara",
    kanji: "奈良",
    kana: "なら",
    color: "#8F5411",
    tagline: "Rusa bebas berkeliaran di sekitar Buddha raksasa",
    intro: [
      "Di Taman Nara, lebih dari seribu rusa hidup bebas. Beli biskuit khusus rusa di taman, dan beberapa di antaranya akan menunduk sebelum meminta.",
      "Kuil Todai-ji menyimpan Daibutsu, patung Buddha perunggu setinggi sekitar 15 meter. Setelah itu, telusuri Naramachi, kawasan rumah pedagang lama dengan gang-gang kecil.",
    ],
    season: "April untuk sakura, November saat daun di taman memerah",
    months: [4, 11],
    stay: "1–2 hari",
    food: "Kakinoha-zushi dan mochi yomogi",
    cover: img("nara-todaiji", "Aula utama Todai-ji dilihat dari seberang kolam"),
    views: [
      { id: "nara-kasuga", alt: "Pengunjung berjalan melewati gerbang kuil di Nara", label: "Siang" },
      { id: "nara-lampion", alt: "Ratusan lentera menyala di ruang gelap Kasuga Taisha", label: "Malam" },
    ],
    gallery: [
      img("nara-momiji", "Pohon maple merah di Taman Nara"),
      img("nara-patung", "Patung berlapis emas di dalam Todai-ji"),
      img("nara-kasuga", "Pengunjung berjalan melewati gerbang kuil di Nara"),
    ],
    highlights: [
      { name: "Kuil Todai-ji", text: "Aula kayu raksasa yang menaungi Buddha perunggu.", photo: img("nara-todaiji", "Aula utama Todai-ji dilihat dari seberang kolam") },
      { name: "Taman Nara", text: "Rusa jinak, padang rumput, dan pohon maple.", photo: img("nara-momiji", "Pohon maple merah di Taman Nara") },
      { name: "Naramachi", text: "Rumah kayu tua yang kini jadi kafe dan toko kerajinan." },
    ],
    video: { id: "7-eVFSns8VM", title: "Panduan wisata Nara, oleh Happy Trip", poster: "nara-todaiji" },
    coords: [34.69, 135.8],
  },
  {
    slug: "osaka",
    name: "Osaka",
    kanji: "大阪",
    kana: "おおさか",
    color: "#B84708",
    tagline: "Dapur Jepang yang ramai sampai larut",
    intro: [
      "Osaka dijuluki Dapur Jepang, dan warganya serius soal itu. Takoyaki di Dotonbori, okonomiyaki di atas pelat panas, dan makanan laut segar di Pasar Kuromon.",
      "Di luar urusan makan, ada Kastil Osaka dengan parit dan tembok batunya, lampu Shinsekai di bawah Menara Tsutenkaku, dan Universal Studios Japan.",
    ],
    season: "Maret–Mei dan Oktober–November",
    months: [3, 4, 5, 10, 11],
    stay: "2–3 hari",
    food: "Takoyaki, okonomiyaki, dan kushikatsu",
    cover: img("osaka-shinsekai", "Jalan Shinsekai dengan Menara Tsutenkaku"),
    views: [
      { id: "osaka-dotonbori", alt: "Kanal Dotonbori dikelilingi papan neon di malam hari", label: "Malam" },
      { id: "osaka-shinsekai", alt: "Jalan Shinsekai dengan Menara Tsutenkaku", label: "Siang" },
    ],
    gallery: [
      img("osaka-dotonbori", "Kanal Dotonbori dikelilingi papan neon"),
      img("osaka-kastil", "Kastil Osaka di balik tembok batu"),
      img("osaka-malam", "Restoran di Shinsekai saat malam"),
      img("osaka-universal", "Gerbang Universal Studios Japan"),
    ],
    highlights: [
      { name: "Dotonbori", text: "Kanal, papan neon, dan jajanan di setiap sudut.", photo: img("osaka-dotonbori", "Kanal Dotonbori dikelilingi papan neon") },
      { name: "Kastil Osaka", text: "Kastil dengan taman luas dan museum di dalamnya.", photo: img("osaka-kastil", "Kastil Osaka di balik tembok batu") },
      { name: "Universal Studios Japan", text: "Taman film dengan area Harry Potter dan Minion.", photo: img("osaka-universal", "Gerbang Universal Studios Japan") },
    ],
    video: { id: "kG8VECrip1o", title: "Jalan kaki di Osaka, oleh HP Walking Tours", poster: "osaka-shinsekai" },
    coords: [34.69, 135.5],
  },
];

export const getDestination = (slug: string) => destinations.find((d) => d.slug === slug);
