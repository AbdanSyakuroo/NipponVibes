import { coverOf } from "../places";
import type { Frame, Renderer, Shot, Wind } from "../renderer";
import { createCabin, type Pass } from "./cabin";
import { brand, createTrain, LENGTH, STOP } from "./train";

// Alur perjalanan di beranda: kereta melintas di danau, datang ke depan kamera, kamera masuk lewat jendelanya,
// lalu tiap kota terlihat dari dalam kabin. Semua keadaan dihitung dari satu angka, jadi bisa berjalan mundur.

const LAKE = "fuji-danau";
const SPEED = 15; // laju kereta di danau, meter per detik
const FIRST = -18; // letak hidungnya saat halaman dibuka
const APART = 420; // jarak antarkereta
const LEGLONG = 6.4, BEFORE = 0.35; // panjang satu perjalanan dalam lebar jendela, dan jarak sebelum pemandangan mulai tertutup

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export type RideFrame = {
  width: number;
  height: number;
  density: number;
  time: number;
  wind: Wind;
  /** Geseran kamera dari kursor. */
  look: readonly [number, number];
  /** Letak jendela kabin di layar, dan lengkung sudutnya. */
  window: Frame;
  round: number;
  /** Tempat yang ditinggalkan dan yang dituju. Tanpa to: sedang diam di from. */
  from: Shot;
  to?: Shot;
  /** Kemajuan perjalanan 0–1, dan selisihnya sejak gambar sebelumnya. */
  x: number;
  step: number;
  pass: Pass;
};

/** Memberi giliran ke sentuhan dan gulir di sela pekerjaan yang panjang. */
const breathe = () => new Promise((next) => setTimeout(next));

export async function createRide(renderer: Renderer, font: string) {
  const { gl } = renderer, train = createTrain(gl);
  await breathe();
  const cabin = createCabin(gl);
  await breathe();
  const mark = renderer.texture(brand(font), true);
  let ran = 0;

  /** Letak hidung kereta di jalur danau. Setelah satu kereta lewat, yang berikutnya menyusul. */
  const onLake = () => { const s = FIRST + ran; return s > 90 + LENGTH ? ((s - 90 - LENGTH) % APART) - APART + 90 + LENGTH : s; };

  const lake = (f: RideFrame, shot: Shot) => {
    renderer.draw({ x: 0, y: 0, width: f.width, height: f.height }, f.density, f.time, f.wind, shot);
    train.lake({ width: f.width, height: f.height, front: onLake(), speed: SPEED, time: f.time, photo: renderer.photo(LAKE)!, mark, look: f.look });
  };

  /** Pemandangan satu kota di jendela, tanpa dindingnya. */
  const view = (f: RideFrame, shot: Shot, moved: number, blur: number) => renderer.draw(f.window, f.density, f.time, f.wind, {
    ...shot,
    shift: [shot.shift[0] + moved * 0.13, shot.shift[1]],
    slide: [moved * 0.5, blur * 0.55],
  });

  const wall = (f: RideFrame, shot: Shot, extra: { scale?: number; light?: number; next?: { shot: Shot; mix: number } } = {}) => {
    const coverFor = (s: Shot) => coverOf(s.id, f.window.width, f.window.height);
    cabin.drawWall({
      width: f.width, height: f.height, window: f.window, round: f.round,
      scale: extra.scale ?? 1, light: extra.light ?? 1, lean: [f.look[0] * -260, f.look[1] * -260],
      photo: renderer.photo(shot.id)!, cover: coverFor(shot),
      next: extra.next && { photo: renderer.photo(extra.next.shot.id)!, cover: coverFor(extra.next.shot), mix: extra.next.mix },
    });
  };

  /** Naik ke kereta. b: 0 di tepi danau, 1 duduk di dalam. */
  const board = (f: RideFrame, shore: Shot, city: Shot, b: number) => {
    const slow = 1 - clamp(b / 0.6), front = STOP - 78 * slow ** 2.7, rate = (78 * 2.7 * slow ** 1.7 * Math.abs(f.step)) / 0.6;
    const p = ease(clamp((b - 0.44) / 0.56)), distance = mix(4.5, -0.9, p), open = step(3.3, 2.1, distance);
    if (open > 0) {
      view(f, city, 0, 0);
      wall(f, city, { scale: 2.4 / (2.4 + distance + 0.9) });
    } else lake(f, shore);
    if (distance < 0.08) return;
    train.near({
      width: f.width, height: f.height, front, distance, blur: rate * 0.8, open,
      center: [(f.window.x + f.window.width / 2) / f.width, (f.window.y + f.window.height / 2) / f.height],
      photo: renderer.photo(LAKE) ?? renderer.photo(city.id)!, mark,
    });
  };

  /** Dari satu kota ke kota berikutnya. */
  const travel = (f: RideFrame, a: Shot, b: Shot) => {
    const gone = LEGLONG * ease(f.x), rate = LEGLONG * (f.x < 0.5 ? 12 * f.x ** 2 : 12 * (1 - f.x) ** 2) * Math.abs(f.step), left = LEGLONG - gone;
    const from = 1 + BEFORE - gone, to = left - BEFORE, blur = rate * 0.85;
    if (from > 0) view(f, a, gone, blur);
    if (to < 1) view(f, b, -left, blur);
    if (from < 1 && to > 0) cabin.drawPass(f.window, f.density, f.pass, from, to, gone, blur);
    const dark = clamp(Math.min(1, to) - Math.max(0, from));
    wall(f, a, { light: mix(1, 0.13 + 0.05 * Math.sin(gone * 7), dark), next: { shot: b, mix: step(0.4, 0.6, f.x) } });
  };

  return {
    compiled: Promise.all([train.compiled, cabin.compiled]).then(() => {}),
    /** Kereta di danau maju, selama danaunya terlihat. */
    run: (dt: number) => { ran += dt * SPEED; },
    paint: (f: RideFrame) => {
      const outside = f.from.id === LAKE;
      if (!f.to) {
        if (outside) return lake(f, f.from);
        view(f, f.from, 0, 0);
        return wall(f, f.from);
      }
      if (outside) board(f, f.from, f.to, f.x);
      else travel(f, f.from, f.to);
    },
    rest: train.rest,
  };
}
export type Ride = Awaited<ReturnType<typeof createRide>>;
