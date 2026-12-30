import photos from "@/content/photos.json";

export type PhotoId = keyof typeof photos;

/** Yang melayang di dalam foto. Urutannya dipakai shader. Hujan dan salju mengikuti cuaca kotanya saat ini. */
export const falls = ["daun", "sakura", "cahaya", "hujan", "salju"] as const;
export type Fall = (typeof falls)[number];

type Point = readonly [x: number, y: number];

/** Letak nama: x tepi kiri huruf (0–1 lebar layar), y garis dasar huruf (0–1 tinggi foto), size tinggi huruf (0–1 lebar layar). */
export type Spot = readonly [x: number, y: number, size: number];

export type Place = {
  /** Bagian foto yang dijaga tetap terlihat: di layar lebar, di layar tegak, dan di layar pendek yang lebar. */
  focus: Point;
  tall: Point;
  slit?: Point;
  zoom?: number;
  /** Pembesaran khusus di layar tegak. */
  tallZoom?: number;
  /** Titik yang dituju kamera saat maju. */
  vanish: Point;
  /** Seberapa redup langit di belakang nama, supaya huruf putih terbaca. */
  shade?: number;
  fall?: Fall;
  /** Nama yang berdiri di dalam foto, untuk ketiga bentuk itu. depth: 0 di langit, 1 paling dekat. */
  name?: { depth: number; wide: Spot; tall: Spot; slit?: Spot };
  /** Layar ultra-lebar (21:9), kalau di sana fotonya perlu lebih banyak langit untuk namanya. */
  band?: { focus: Point; name: Spot };
  /** Bidang air yang beriak: atas, bawah, kiri dan kanan di atas, kiri dan kanan di bawah. */
  water?: readonly [top: number, bottom: number, left: number, right: number, left2: number, right2: number];
};

/** Pengaturan tiap foto yang bisa dimasuki. Titik memakai koordinat foto, 0–1 dari kiri atas. */
export const places = {
  "fuji-chureito": {
    focus: [0, 0.42], tall: [0.55, 0.4], zoom: 1.18, vanish: [0.37, 0.42], shade: 0.2, fall: "daun",
    name: { depth: 0.02, wide: [0.055, 0.4, 0.203], tall: [0.05, 0.33, 0.245] },
  },
  // Kereta di beranda berjalan di atas danau ini.
  "fuji-danau": {
    focus: [0.5, 0.62], tall: [0.56, 0.86], zoom: 1.04, tallZoom: 1.16, vanish: [0.5, 0.635], water: [0.64, 1, 0, 1, 0, 1], shade: 0.1,
    // Puncaknya menyelip di antara "p" dan "a". Lebih ke kanan sedikit saja, "Jepang" terbaca "Jenang".
    name: { depth: 0.02, wide: [0.192, 0.4, 0.175], tall: [0.055, 0.36, 0.27], slit: [0.215, 0.4, 0.155] },
    band: { focus: [0.5, 0.45], name: [0.235, 0.4, 0.143] },
  },
  "urayasu-kastil-siang": {
    focus: [0.5, 0.4], tall: [0.56, 0.4], vanish: [0.46, 0.62], water: [0.86, 0.97, 0.2, 0.45, 0.12, 0.5], shade: 0.12,
    // Di langit sebelah kanan kastil: menaranya terlalu lebar untuk ditaruh di tengah nama.
    name: { depth: 0.05, wide: [0.535, 0.39, 0.107], tall: [0.385, 0.25, 0.145], slit: [0.535, 0.39, 0.107] },
  },
  "urayasu-kastil-malam": {
    focus: [0.5, 0.5], tall: [0.62, 0.5], vanish: [0.49, 0.62], fall: "cahaya",
    name: { depth: 0.05, wide: [0.565, 0.42, 0.1], tall: [0.36, 0.3, 0.152], slit: [0.565, 0.42, 0.1] },
  },
  "tokyo-malam": {
    focus: [0.5, 0.28], tall: [0.24, 0.4], vanish: [0.5, 0.44], shade: 0.1, fall: "cahaya",
    name: { depth: 0.05, wide: [0.1, 0.355, 0.22], tall: [0.065, 0.38, 0.29], slit: [0.1, 0.385, 0.195] },
  },
  "tokyo-menara": {
    focus: [0.5, 0.1], tall: [0.5, 0.3], vanish: [0.5, 0.4], water: [0.75, 1, 0.1, 0.48, 0, 0.62], shade: 0.25, fall: "sakura",
    name: { depth: 0.05, wide: [0.12, 0.34, 0.225], tall: [0.065, 0.28, 0.29], slit: [0.12, 0.34, 0.215] },
  },
  "shibuya-crossing": {
    focus: [0.5, 0.5], tall: [0.36, 0.5], vanish: [0.42, 0.5],
    name: { depth: 0.94, wide: [0.06, 0.55, 0.165], tall: [0.065, 0.5, 0.225] },
  },
  "shibuya-malam": {
    focus: [0.5, 0.45], tall: [0.47, 0.5], vanish: [0.49, 0.56], fall: "cahaya",
    name: { depth: 0.05, wide: [0.06, 0.43, 0.2], tall: [0.065, 0.35, 0.225], slit: [0.06, 0.44, 0.19] },
  },
  "kyoto-yasaka": {
    focus: [0.5, 0.24], tall: [0.6, 0.4], slit: [0.5, 0.18], vanish: [0.54, 0.56], shade: 0.34, fall: "sakura",
    // Puncak pagodanya menembus lubang huruf "o" yang pertama.
    name: { depth: 0.05, wide: [0.285, 0.28, 0.16], tall: [0.065, 0.28, 0.29], slit: [0.309, 0.28, 0.145] },
    band: { focus: [0.5, 0.2], name: [0.33, 0.28, 0.13] },
  },
  "kyoto-fushimi": {
    focus: [0.5, 0.5], tall: [0.5, 0.5], vanish: [0.51, 0.46],
    name: { depth: 0.3, wide: [0.2, 0.57, 0.21], tall: [0.065, 0.5, 0.29], slit: [0.2, 0.55, 0.2] },
  },
  "kyoto-sakura": {
    focus: [0.5, 0.5], tall: [0.62, 0.5], vanish: [0.55, 0.42], water: [0.6, 1, 0.25, 0.8, 0, 1], fall: "sakura",
  },
  "nara-kasuga": {
    focus: [0.5, 0.42], tall: [0.5, 0.42], vanish: [0.5, 0.55], fall: "daun",
    name: { depth: 0.15, wide: [0.22, 0.5, 0.245], tall: [0.05, 0.5, 0.39], slit: [0.22, 0.49, 0.23] },
  },
  "nara-momiji": {
    focus: [0.5, 0.45], tall: [0.52, 0.45], vanish: [0.5, 0.55], fall: "daun",
    name: { depth: 0.2, wide: [0.18, 0.62, 0.28], tall: [0.05, 0.5, 0.4] },
  },
  "nara-lampion": {
    focus: [0.5, 0.45], tall: [0.45, 0.45], vanish: [0.5, 0.42], fall: "cahaya",
    name: { depth: 0.4, wide: [0.17, 0.52, 0.26], tall: [0.05, 0.55, 0.37], slit: [0.18, 0.5, 0.24] },
  },
  "osaka-dotonbori": {
    focus: [0.5, 0.5], tall: [0.52, 0.5], vanish: [0.5, 0.6], water: [0.56, 1, 0.45, 0.54, 0.34, 0.68], fall: "cahaya",
    name: { depth: 0.3, wide: [0.21, 0.5, 0.22], tall: [0.065, 0.42, 0.27] },
  },
  "osaka-shinsekai": {
    focus: [0.5, 0.4], tall: [0.5, 0.4], vanish: [0.47, 0.6], shade: 0.12,
    name: { depth: 0.1, wide: [0.18, 0.48, 0.22], tall: [0.065, 0.4, 0.27] },
  },
  "osaka-malam": {
    focus: [0.5, 0.5], tall: [0.5, 0.5], vanish: [0.48, 0.56], fall: "cahaya",
    name: { depth: 0.05, wide: [0.2, 0.44, 0.22], tall: [0.065, 0.4, 0.27] },
  },
  kereta: { focus: [0.5, 0.45], tall: [0.78, 0.45], vanish: [0.5, 0.42] },
} as const satisfies Partial<Record<PhotoId, Place>>;

export type PlaceId = keyof typeof places;

export const placeOf = (id: PlaceId): Place => places[id];
/** Lebar dibagi tinggi: di bawah TALL layarnya tegak, di atas SLIT pendek dan lebar seperti layar laptop yang dipotong bilah browser, di atas BAND ultra-lebar. Sama dengan @container di scene.css. */
export const TALL = 1, SLIT = 2, BAND = 2.4;
export const zoomOf = (place: Place, tall = false) => (tall && place.tallZoom) || (place.zoom ?? 1.06);

/** Bagian foto yang tampil di layar: skala lalu geseran, sama persis dengan object-fit: cover di CSS. */
export function coverOf(id: PlaceId, width: number, height: number, extra = 1): [sx: number, sy: number, ox: number, oy: number] {
  const place = placeOf(id), photo = photos[id], shape = width / height, tall = shape <= TALL;
  const [fx, fy] = tall ? place.tall : (shape >= BAND && place.band?.focus) || (shape >= SLIT && place.slit) || place.focus;
  const shown = Math.max(width / photo.width, height / photo.height) * zoomOf(place, tall) * extra;
  const sx = width / (photo.width * shown), sy = height / (photo.height * shown);
  return [sx, sy, (1 - sx) * fx, (1 - sy) * fy];
}
