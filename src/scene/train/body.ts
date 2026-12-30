// Bentuk kereta. Satuan meter; x ke arah depan, y ke atas dari rel, z ke samping. Titik nol di tengah gerbong.

export const CAR = 20; // panjang gerbong tengah
export const HEAD = 27; // panjang gerbong depan dan belakang
export const NOSE = 12.5; // bagian gerbong depan yang meruncing
export const GAP = 0.34; // celah antargerbong

const FLOOR = 0.3, ROOF = 3.66, HALF = 1.68;
const RING = 44; // titik di sekeliling badan

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Satu titik di kulit kereta. t: 0 di ujung hidung, 1 di badan penuh. turn: sudut mengelilingi badan, 0 = sisi kanan, seperempat putaran = atap. */
function skin(t: number, turn: number): [y: number, z: number, h: number] {
  const round = Math.sqrt(1 - (1 - Math.min(1, t / 0.035)) ** 2);
  const rise = Math.sin((Math.PI / 2) * t ** 1.04) ** 1.12;
  const top = mix(1.12, ROOF, rise), low = mix(FLOOR, 0.62, (1 - t) ** 4);
  const middle = mix((top + low) / 2, 0.86, (1 - t) ** 6);
  const half = HALF * (1 - (1 - t) ** 2.35) ** 0.74;
  const power = mix(2.15, 3.3, step(0.1, 1, t));
  const c = Math.cos(turn), s = Math.sin(turn);
  const z = Math.sign(c) * Math.abs(c) ** (2 / power) * half * round;
  let y = middle + Math.sign(s) * Math.abs(s) ** (2 / power) * (s > 0 ? top - middle : middle - low) * round;
  // Kubah kokpit
  if (s > 0) y += 0.24 * Math.exp(-(((t - 0.52) / 0.13) ** 2)) * Math.exp(-((z / 0.72) ** 2)) * s;
  return [y, z, (y - low) / (top - low)];
}

/** data: letak (3), tinggi relatif di badan (1), arah permukaan (3) untuk tiap titik. */
export type Mesh = { data: Float32Array; index: Uint16Array };

/** Kulit yang direntang di sepanjang deretan irisan. at: letak x tiap irisan, taper: seberapa penuh irisannya. */
function loft(stations: { x: number; t: number; shrink?: number }[]): Mesh {
  const data: number[] = [], index: number[] = [];
  const point = (x: number, t: number, turn: number, shrink = 1): [number, number, number, number] => {
    const [y, z, h] = skin(t, turn), middle = (FLOOR + ROOF) / 2;
    return [x, middle + (y - middle) * shrink, z * shrink, h];
  };
  stations.forEach((s, i) => {
    // Kemiringan ke arah depan dihitung dari fungsi bentuknya sendiri, supaya pantulan cahayanya mulus.
    const nose = s.t < 1 ? 0.004 : 0;
    for (let k = 0; k <= RING; k++) {
      const turn = (k / RING) * Math.PI * 2 - Math.PI / 2;
      const p = point(s.x, s.t, turn, s.shrink);
      const a = point(s.x, s.t, turn - 0.01, s.shrink), b = point(s.x, s.t, turn + 0.01, s.shrink);
      const c = point(s.x + nose * NOSE, Math.max(0.0005, s.t - nose), turn, s.shrink), d = point(s.x - nose * NOSE - (nose ? 0 : 1), Math.min(1, s.t + nose), turn, s.shrink);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const;
      const n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], long = Math.hypot(...n) || 1;
      data.push(...p, ...n.map((e) => e / long));
    }
    if (!i) return;
    const row = RING + 1, a = (i - 1) * row, b = i * row;
    for (let k = 0; k < RING; k++) index.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
  });
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

/** Sambungan karet di belakang gerbong ikut dalam bentuk ini: irisan yang lebih kecil dan digambar gelap. */
const joint = (end: number) => [{ x: end - GAP - 0.1, t: 1, shrink: 0.9 }, { x: end, t: 1, shrink: 0.9 }, { x: end, t: 1, shrink: 0.985 }, { x: end + 0.05, t: 1, shrink: 1 }];

export const middleCar = () => loft([...joint(-CAR / 2), { x: 0, t: 1 }, { x: CAR / 2 - 0.05, t: 1 }, { x: CAR / 2, t: 1, shrink: 0.985 }, { x: CAR / 2, t: 1, shrink: 0.2 }]);

export const headCar = () => {
  const front = HEAD / 2, count = 46;
  const nose = Array.from({ length: count + 1 }, (_, i) => {
    const t = Math.max(0.0004, 1 - i / count) ** 1.55;
    return { x: front - t * NOSE, t };
  });
  return loft([...joint(-front), { x: -front / 2, t: 1 }, ...nose]);
};
