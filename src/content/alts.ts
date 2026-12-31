import type { Lang } from "@/i18n/routes";
import type { Pair } from "@/i18n/locale";
import type { PhotoId } from "@/scene/places";

export type Photo<Id extends PhotoId = PhotoId> = { id: Id; alt: string };

/** Keterangan tiap foto untuk pembaca layar. Tertulis juga di bawah foto yang diperbesar di galeri. */
const alts: Record<PhotoId, Pair> = {
  "fuji-chureito": { id: "Pagoda Chureito dan pohon maple dengan Gunung Fuji di belakang", en: "Chureito Pagoda and maple trees with Mount Fuji behind" },
  "fuji-danau": { id: "Kereta cepat putih melintas di atas Danau Kawaguchi saat fajar, dengan Gunung Fuji di belakangnya", en: "A white bullet train crossing Lake Kawaguchi at dawn, with Mount Fuji behind it" },
  kereta: { id: "Penumpang duduk di gerbong kereta Jepang yang terang", en: "Passengers seated in a bright Japanese train carriage" },
  "kereta-danau": { id: "Kereta cepat putih melintas di atas Danau Kawaguchi, dengan Gunung Fuji di belakangnya", en: "A white bullet train crossing Lake Kawaguchi, with Mount Fuji behind it" },
  "kyoto-fushimi": { id: "Lorong gerbang torii merah di Fushimi Inari", en: "A tunnel of red torii gates at Fushimi Inari" },
  "kyoto-kinkakuji": { id: "Paviliun emas Kinkaku-ji memantul di kolam", en: "The golden pavilion of Kinkaku-ji reflected in its pond" },
  "kyoto-sakura": { id: "Perahu melintas di kanal Kyoto di bawah pohon sakura yang mekar", en: "A boat gliding along a Kyoto canal under cherry trees in bloom" },
  "kyoto-senja": { id: "Atap rumah Kyoto dan Pagoda Yasaka saat senja", en: "Kyoto rooftops and Yasaka Pagoda at dusk" },
  "kyoto-yasaka": { id: "Dua orang berkimono berjalan menuju Pagoda Yasaka saat senja", en: "Two people in kimono walking towards Yasaka Pagoda at dusk" },
  "nara-kasuga": { id: "Pengunjung berjalan melewati gerbang kuil di Nara", en: "Visitors walking through a shrine gate in Nara" },
  "nara-lampion": { id: "Ratusan lentera menyala di ruang gelap Kasuga Taisha", en: "Hundreds of lanterns glowing in a dark hall at Kasuga Taisha" },
  "nara-momiji": { id: "Pohon maple merah di Taman Nara", en: "Red maple trees in Nara Park" },
  "nara-patung": { id: "Patung berlapis emas di dalam Todai-ji", en: "A gilded statue inside Todai-ji" },
  "nara-todaiji": { id: "Aula utama Todai-ji dilihat dari seberang kolam", en: "The main hall of Todai-ji seen from across the pond" },
  "osaka-dotonbori": { id: "Kanal Dotonbori dikelilingi papan neon di malam hari", en: "The Dotonbori canal lined with neon signs at night" },
  "osaka-kastil": { id: "Kastil Osaka di balik tembok batu", en: "Osaka Castle behind its stone walls" },
  "osaka-malam": { id: "Restoran berlampu di Shinsekai saat malam", en: "Restaurants lit up in Shinsekai at night" },
  "osaka-shinsekai": { id: "Jalan Shinsekai dengan Menara Tsutenkaku", en: "A Shinsekai street leading to Tsutenkaku Tower" },
  "osaka-universal": { id: "Gerbang Universal Studios Japan", en: "The entrance gate of Universal Studios Japan" },
  "shibuya-crossing": { id: "Penyeberangan Shibuya dilihat dari atas", en: "Shibuya Crossing seen from above" },
  "shibuya-malam": { id: "Papan iklan Shibuya menyala di malam hari", en: "Shibuya’s billboards lit up at night" },
  "shibuya-meiji": { id: "Halaman dalam Kuil Meiji", en: "The inner courtyard of Meiji Shrine" },
  "shibuya-takeshita": { id: "Kerumunan di gerbang Takeshita Street, Harajuku", en: "Crowds at the gate of Takeshita Street, Harajuku" },
  "shibuya-yoyogi": { id: "Pohon sakura di Taman Yoyogi", en: "Cherry trees in Yoyogi Park" },
  "tokyo-akihabara": { id: "Papan neon di jalan Akihabara", en: "Neon signs along a street in Akihabara" },
  "tokyo-malam": { id: "Tokyo Tower menyala di antara gedung saat senja", en: "Tokyo Tower glowing between buildings at dusk" },
  "tokyo-menara": { id: "Sakura mekar di tepi air dengan Tokyo Tower di belakang", en: "Cherry blossom by the water with Tokyo Tower behind" },
  "tokyo-sensoji": { id: "Gerbang merah Kaminarimon di kuil Senso-ji", en: "The red Kaminarimon gate at Senso-ji Temple" },
  "tokyo-skytree": { id: "Lorong kaca melingkar di Tokyo Skytree", en: "A curved glass walkway in Tokyo Skytree" },
  "urayasu-arabian": { id: "Kubah biru bermotif emas di area Arabian Coast", en: "Blue domes with gold patterns at Arabian Coast" },
  "urayasu-disneysea": { id: "Gunung Prometheus dan benteng di Tokyo DisneySea", en: "Mount Prometheus and the fortress at Tokyo DisneySea" },
  "urayasu-kapal": { id: "Kapal uap putih melintas di sungai taman", en: "A white steamboat on the park’s river" },
  "urayasu-kastil-malam": { id: "Kastil Cinderella menyala ungu dan biru di malam hari", en: "Cinderella Castle lit purple and blue at night" },
  "urayasu-kastil-siang": { id: "Kastil Cinderella di bawah langit biru, dilihat dari seberang taman", en: "Cinderella Castle under a blue sky, seen from across the park" },
  "urayasu-pelabuhan": { id: "Perairan di tengah taman dengan deretan bangunan bergaya Mediterania", en: "The harbour in the middle of the park, lined with Mediterranean-style buildings" },
};

/** Foto beserta keterangannya dalam dua bahasa, untuk menyusun isi. */
export const img = <Id extends PhotoId>(id: Id) => ({ id, alt: alts[id] });
/** Foto beserta keterangannya dalam satu bahasa, untuk langsung ditampilkan. */
export const photoIn = <Id extends PhotoId>(id: Id, lang: Lang): Photo<Id> => ({ id, alt: alts[id][lang] });
