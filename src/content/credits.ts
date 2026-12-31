import type { Pair } from "@/i18n/locale";

type Credit = { title: string | Pair; author: string; url: string; license?: { name: string; url: string }; note?: Pair };

const cc0 = { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };
const by2 = { name: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0/" };
const cropped = { id: "Dipotong dan disesuaikan", en: "Cropped and adjusted" };

/** Foto dan data yang lisensinya meminta nama pembuatnya disebut. Tampil di kaki setiap halaman. */
export const credits: Credit[] = [
  { title: { id: "Tokyo Disneyland Cinderella Castle (siang)", en: "Tokyo Disneyland Cinderella Castle (day)" }, author: "Dick Thomas Johnson", url: "https://commons.wikimedia.org/w/index.php?curid=143712527", license: by2, note: cropped },
  { title: { id: "Tokyo Disneyland Cinderella Castle (malam)", en: "Tokyo Disneyland Cinderella Castle (night)" }, author: "Dick Thomas Johnson", url: "https://commons.wikimedia.org/w/index.php?curid=143712010", license: by2, note: cropped },
  { title: "Kasuga Taisha lanterns room 3", author: "Immanuelle", url: "https://commons.wikimedia.org/w/index.php?curid=150920498", license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }, note: cropped },
  { title: "Chureito pagoda and Mount Fuji", author: "Dang Son", url: "https://commons.wikimedia.org/wiki/File:12-Chureito-pagoda-and-Mount-Fuji-Japan_(29677439878).jpg", license: cc0 },
  { title: "Fuji Kawaguchi", author: "Marion & Christoph Aistleitner", url: "https://commons.wikimedia.org/wiki/File:Fuji_Kawaguchi_457.JPG", license: cc0, note: { id: "Dipotong dan disesuaikan, juga diolah menjadi suasana malam", en: "Cropped and adjusted, also reworked into a night scene" } },
  {
    title: { id: "Peta relief dari Terrain Tiles", en: "Relief map from Terrain Tiles" }, author: "Mapzen", url: "https://registry.opendata.aws/terrain-tiles/",
    note: {
      id: "Data GMTED2010 dan SRTM dari U.S. Geological Survey, ETOPO1 dari U.S. National Oceanic and Atmospheric Administration",
      en: "GMTED2010 and SRTM data from the U.S. Geological Survey, ETOPO1 from the U.S. National Oceanic and Atmospheric Administration",
    },
  },
];

/** Rekaman di balik suara situs, semuanya CC0 dari Freesound. Nama pembuatnya tidak wajib disebut, tetapi pantas. Dipakai oleh scripts/build-sound.py. */
const recordings: Record<string, [id: string, en: string, sound: number][]> = {
  "Heigh-hoo": [
    ["Shinkansen berhenti", "Shinkansen pulling in", 17209], ["pantai musim panas", "summer beach", 39052], ["Ginza", "Ginza", 18443], ["persimpangan Shibuya", "Shibuya crossing", 31791],
    ["Kiyomizu-dera", "Kiyomizu-dera", 13650], ["lantai kuil Tojiin", "temple floor at Tojiin", 46193], ["aliran air Kenroku-en", "stream in Kenroku-en", 67114],
  ],
  pflanigan: [["tepi Danau Biwa", "shore of Lake Biwa", 390287]],
  warukunai: [["burung uguisu", "uguisu bird", 524526]],
  KoimeMatsuchiya: [["kabin Shinkansen", "Shinkansen cabin", 872228]],
  artsnbytes: [["jalan di Osaka", "street in Osaka", 785169]],
  Vurca: [["lonceng kuil", "temple bell", 397352]],
  jonopodmore: [["mokugyo dari Koyasan", "mokugyo from Koyasan", 607215]],
  RutgerMuller: [["serangga malam di Kashiwa", "night insects in Kashiwa", 365257]],
  markystar: [["hujan di Shin-Nakano", "rain in Shin-Nakano", 75069]],
  "I.fekry": [["stempel", "rubber stamp", 470710]],
  msx2plus: [["petikan taishogoto", "plucked taishogoto", 678381]],
};

export const sounds = {
  license: cc0,
  from: Object.entries(recordings).map(([author, list]) => ({ author, list: list.map(([id, en, sound]) => ({ what: { id, en }, url: `https://freesound.org/people/${author}/sounds/${sound}/` })) })),
};
