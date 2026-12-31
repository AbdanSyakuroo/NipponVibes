import { pick, type Both } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import type { PhotoId, PlaceId } from "@/scene/places";
import { img, type Photo } from "./alts";
import { cities, type City, type DestinationSlug } from "./cities";

/** Satu pemandangan yang bisa dimasuki, dengan waktunya. */
export type View = Photo<PlaceId> & { time: "siang" | "senja" | "malam" };

export type Destination = City & {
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

const stories: Record<DestinationSlug, Both<Omit<Destination, keyof City>>> = {
  urayasu: {
    tagline: { id: "Dua taman Disney di tepi Teluk Tokyo", en: "Two Disney parks on the edge of Tokyo Bay" },
    intro: [
      {
        id: "Urayasu adalah rumah bagi Tokyo Disney Resort. Ada dua taman di sini: Tokyo Disneyland dengan kastil Cinderella, dan Tokyo DisneySea yang bertema pelabuhan dan petualangan laut.",
        en: "Urayasu is home to Tokyo Disney Resort. There are two parks here: Tokyo Disneyland with Cinderella Castle, and Tokyo DisneySea, themed around harbours and adventures at sea.",
      },
      {
        id: "Kota ini hanya sekitar 15 menit naik kereta dari Stasiun Tokyo, jadi mudah digabung dengan liburan di ibu kota. Cocok untuk keluarga, juga untuk rombongan teman.",
        en: "The city is only about 15 minutes by train from Tokyo Station, so it fits easily into a trip to the capital. It suits families as well as groups of friends.",
      },
    ],
    season: { id: "April–Mei dan Oktober–November, saat cuaca nyaman untuk antre di luar", en: "April–May and October–November, when the weather is pleasant for queuing outside" },
    months: [4, 5, 10, 11],
    stay: { id: "2–3 hari", en: "2–3 days" },
    food: { id: "Popcorn aneka rasa dan camilan berbentuk karakter", en: "Popcorn in many flavours and character-shaped snacks" },
    cover: img("urayasu-kastil-siang"),
    views: [{ ...img("urayasu-kastil-siang"), time: "siang" }, { ...img("urayasu-kastil-malam"), time: "malam" }],
    gallery: [img("urayasu-disneysea"), img("urayasu-pelabuhan"), img("urayasu-kapal"), img("urayasu-arabian")],
    highlights: [
      { name: "Tokyo Disneyland", text: { id: "Parade, wahana klasik, dan kastil yang jadi titik foto utama.", en: "Parades, classic rides and the castle everyone takes a photo of." }, photo: img("urayasu-kastil-siang") },
      { name: "Tokyo DisneySea", text: { id: "Taman bertema laut dengan gunung berapi dan kota pelabuhan.", en: "A sea-themed park with a volcano and harbour towns." }, photo: img("urayasu-disneysea") },
      { name: { id: "Tepi Teluk Tokyo", en: "Tokyo Bay waterfront" }, text: { id: "Jalur pejalan kaki yang tenang setelah seharian di taman.", en: "A quiet promenade after a full day in the parks." } },
    ],
    video: { id: "ZnBDqE95Egs", title: { id: "Ulasan Tokyo Disneyland, oleh Coaster Studios", en: "Tokyo Disneyland review by Coaster Studios" }, poster: "urayasu-arabian" },
    coords: [35.63, 139.88],
  },
  tokyo: {
    tagline: { id: "Menara, kuil tua, dan distrik yang tak pernah sama", en: "Towers, old temples and districts that are never alike" },
    intro: [
      {
        id: "Tokyo bergerak cepat, tapi sudut tenangnya selalu dekat. Pagi di gerbang Kaminarimon, siang di toko elektronik Akihabara, malam melihat kota dari menara.",
        en: "Tokyo moves fast, but a quiet corner is never far away. Morning at the Kaminarimon gate, afternoon in the electronics shops of Akihabara, night looking over the city from a tower.",
      },
      {
        id: "Tiap distrik punya karakter sendiri. Asakusa menyimpan suasana lama, Akihabara jadi pusat anime dan gim, sementara taman di sekitar Istana Kekaisaran memberi jeda dari keramaian.",
        en: "Every district has a character of its own. Asakusa keeps the old atmosphere, Akihabara is the centre of anime and games, and the gardens around the Imperial Palace offer a break from the crowds.",
      },
    ],
    season: { id: "Akhir Maret–awal April untuk sakura, November untuk daun gugur", en: "Late March to early April for cherry blossom, November for autumn leaves" },
    months: [3, 4, 11],
    stay: { id: "3–4 hari", en: "3–4 days" },
    food: { id: "Sushi, ramen, dan monjayaki", en: "Sushi, ramen and monjayaki" },
    cover: img("tokyo-malam"),
    views: [{ ...img("tokyo-malam"), time: "malam" }, { ...img("tokyo-menara"), time: "siang" }],
    gallery: [img("tokyo-sensoji"), img("tokyo-akihabara"), img("tokyo-menara"), img("tokyo-skytree")],
    highlights: [
      { name: { id: "Kuil Senso-ji", en: "Senso-ji Temple" }, text: { id: "Kuil tertua di Tokyo, dengan jalan jajanan Nakamise di depannya.", en: "Tokyo’s oldest temple, with the snack stalls of Nakamise leading up to it." }, photo: img("tokyo-sensoji") },
      { name: "Tokyo Skytree", text: { id: "Menara setinggi 634 meter dengan dua dek pandang.", en: "A 634-metre tower with two observation decks." }, photo: img("tokyo-skytree") },
      { name: "Akihabara", text: { id: "Toko elektronik, figur, dan gim bertingkat-tingkat.", en: "Floor after floor of electronics, figures and games." }, photo: img("tokyo-akihabara") },
    ],
    video: { id: "pJwjgXcJ4zQ", title: { id: "Jalan kaki di Shinjuku, oleh Growing With Thuong", en: "A walk through Shinjuku by Growing With Thuong" }, poster: "tokyo-sensoji" },
    coords: [35.68, 139.77],
  },
  shibuya: {
    tagline: { id: "Persimpangan tersibuk dan pusat gaya anak muda", en: "The busiest crossing and the heart of youth style" },
    intro: [
      {
        id: "Shibuya adalah distrik di Tokyo yang dikenal lewat persimpangannya. Setiap lampu hijau, ratusan orang menyeberang dari segala arah sekaligus.",
        en: "Shibuya is the Tokyo district known for its crossing. At every green light, hundreds of people cross from all directions at once.",
      },
      {
        id: "Berjalan sedikit ke utara, Anda sampai di Harajuku dengan Takeshita Street yang penuh warna. Di sebelahnya, hutan Kuil Meiji dan Taman Yoyogi terasa seperti kota lain.",
        en: "Walk a little north and you reach Harajuku, with its colourful Takeshita Street. Right next to it, the forest of Meiji Shrine and Yoyogi Park feel like another city.",
      },
    ],
    season: { id: "Sepanjang tahun, paling hidup saat sore sampai malam", en: "All year round, liveliest from late afternoon into the night" },
    months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    stay: { id: "1–2 hari", en: "1–2 days" },
    food: { id: "Crepe Harajuku dan izakaya di gang Nonbei Yokocho", en: "Harajuku crepes and the izakaya of Nonbei Yokocho alley" },
    cover: img("shibuya-crossing"),
    views: [{ ...img("shibuya-crossing"), time: "siang" }, { ...img("shibuya-malam"), time: "malam" }],
    gallery: [img("shibuya-takeshita"), img("shibuya-malam"), img("shibuya-meiji"), img("shibuya-yoyogi")],
    highlights: [
      { name: "Shibuya Crossing", text: { id: "Seberangi sekali, lalu lihat lagi dari lantai atas gedung sekitar.", en: "Cross it once, then watch it again from an upper floor nearby." }, photo: img("shibuya-crossing") },
      { name: "Takeshita Street", text: { id: "Jalan pejalan kaki berisi toko pakaian, aksesori, dan crepe.", en: "A pedestrian street full of clothes, accessories and crepes." }, photo: img("shibuya-takeshita") },
      { name: { id: "Kuil Meiji", en: "Meiji Shrine" }, text: { id: "Kuil Shinto di tengah hutan kota, gratis dan buka sejak pagi.", en: "A Shinto shrine in the middle of a city forest, free and open from early morning." }, photo: img("shibuya-meiji") },
    ],
    video: { id: "VdjN7YVhAns", title: { id: "Berjalan di Shibuya saat salju turun", en: "Walking through Shibuya in the snow" }, poster: "shibuya-yoyogi" },
    coords: [35.66, 139.7],
  },
  kyoto: {
    tagline: { id: "Ribuan gerbang merah dan kuil berlapis emas", en: "Thousands of red gates and a temple covered in gold" },
    intro: [
      {
        id: "Kyoto pernah menjadi ibu kota Jepang selama lebih dari seribu tahun. Jejaknya masih mudah ditemui: Kinkaku-ji yang berlapis emas, lorong gerbang Fushimi Inari, dan jalan batu di Gion.",
        en: "Kyoto was the capital of Japan for more than a thousand years. The traces are still easy to find: gold-covered Kinkaku-ji, the tunnels of gates at Fushimi Inari and the stone streets of Gion.",
      },
      {
        id: "Kota ini juga tempat terbaik untuk mencoba upacara teh dan kaiseki, hidangan berurutan yang mengikuti musim. Datang pagi-pagi supaya kuil masih lengang.",
        en: "It is also the best place to try a tea ceremony and kaiseki, a series of dishes that follows the season. Come early in the morning, while the temples are still quiet.",
      },
    ],
    season: { id: "Awal April untuk sakura, pertengahan–akhir November untuk momiji", en: "Early April for cherry blossom, mid to late November for autumn maples" },
    months: [4, 11],
    stay: { id: "3 hari", en: "3 days" },
    food: { id: "Matcha Uji, yudofu, dan kaiseki", en: "Uji matcha, yudofu and kaiseki" },
    cover: img("kyoto-yasaka"),
    views: [{ ...img("kyoto-yasaka"), time: "senja" }, { ...img("kyoto-fushimi"), time: "siang" }],
    gallery: [img("kyoto-fushimi"), img("kyoto-senja"), img("kyoto-kinkakuji"), img("kyoto-sakura")],
    highlights: [
      { name: "Kinkaku-ji", text: { id: "Paviliun tiga lantai dengan tiga gaya arsitektur berbeda.", en: "A three-storey pavilion in three different architectural styles." }, photo: img("kyoto-kinkakuji") },
      { name: "Fushimi Inari Taisha", text: { id: "Jalur ribuan torii yang mendaki sampai puncak bukit.", en: "A path of thousands of torii that climbs to the top of the hill." }, photo: img("kyoto-fushimi") },
      { name: "Gion", text: { id: "Distrik geisha dengan rumah kayu dan lampion.", en: "The geisha district, with wooden houses and paper lanterns." }, photo: img("kyoto-yasaka") },
    ],
    video: { id: "uo8nx1eDUlc", title: { id: "Kyoto in 2022, oleh Japan Guide", en: "Kyoto in 2022 by Japan Guide" }, poster: "kyoto-sakura" },
    coords: [35.01, 135.77],
  },
  nara: {
    tagline: { id: "Rusa bebas berkeliaran di sekitar Buddha raksasa", en: "Deer roam freely around a giant Buddha" },
    intro: [
      {
        id: "Di Taman Nara, lebih dari seribu rusa hidup bebas. Beli biskuit khusus rusa di taman, dan beberapa di antaranya akan menunduk sebelum meminta.",
        en: "More than a thousand deer live freely in Nara Park. Buy the special deer crackers in the park, and some of them will bow before asking for one.",
      },
      {
        id: "Kuil Todai-ji menyimpan Daibutsu, patung Buddha perunggu setinggi sekitar 15 meter. Setelah itu, telusuri Naramachi, kawasan rumah pedagang lama dengan gang-gang kecil.",
        en: "Todai-ji Temple houses the Daibutsu, a bronze Buddha about 15 metres tall. Afterwards, wander through Naramachi, an old merchant quarter of narrow lanes.",
      },
    ],
    season: { id: "April untuk sakura, November saat daun di taman memerah", en: "April for cherry blossom, November when the park turns red" },
    months: [4, 11],
    stay: { id: "1–2 hari", en: "1–2 days" },
    food: { id: "Kakinoha-zushi dan mochi yomogi", en: "Kakinoha-zushi and yomogi mochi" },
    cover: img("nara-todaiji"),
    views: [{ ...img("nara-kasuga"), time: "siang" }, { ...img("nara-lampion"), time: "malam" }],
    gallery: [img("nara-momiji"), img("nara-patung"), img("nara-kasuga")],
    highlights: [
      { name: { id: "Kuil Todai-ji", en: "Todai-ji Temple" }, text: { id: "Aula kayu raksasa yang menaungi Buddha perunggu.", en: "A giant wooden hall that shelters the bronze Buddha." }, photo: img("nara-todaiji") },
      { name: { id: "Taman Nara", en: "Nara Park" }, text: { id: "Rusa jinak, padang rumput, dan pohon maple.", en: "Tame deer, open lawns and maple trees." }, photo: img("nara-momiji") },
      { name: "Naramachi", text: { id: "Rumah kayu tua yang kini jadi kafe dan toko kerajinan.", en: "Old wooden houses that are now cafés and craft shops." } },
    ],
    video: { id: "7-eVFSns8VM", title: { id: "Panduan wisata Nara, oleh Happy Trip", en: "Nara travel guide by Happy Trip" }, poster: "nara-todaiji" },
    coords: [34.69, 135.8],
  },
  osaka: {
    tagline: { id: "Dapur Jepang yang ramai sampai larut", en: "Japan’s kitchen, busy until late at night" },
    intro: [
      {
        id: "Osaka dijuluki Dapur Jepang, dan warganya serius soal itu. Takoyaki di Dotonbori, okonomiyaki di atas pelat panas, dan makanan laut segar di Pasar Kuromon.",
        en: "Osaka is nicknamed Japan’s Kitchen, and the locals take that seriously. Takoyaki in Dotonbori, okonomiyaki on a hot plate and fresh seafood at Kuromon Market.",
      },
      {
        id: "Di luar urusan makan, ada Kastil Osaka dengan parit dan tembok batunya, lampu Shinsekai di bawah Menara Tsutenkaku, dan Universal Studios Japan.",
        en: "Beyond the food there is Osaka Castle with its moat and stone walls, the lights of Shinsekai below Tsutenkaku Tower, and Universal Studios Japan.",
      },
    ],
    season: { id: "Maret–Mei dan Oktober–November", en: "March–May and October–November" },
    months: [3, 4, 5, 10, 11],
    stay: { id: "2–3 hari", en: "2–3 days" },
    food: { id: "Takoyaki, okonomiyaki, dan kushikatsu", en: "Takoyaki, okonomiyaki and kushikatsu" },
    cover: img("osaka-shinsekai"),
    views: [{ ...img("osaka-dotonbori"), time: "malam" }, { ...img("osaka-shinsekai"), time: "siang" }],
    gallery: [img("osaka-dotonbori"), img("osaka-kastil"), img("osaka-malam"), img("osaka-universal")],
    highlights: [
      { name: "Dotonbori", text: { id: "Kanal, papan neon, dan jajanan di setiap sudut.", en: "A canal, neon signs and street food on every corner." }, photo: img("osaka-dotonbori") },
      { name: { id: "Kastil Osaka", en: "Osaka Castle" }, text: { id: "Kastil dengan taman luas dan museum di dalamnya.", en: "A castle set in a large park, with a museum inside." }, photo: img("osaka-kastil") },
      { name: "Universal Studios Japan", text: { id: "Taman film dengan area Harry Potter dan Minion.", en: "A film theme park with Harry Potter and Minion areas." }, photo: img("osaka-universal") },
    ],
    video: { id: "kG8VECrip1o", title: { id: "Jalan kaki di Osaka, oleh HP Walking Tours", en: "A walk through Osaka by HP Walking Tours" }, poster: "osaka-shinsekai" },
    coords: [34.69, 135.5],
  },
};

const read = (lang: Lang) => cities.map((city): Destination => ({ ...city, ...pick<Omit<Destination, keyof City>>(stories[city.slug], lang) }));

/** Keenam kota beserta ceritanya, per bahasa. Komponen di browser yang hanya butuh nama dan warnanya memakai cities.ts, supaya cerita ini tidak ikut diunduh. */
export const destinations: Record<Lang, Destination[]> = { id: read("id"), en: read("en") };

export const getDestination = (slug: string, lang: Lang) => destinations[lang].find((d) => d.slug === slug);
