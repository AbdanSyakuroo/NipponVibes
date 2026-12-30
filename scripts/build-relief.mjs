// Membuat peta relief Jepang tengah dari data ketinggian dan kedalaman laut publik (AWS Terrain Tiles).
// Cahaya dan bayangan dihitung di sini sekali, supaya browser tinggal menampilkan gambar.
// Pakai: node scripts/build-relief.mjs jalur|jepang [folder-cache]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

// Dua gambar: "jepang" untuk melihat seluruh rute, "jalur" untuk melihat dari dekat. Batasnya harus sama dengan src/content/geo.ts.
const views = {
  jalur: { west: 134.4, east: 141.2, south: 33.7, north: 36.7, zoom: 10, width: 4096 },
  jepang: { west: 128.6, east: 143.6, south: 32.2, north: 38, zoom: 9, width: 3840 },
};
const name = process.argv[2] === "jepang" ? "jepang" : "jalur";
const bounds = views[name];
const Z = bounds.zoom, WIDTH = bounds.width;
const cache = process.argv[3] ?? "data/tiles";
mkdirSync(cache, { recursive: true });

const n = 2 ** Z * 256;
const px = (lon) => ((lon + 180) / 360) * n;
const py = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n;
const [x0, x1, y0, y1] = [px(bounds.west), px(bounds.east), py(bounds.north), py(bounds.south)];

// 1. Unduh petak dan susun menjadi satu bidang ketinggian (meter).
const tiles = [];
for (let y = Math.floor(y0 / 256); y <= Math.floor(y1 / 256); y++)
  for (let x = Math.floor(x0 / 256); x <= Math.floor(x1 / 256); x++) tiles.push([x, y]);

const rawW = Math.ceil(x1) - Math.floor(x0);
const rawH = Math.ceil(y1) - Math.floor(y0);
const raw = new Float32Array(rawW * rawH);

async function load([x, y]) {
  const file = join(cache, `${Z}-${x}-${y}.png`);
  if (!existsSync(file)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);
    if (!res.ok) throw new Error(`Petak ${x}/${y}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const { data, info } = await sharp(readFileSync(file)).raw().toBuffer({ resolveWithObject: true });
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const gx = x * 256 + i - Math.floor(x0);
      const gy = y * 256 + j - Math.floor(y0);
      if (gx < 0 || gy < 0 || gx >= rawW || gy >= rawH) continue;
      const k = (j * 256 + i) * info.channels;
      raw[gy * rawW + gx] = data[k] * 256 + data[k + 1] + data[k + 2] / 256 - 32768;
    }
}
const queue = [...tiles];
await Promise.all(Array.from({ length: 16 }, async () => { while (queue.length) await load(queue.pop()); }));

// 2. Ubah ukuran secara bilinear.
function resize(src, w, h, W, H) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1.001, (y + 0.5) * (h / H) - 0.5 < 0 ? 0 : (y + 0.5) * (h / H) - 0.5);
    const iy = Math.floor(fy), ty = fy - iy;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) * (w / W) - 0.5));
      const ix = Math.floor(fx), tx = fx - ix, k = iy * w + ix;
      out[y * W + x] = (src[k] * (1 - tx) + src[k + 1] * tx) * (1 - ty) + (src[k + w] * (1 - tx) + src[k + w + 1] * tx) * ty;
    }
  }
  return out;
}

/** Blur kotak dua kali, cukup dekat dengan Gauss. */
function blur(src, w, h, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(w * h), c = new Float32Array(w * h), size = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[y * w + Math.min(w - 1, Math.max(0, i))];
      for (let x = 0; x < w; x++) {
        b[y * w + x] = sum / size;
        sum += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += b[Math.min(h - 1, Math.max(0, i)) * w + x];
      for (let y = 0; y < h; y++) {
        c[y * w + x] = sum / size;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
    a = c;
  }
  return a;
}

const W = WIDTH, H = Math.round((W * (y1 - y0)) / (x1 - x0));
const metres = resize(raw, rawW, rawH, W, H);
const sea = Uint8Array.from(metres, (m) => (m <= 0 ? 1 : 0));

/** Mengisi wilayah yang tersambung, mulai dari satu titik. Mengembalikan daftar indeksnya. */
function flood(start, inside, seen) {
  const found = [start];
  seen[start] = 1;
  for (let i = 0; i < found.length; i++) {
    const k = found[i], x = k % W;
    for (const j of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W])
      if (j >= 0 && j < W * H && !seen[j] && inside(j)) { seen[j] = 1; found.push(j); }
  }
  return found;
}

// Buang bintik "laut" kecil di dataran rendah, lalu tambahkan Danau Biwa (permukaannya rata di sekitar 85 m).
{
  const seen = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) {
    if (!sea[k] || seen[k]) continue;
    const area = flood(k, (j) => sea[j] === 1, seen);
    if (area.length < 4000 * (WIDTH / 4096) ** 2) for (const j of area) sea[j] = 0;
  }
  const col = Math.round(((px(136.1) - x0) / (x1 - x0)) * W), row = Math.round(((py(35.27) - y0) / (y1 - y0)) * H);
  const level = metres[row * W + col];
  const lake = flood(row * W + col, (j) => Math.abs(metres[j] - level) < 0.8, new Uint8Array(W * H));
  console.log(`Danau Biwa: ${level.toFixed(1)} m, ${lake.length} piksel`);
  for (const j of lake) sea[j] = 1;
}
// Garis pantai dihaluskan supaya tidak bergerigi saat diperbesar.
const coast = blur(Float32Array.from(sea), W, H, 2);
const land = blur(Float32Array.from(metres, (m) => Math.max(0, m)), W, H, 1);

// 3. Cahaya. Tinggi dibesar-besarkan supaya bentuk gunung terbaca.
const metresPerPixel = (40075016 * Math.cos((35.2 * Math.PI) / 180) * (bounds.east - bounds.west)) / 360 / W;
const EX = 3.2;
const h = Float32Array.from(land, (m) => (m * EX) / metresPerPixel);
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const key = norm([-0.62, -0.62, 0.78]);
const fill = norm([0.7, -0.1, 0.9]);

const shadow = new Float32Array(W * H).fill(1);
{
  const slope = key[2] / Math.hypot(key[0], key[1]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const here = h[y * W + x];
      let block = 0;
      for (let s = 2; s < 90; s = s * 1.18 + 0.4) {
        const sx = Math.round(x + key[0] * s * 1.14), sy = Math.round(y + key[1] * s * 1.14);
        if (sx < 0 || sy < 0) break;
        const over = h[sy * W + sx] - here - s * slope;
        if (over > block) block = over;
      }
      shadow[y * W + x] = 1 - Math.min(1, block / 5) * 0.8;
    }
}
const softShadow = blur(shadow, W, H, 2);
const wide = [6, 24, 70].map((r) => blur(h, W, H, r));
const shore = blur(Float32Array.from(sea, (s) => 1 - s), W, H, 7);

// Warna atlas yang lembut: laut menurut kedalamannya, darat menurut ketinggiannya, puncak tertinggi bersalju.
const seaRamp = [[-6000, 96, 137, 165], [-3500, 108, 149, 175], [-1500, 126, 164, 187], [-400, 149, 184, 201], [-80, 170, 201, 211], [0, 186, 213, 219]];
const landRamp = [[0, 193, 206, 168], [60, 197, 208, 170], [250, 182, 195, 155], [700, 175, 182, 148], [1300, 187, 176, 147], [2000, 198, 184, 163], [2550, 212, 204, 195], [2900, 245, 247, 250], [4000, 255, 255, 255]];
const ramp = (table, v) => {
  let i = 1;
  while (i < table.length - 1 && table[i][0] < v) i++;
  const [a, b] = [table[i - 1], table[i]], t = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
  return [1, 2, 3].map((c) => a[c] + (b[c] - a[c]) * t);
};
const depth = blur(Float32Array.from(metres, (m) => Math.min(0, m)), W, H, 6);
const bed = Float32Array.from(depth, (m) => (m * 1.1) / metresPerPixel);

const out = Buffer.alloc(W * H * 3);
const slopeOf = (map, k, x, y) => {
  const dx = (map[k + (x < W - 1 ? 1 : 0)] - map[k - (x ? 1 : 0)]) / 2, dy = (map[k + (y < H - 1 ? W : 0)] - map[k - (y ? W : 0)]) / 2;
  const l = 1 / Math.hypot(dx, dy, 1);
  return [-dx * l, -dy * l, l];
};
const facing = (n, light) => Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const k = y * W + x;
    const wet = Math.min(1, Math.max(0, (coast[k] - 0.35) / 0.3));
    let c = [0, 0, 0];
    if (wet > 0) {
      // Dasar laut ikut diterangi, dan air di tepi pantai lebih terang.
      const light = 0.72 + 0.34 * (facing(slopeOf(bed, k, x, y), key) / key[2]);
      const near = Math.min(1, shore[k] * 1.7) * 0.4;
      c = ramp(seaRamp, depth[k]).map((v, i) => (v + ([200, 222, 224][i] - v) * near) * Math.min(1.25, light) * (0.86 + 0.14 * softShadow[k]) * wet);
    }
    if (wet < 1) {
      const n = slopeOf(h, k, x, y);
      const ao = 1 - Math.min(0.5, Math.max(0, (wide[0][k] - h[k]) * 0.05 + (wide[1][k] - h[k]) * 0.018 + (wide[2][k] - h[k]) * 0.006));
      const sun = (facing(n, key) / key[2]) * softShadow[k], sky = facing(n, fill);
      // Sinar matahari hangat, bayangan kebiruan, keduanya setengah kuat supaya nama kota dan rel tetap yang paling terbaca.
      const light = [sun * 0.8 + sky * 0.2, sun * 0.76 + sky * 0.25, sun * 0.66 + sky * 0.38].map((v) => Math.min(1.18, 1 + (v * ao - 0.97) * 0.5));
      c = ramp(landRamp, land[k]).map((v, i) => c[i] + v * light[i] * (1 - wet));
    }
    for (let i = 0; i < 3; i++) out[k * 3 + i] = Math.min(255, Math.max(0, Math.round(c[i])));
  }

const image = sharp(out, { raw: { width: W, height: H, channels: 3 } });
await image.webp({ quality: 82 }).toFile(`public/relief/peta-${name}.webp`);
console.log(`Peta ${W}x${H}`);
