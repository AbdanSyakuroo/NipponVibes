import type { DestinationSlug } from "./destinations";

/** Batas kedua gambar peta (derajat). Harus sama dengan scripts/build-relief.mjs. */
export const bounds = { west: 128.6, east: 143.6, south: 32.2, north: 38 };
const near = { west: 134.4, east: 141.2, south: 33.7, north: 36.7 };

type LonLat = readonly [lon: number, lat: number];

const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const top = mercator(bounds.north);
const span = top - mercator(bounds.south);

/** Perbandingan lebar : tinggi gambar relief. */
export const aspect = ((bounds.east - bounds.west) * Math.PI) / 180 / span;

/** Posisi di peta, 0–1 dari kiri dan dari atas. */
export const project = ([lon, lat]: LonLat): [x: number, y: number] => [
  (lon - bounds.west) / (bounds.east - bounds.west),
  (top - mercator(lat)) / span,
];

/** Letak gambar yang lebih rinci di dalam peta luas: kiri, atas, lebar, tinggi (0–1). */
export const detail = (() => {
  const [x0, y0] = project([near.west, near.north]), [x1, y1] = project([near.east, near.south]);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
})();
export const degrees = bounds.east - bounds.west;

/** Titik-titik rel sungguhan, datang dari arah Bandara Narita: Keiyo, potong lurus ke Shibuya (Yamanote terlalu melengkung untuk skala ini), Tokaido Shinkansen, Nara Line, lalu Yamatoji. */
const track: { at: LonLat; stop?: DestinationSlug }[] = [
  { at: [140.115, 35.585] },
  { at: [140.042, 35.649] },
  { at: [139.965, 35.676] },
  { at: [139.883, 35.637], stop: "urayasu" },
  { at: [139.827, 35.646] },
  { at: [139.767, 35.681], stop: "tokyo" },
  { at: [139.735, 35.672] },
  { at: [139.701, 35.658], stop: "shibuya" },
  { at: [139.663, 35.6] },
  { at: [139.617, 35.507] },
  { at: [139.36, 35.33] },
  { at: [139.155, 35.256] },
  { at: [139.078, 35.104] },
  { at: [138.911, 35.126] },
  { at: [138.663, 35.142] },
  { at: [138.389, 34.972] },
  { at: [138.015, 34.77] },
  { at: [137.735, 34.704] },
  { at: [137.382, 34.763] },
  { at: [137.06, 34.969] },
  { at: [136.882, 35.171] },
  { at: [136.686, 35.316] },
  { at: [136.29, 35.315] },
  { at: [136.02, 35.04] },
  { at: [135.759, 34.985], stop: "kyoto" },
  { at: [135.8, 34.89] },
  { at: [135.823, 34.737] },
  { at: [135.819, 34.681], stop: "nara" },
  { at: [135.707, 34.597] },
  { at: [135.56, 34.63] },
  { at: [135.495, 34.703], stop: "osaka" },
];

const STEPS = 12;

/** Rel yang sudah dihaluskan (Catmull–Rom), dalam koordinat peta 0–1. */
export const rail: [number, number][] = [];

/** Indeks titik di `rail` untuk tiap stasiun. */
export const stationIndex = {} as Record<DestinationSlug, number>;

const knots = track.map((t) => project(t.at));
track.forEach(({ stop }, i) => {
  if (stop) stationIndex[stop] = rail.length;
  const next = knots[i + 1];
  if (!next) {
    rail.push(knots[i]!);
    return;
  }
  const b = knots[i]!;
  const a = knots[i - 1] ?? b;
  const d = knots[i + 2] ?? next;
  for (let s = 0; s < STEPS; s++) {
    const t = s / STEPS;
    const mix = (k: 0 | 1) =>
      0.5 *
      (2 * b[k] +
        (next[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * next[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * next[k] + d[k]) * t * t * t);
    rail.push([mix(0), mix(1)]);
  }
});

export const stationPoint = (slug: DestinationSlug) => rail[stationIndex[slug]]!;
