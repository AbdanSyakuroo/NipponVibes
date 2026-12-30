// Mengompres foto asli dari legacy/asset ke public/images (WebP, sisi terpanjang maks. 2560px),
// lalu mencatat ukuran dan versi buram tiap foto di src/content/photos.json.
// Foto dari Wikimedia Commons (lihat src/content/credits.ts) dan kereta-danau.webp (hasil render keretanya) sudah jadi,
// jadi tidak ada di daftar ini.
import { readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const map = {
  "tokyo-malam": "louie-martinez-IocJwyqRv3M-unsplash.jpg",
  "tokyo-sensoji": "zensoji.jpg",
  "tokyo-akihabara": "Akihabara-pusat-Elektronik-dan-Anime.png",
  "tokyo-menara": "tokyotower.jpg",
  "tokyo-skytree": "tokyoskytree.JPG",
  "shibuya-crossing": "shibuya.jpg",
  "shibuya-takeshita": "licensed-image.jpg",
  "shibuya-meiji": "IMG_7733-1.jpg",
  "shibuya-yoyogi": "2023-06-18.jpg",
  "shibuya-malam": "jezael-melgoza-alY6_OpdwRQ-unsplash.jpg",
  "urayasu-disneysea": "sarah-castaneda-RNcg-F4AHGI-unsplash.jpg",
  "urayasu-pelabuhan": "matthew-buchanan-m5Oz3Wmuppc-unsplash.jpg",
  "urayasu-kapal": "silversea-DzSEcXm3VpE-unsplash.jpg",
  "urayasu-arabian": "zeke-tucker-MQPBhEZYC4g-unsplash.jpg",
  "kyoto-yasaka": "sorasak-_UIN-pFfJ7c-unsplash.jpg",
  "kyoto-senja": "daisy-chen-J4H50uMTw3M-unsplash.jpg",
  "kyoto-fushimi": "david-emrich-EJvGBYjrwEA-unsplash.jpg",
  "kyoto-kinkakuji": "kinkaku.jpg",
  "kyoto-sakura": "kristin-wilson-wJvUBkLU0pA-unsplash.jpg",
  "nara-todaiji": "nara.jpg",
  "nara-patung": "jean-vella-XYMWqUbS-Lg-unsplash.jpg",
  "nara-momiji": "caleb-jack-ysvSWJfGAxo-unsplash.jpg",
  "nara-kasuga": "diana-lisunova-6mSmB0_dHJ4-unsplash.jpg",
  "osaka-shinsekai": "Osaka.jpg",
  "osaka-dotonbori": "juliana-barquero-WaHPhFveWLk-unsplash.jpg",
  "osaka-kastil": "jeremy-santana-7_puF4jioPo-unsplash.jpg",
  "osaka-malam": "robby-mccullough-pJZLsnh_9Mg-unsplash.jpg",
  "osaka-universal": "osakawisata.jpg",
  "kereta": "victoriano-izquierdo-vkKzl4KsKv8-unsplash.jpg",
};

// Foto yang aslinya terlalu gelap: bayangannya diangkat. Setelah mengubahnya, jalankan juga build-scenes.py untuk foto itu.
const lift = { "nara-kasuga": 1.42, "shibuya-malam": 1.3 };

await Promise.all(
  Object.entries(map).map(([name, file]) => {
    const image = sharp(`legacy/asset/${file}`).rotate().resize(2560, 2560, { fit: "inside", withoutEnlargement: true });
    if (lift[name]) image.gamma(1, lift[name]).modulate({ saturation: 1.12 });
    return image.webp({ quality: name === "nara-momiji" ? 62 : 78 }).toFile(`public/images/${name}.webp`);
  }),
);

const photos = {};
for (const file of (await readdir("public/images")).filter((f) => f.endsWith(".webp")).sort()) {
  const image = sharp(`public/images/${file}`);
  const { width, height } = await image.metadata();
  const tiny = await image.resize(20, 14, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
  photos[file.replace(".webp", "")] = { width, height, blur: `data:image/webp;base64,${tiny.toString("base64")}` };
}
await writeFile("src/content/photos.json", `${JSON.stringify(photos, null, 2)}\n`);
console.log(`${Object.keys(map).length} foto dikompres, ${Object.keys(photos).length} dicatat`);
