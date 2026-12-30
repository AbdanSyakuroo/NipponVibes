// Jalur di atas danau dan kameranya. Dunia: x ke kanan, y ke atas dari permukaan air, z menjauh ke arah Fuji. Satuan meter.

export const RAIL = 1.35; // tinggi rel di atas air
const START = -430, END = 90, STEP = 2;

const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Arah laju, diukur dari sumbu yang menuju kamera. Dari jauh hampir melintang, lalu membelok mendatangi penonton. */
const heading = (s: number) => ((16 + 52 * step(-50, -350, s)) * Math.PI) / 180;

/** Titik jalur tiap STEP meter. s = 0 ada di tepi kanan layar, dekat kamera. */
const points: [x: number, z: number][] = (() => {
  const count = (END - START) / STEP, list: [number, number][] = Array.from({ length: count + 1 }, () => [0, 0]);
  const zero = -START / STEP;
  list[zero] = [9.4, 14.5];
  for (let i = zero; i > 0; i--) {
    const a = heading(START + (i - 0.5) * STEP), [x, z] = list[i]!;
    list[i - 1] = [x - Math.sin(a) * STEP, z + Math.cos(a) * STEP];
  }
  for (let i = zero; i < count; i++) {
    const a = heading(START + (i + 0.5) * STEP), [x, z] = list[i]!;
    list[i + 1] = [x + Math.sin(a) * STEP, z - Math.cos(a) * STEP];
  }
  return list;
})();

export const range = { start: START, end: END };

export function at(s: number): [x: number, z: number] {
  const f = Math.min(points.length - 1.001, Math.max(0, (s - START) / STEP)), i = Math.floor(f), k = f - i;
  const a = points[i]!, b = points[i + 1]!;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/** Letak satu gerbong yang tengahnya di s: kedua bogienya menempel di rel, jadi gerbong di tikungan tetap lurus. */
export function pose(s: number, length: number, back = false): Float32Array {
  const reach = length / 2 - 3, a = at(s - reach), b = at(s + reach), long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const way = back ? -1 : 1, fx = ((b[0] - a[0]) / long) * way, fz = ((b[1] - a[1]) / long) * way;
  return new Float32Array([fx, 0, fz, 0, 0, 1, 0, 0, -fz, 0, fx, 0, (a[0] + b[0]) / 2, RAIL, (a[1] + b[1]) / 2, 1]);
}

export type Camera = { x: number; y: number; z: number; yaw: number };
/** Lensa foto: titik tengah dan garis cakrawalanya di foto (0–1), panjang fokus dalam lebar foto, perbandingan lebar dan tinggi foto. */
export type Lens = { center: number; horizon: number; focal: number; aspect: number };

/** Dunia ke layar, dengan potongan foto yang sama persis seperti object-fit: cover. */
export function project(c: Camera, lens: Lens, [sx, sy, ox, oy]: readonly number[]): Float32Array {
  const near = 0.25, far = 900, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
  const fx = (2 * lens.focal) / sx!, cx = (2 * (lens.center - ox!)) / sx! - 1;
  const fy = (2 * lens.focal * lens.aspect) / sy!, cy = 1 - (2 * (lens.horizon - oy!)) / sy!;
  const za = (far + near) / (far - near), zb = (-2 * far * near) / (far - near);
  // Baris-baris: x layar, y layar, kedalaman, w. Kolom: dunia x, y, z, lalu 1.
  const xc = [cos, 0, -sin, -c.x * cos + c.z * sin], zc = [sin, 0, cos, -c.x * sin - c.z * cos], yc = [0, 1, 0, -c.y];
  const m = new Float32Array(16);
  for (let k = 0; k < 4; k++) {
    m[k * 4] = fx * xc[k]! + cx * zc[k]!;
    m[k * 4 + 1] = fy * yc[k]! + cy * zc[k]!;
    m[k * 4 + 2] = za * zc[k]! + (k === 3 ? zb : 0);
    m[k * 4 + 3] = zc[k]!;
  }
  return m;
}
