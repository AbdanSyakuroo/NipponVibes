type Credit = { title: string; author: string; url: string; license?: { name: string; url: string }; note?: string };

const by2 = { name: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0/" };

/** Foto dan data yang lisensinya meminta nama pembuatnya disebut. Tampil di kaki setiap halaman. */
export const credits: Credit[] = [
  { title: "Tokyo Disneyland Cinderella Castle (siang)", author: "Dick Thomas Johnson", url: "https://commons.wikimedia.org/w/index.php?curid=143712527", license: by2, note: "Dipotong dan disesuaikan" },
  { title: "Tokyo Disneyland Cinderella Castle (malam)", author: "Dick Thomas Johnson", url: "https://commons.wikimedia.org/w/index.php?curid=143712010", license: by2, note: "Dipotong dan disesuaikan" },
  { title: "Kasuga Taisha lanterns room 3", author: "Immanuelle", url: "https://commons.wikimedia.org/w/index.php?curid=150920498", license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }, note: "Dipotong dan disesuaikan" },
  { title: "Chureito pagoda and Mount Fuji", author: "Dang Son", url: "https://commons.wikimedia.org/wiki/File:12-Chureito-pagoda-and-Mount-Fuji-Japan_(29677439878).jpg", license: { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" } },
  { title: "Fuji Kawaguchi", author: "Marion & Christoph Aistleitner", url: "https://commons.wikimedia.org/wiki/File:Fuji_Kawaguchi_457.JPG", license: { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" }, note: "Dipotong dan disesuaikan" },
  { title: "Peta relief dari Terrain Tiles", author: "Mapzen", url: "https://registry.opendata.aws/terrain-tiles/", note: "Data GMTED2010 dan SRTM dari U.S. Geological Survey, ETOPO1 dari U.S. National Oceanic and Atmospheric Administration" },
];
