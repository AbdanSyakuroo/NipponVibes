// Membuat gambar pratinjau yang muncul saat link web ini dibagikan (WhatsApp, LinkedIn, X, dan lainnya).
// Tiap gambar adalah pembuka halamannya sendiri, difoto pada 1200 x 630 tanpa menu dan tombol, satu untuk tiap bahasa.
// Jalankan servernya dulu (npm run build, lalu npm start), kemudian: node scripts/build-share.mjs [alamat]
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000";
const out = fileURLToPath(new URL("../public", import.meta.url));
await mkdir(`${out}/bagikan/en`, { recursive: true });

// Tiap halaman di peta situs, beserta alamat Indonesianya. Alamat itu yang dipakai untuk memilih tampilannya di bawah.
const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const pathIn = (text, pattern) => new URL(pattern.exec(text)[1]).pathname;
const pages = sitemap.split("<url>").slice(1).map((url) => ({ path: pathIn(url, /<loc>([^<]+)</), id: pathIn(url, /hreflang="id" href="([^"]+)"/) }));

// Yang tersisa di gambar hanya fotonya, nama webnya, dan judul halamannya. Hurufnya besar, karena pratinjau di HP hanya selebar beberapa sentimeter.
const common = `
  .site-header .wrap > :not(:first-child), .site-header .wrap > :first-child > :not(:last-child), .site-header > a, .tab-bar, .pause, .btn, .route-progress { display: none !important; }
  .site-header { background: none !important; box-shadow: none !important; }
  .site-header .wrap > :first-child { zoom: 1.35; }
`;
const cover = "main .scene { height: 100vh !important; max-height: none !important; } main .scene ~ *, main .wrap.page-sheet { display: none !important; }";
const looks = [
  { path: /^\/$/, css: ".film-ask { display: none !important; } .open-plate { background: none !important; box-shadow: none !important; padding: 0 !important; color: white !important; } .open-plate :not(h1, h1 *, :has(h1)) { display: none !important; } .open-plate h1 { font-size: 2.5rem; text-shadow: 0 0 1.2rem rgb(11 22 38 / 0.85), 0 0 0.4rem rgb(11 22 38 / 0.5); }" },
  { path: /^\/destinasi$/, width: 1440, css: ".months-panel, .line-city .text-sm { display: none !important; } h1 { font-size: 5.5rem !important; }" },
  { path: /^\/destinasi\//, css: ".switch, .hero-kanji, .city-hero h1 ~ p:not(.font-display) { display: none !important; } .city-hero p.font-display { font-size: 2.5rem; }" },
  { path: /^\/paket$/, css: `${cover} main .scene h1 { font-size: 6rem; } main .scene h1 ~ p { max-width: 44rem; font-size: 1.75rem; }` },
  { path: /^\/paket\//, css: `${cover} main .scene .wrap > div { max-width: none; } main .scene h1 { font-size: 5.25rem; } main .scene h1 ~ p { font-size: 1.75rem; } main .scene h1 ~ p.font-bold { width: fit-content; margin-top: 1.25rem; padding: 0.4rem 1.1rem 0.5rem; border-radius: 0.7rem; background: #04070c; color: #ffc978; font-size: 1.5rem; }` },
  { path: /^\/kontak$/, css: ".sign { display: none !important; }" },
  { path: /^\/rencana$/, width: 1440 },
];

const browser = await chromium.launch({ channel: "chrome" });
const shoot = async ({ path, id }) => {
  const { width = 1200, css = "" } = looks.find((l) => l.path.test(id)) ?? {};
  const page = await browser.newPage({ viewport: { width, height: Math.round(width * 0.525) }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: common + css });
  await page.waitForTimeout(800);
  // Nama berkasnya sudah tertulis di halamannya, lihat pageMeta di src/lib/seo.tsx.
  const file = await page.$eval('meta[property="og:image"]', (meta) => new URL(meta.content).pathname);
  const { size } = await sharp(await page.screenshot()).resize(1200, 630).jpeg({ quality: 82, mozjpeg: true }).toFile(out + file);
  console.log(file, `${Math.round(size / 1024)} KB`);
  await page.close();
};
// Delapan halaman sekaligus, supaya komputernya tidak kewalahan.
await Promise.all(Array.from({ length: 8 }, async () => { for (let page; (page = pages.shift()); ) await shoot(page); }));
await browser.close();
