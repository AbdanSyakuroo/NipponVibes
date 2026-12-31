import { motion } from "./pause";
import { coverOf, placeOf, type Fall, type PlaceId } from "./places";
import { createRenderer, type Dim, type Frame, type Letters, type Renderer, type Shot } from "./renderer";
import type { Pass } from "./train/cabin";
import type { Ride } from "./train/ride";

// Seluruh situs memakai satu kanvas WebGL. Kanvas itu berpindah ke pemandangan yang sedang paling terlihat,
// jadi foto yang sudah dimuat di satu halaman langsung siap di halaman berikutnya.

const TRAVEL = 1.3; // detik untuk berjalan dari satu tempat ke tempat berikutnya
const BOARD = 3.1, LEG = 2.4; // di beranda: detik untuk naik kereta, dan dari satu kota ke kota berikutnya
const SWIFT = 0.64; // di HP dan tablet perjalanannya sependek ini, sejalan dengan jeda teksnya di scene.css
const UPRIGHT = "(max-width: 79.99rem) and (orientation: portrait)", NARROW = `(max-width: 63.99rem), ${UPRIGHT}`, ON_GLASS = `(max-width: 63.99rem) and (min-height: 30.01rem), ${UPRIGHT}`; // di layar tegak, cerita kotanya ditulis di atas kaca jendela
const RISE = 1.5; // detik sampai semua huruf nama berdiri di tempatnya
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
const settle = (t: number) => 1 - (1 - clamp(t)) ** 4;
const follow = (from: number, to: number, dt: number, seconds: number) => to + (from - to) * Math.exp(-dt / seconds);

let renderer: Renderer | null | undefined;
let ride: Ride | null = null;
let riding: Promise<void> | null = null;
let active: Scene | null = null;
const scenes = new Set<Scene>();

const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
const wind = { x: 0, y: 0, atX: 0.5, atY: 0.5, stir: 0 };
let gustX = 0, gustY = 0;
let time = 8, previous = 0, frame = 0, drawnAt = 0;
/** Kecepatan gerak di dalam foto: 1 = berjalan, 0 = dijeda. */
let pace = 1;
let quality = 1, slow = 0;

motion.subscribe(() => wake());

const coarse = () => matchMedia("(pointer: coarse)").matches;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Boleh dan bisa menampilkan pemandangan yang bergerak? */
export const canMove = () => !reduced() && !!getRenderer();

/**
 * Browser yang baru dibuka butuh sampai setengah detik untuk menyiapkan kartu grafisnya, dan permintaan kanvas yang pertama
 * menahan seluruh halaman selama itu. Jadi yang pertama meminta adalah utas lain, sementara halamannya tetap bisa dipakai.
 */
let warm: Promise<void> | undefined;
const warmUp = () => (warm ??= new Promise((done) => {
  setTimeout(done, 1200);
  try {
    const address = URL.createObjectURL(new Blob(['try { new OffscreenCanvas(1, 1).getContext("webgl2"); } catch {} postMessage(0);'])), worker = new Worker(address);
    worker.onmessage = () => { worker.terminate(); URL.revokeObjectURL(address); done(); };
  } catch { done(); }
}));

/** Di HP dan tablet, foto biasa tampil lebih dulu dan mesin 3D baru dinyalakan setelah halaman selesai dimuat. */
export function whenReady(start: () => void) {
  if (renderer || reduced()) return start(), () => {};
  let idle = 0, gone = false;
  if (!coarse()) {
    void warmUp().then(() => { if (!gone) start(); });
    return () => { gone = true; };
  }
  const later = () => { idle = window.setTimeout(start, 900); };
  if (document.readyState === "complete") later();
  else addEventListener("load", later, { once: true });
  return () => { clearTimeout(idle); removeEventListener("load", later); };
}

function getRenderer() {
  if (renderer !== undefined) return renderer;
  renderer = createRenderer();
  if (!renderer) return null;
  renderer.canvas.addEventListener("webglcontextlost", () => {
    renderer = ride = null;
    [...scenes].forEach((s) => s.fail());
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !active) return;
    const r = active.root.getBoundingClientRect(), inside = e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right;
    if (inside) {
      Object.assign(pointer, { toX: (e.clientX / innerWidth) * 2 - 1, toY: (e.clientY / innerHeight) * 2 - 1 });
      // Gerakan kursor menjadi angin: cepat berarti hembusan kuat.
      gustX = clamp(gustX + (e.movementX / innerWidth) * 1.6, -0.5, 0.5);
      gustY = clamp(gustY + (e.movementY / innerHeight) * 0.9, -0.3, 0.3);
      Object.assign(wind, { atX: (e.clientX - r.left) / r.width, atY: (e.clientY - r.top) / r.height, stir: Math.min(1, wind.stir + 0.12) });
      wake();
    } else if (pointer.toX || pointer.toY) {
      pointer.toX = pointer.toY = 0;
      wake();
    }
  }, { passive: true });
  document.addEventListener("visibilitychange", () => { previous = 0; });
  return renderer;
}

/** Keretanya baru diunduh dan disusun saat beranda dibuka. */
function board() {
  return (riding ??= (async () => {
    const { createRide } = await import("./train/ride");
    const font = getComputedStyle(document.body).getPropertyValue("--font-title") || "serif";
    await document.fonts.load(`600 100px ${font}`, "NipponVibes").catch(() => {});
    if (!renderer) return;
    const made = await createRide(renderer, font);
    await made.compiled;
    ride = made;
  })());
}

/** Menjalankan lagi gambar yang sudah diam. */
function wake() {
  if (frame || !active) return;
  previous = drawnAt = 0;
  frame = requestAnimationFrame(tick);
}

function tick(now: number) {
  frame = active ? requestAnimationFrame(tick) : 0;
  if (!active) return;
  const gap = previous ? now - previous : 16;
  previous = now;
  // Kalau perangkat kewalahan, ketajaman diturunkan sedikit demi sedikit sampai gerakannya mulus.
  slow = gap > 21 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 40 && quality > 0.5) {
    quality *= 0.8;
    slow = 0;
  }
  if (now - drawnAt < (active.busy ? 7.5 : 15.5)) return;
  const dt = Math.min(0.05, (now - (drawnAt || now)) / 1000);
  drawnAt = now;
  pace = follow(pace, motion.isPaused() ? 0 : 1, dt, 0.45);
  if (motion.isPaused() && pace < 0.01) pace = 0;
  time += dt * pace;
  pointer.x = follow(pointer.x, pointer.toX, dt, 0.28);
  pointer.y = follow(pointer.y, pointer.toY, dt, 0.28);
  wind.x += gustX * dt;
  wind.y += gustY * dt;
  gustX = follow(gustX, 0, dt, 0.7);
  gustY = follow(gustY, 0, dt, 0.7);
  wind.stir = follow(wind.stir, 0, dt, 0.5);
  active.advance(dt);
  active.paint();
  if (pace || active.busy || wind.stir > 0.01) return;
  // Tidak ada lagi yang berubah: berhenti menggambar sampai ada kursor, gulir, atau pilihan baru.
  cancelAnimationFrame(frame);
  frame = 0;
}

/** Memberikan kanvas kepada pemandangan yang bagian terlihatnya paling luas. */
function choose() {
  const best = [...scenes].filter((s) => s.area > 0).sort((a, b) => b.area - a.area)[0] ?? null;
  if (best === active) return;
  active?.freeze();
  active = best;
  if (!best) return;
  best.take();
  wake();
}

const watcher = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
  for (const e of entries) {
    const scene = [...scenes].find((s) => s.root === e.target);
    if (scene) scene.area = e.intersectionRect.width * e.intersectionRect.height;
  }
  choose();
}, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });

export type Part = { id: PlaceId; srcset: string };
export type SceneOptions = {
  root: HTMLElement;
  /** Wadah kosong tempat kanvas ditaruh. */
  box: HTMLElement;
  parts: Part[];
  index: number;
  /** Pengganti yang melayang di foto, misalnya hujan saat di sana sedang hujan. */
  fall?: Fall | null;
  onShow?: (index: number) => void;
  onLive?: (live: boolean) => void;
  /**
   * Perjalanan kereta di beranda. Tempat pertama selebar layar, sisanya (kalau ada) terlihat dari jendela kabin ([data-window]).
   * Kemajuan dihitung per tempat (0 = tempat pertama, 1 = tempat kedua). Selain itu 0,5 = di tempat.
   */
  film?: boolean;
  /** Yang lewat di depan jendela di antara tempat ke-1 dan ke-2, ke-2 dan ke-3, dan seterusnya. */
  passes?: readonly Pass[];
  /** Bagian bawah fotonya diredupkan supaya teks halaman di atasnya terbaca. */
  dim?: boolean;
  /** Pemandangan pembuka di balik header, jadi tepi atasnya diredupkan. */
  hero?: boolean;
  /** Laju kereta terhadap laju tertingginya, 0–1. */
  onSpeed?: (share: number) => void;
  /** WebGL tidak bisa dipakai lagi. */
  onLost?: () => void;
};

/** Satu pemandangan di halaman: sederet tempat yang bisa dikunjungi bergantian. */
export class Scene {
  readonly root: HTMLElement;
  area = 0;
  private goal = 0.5;
  private smooth = 0.5;
  private target: number;
  private low: number;
  private high: number;
  private x = 0;
  private way: 1 | -1 = 1;
  private live = false;
  private intro = 0;
  private behind = 1;
  private letters = new Map<PlaceId, Letters | null>();
  private size = { width: 0, height: 0 };
  private dim: Dim = [0, 0, 0];
  private cabin: { frame: Frame; round: number; dim: Dim } | null = null;
  private swift = 1;
  private moved = 0;
  private settled = 0;
  private broken = new Set<PlaceId>();
  private watch: ResizeObserver;

  constructor(private options: SceneOptions) {
    this.root = options.root;
    this.target = this.low = this.high = options.index;
    if (options.film) this.goal = this.smooth = options.index;
    this.watch = new ResizeObserver(() => this.measure());
    this.watch.observe(this.root);
    scenes.add(this);
    watcher?.observe(this.root);
    // Kalau sudah tampak saat dipasang, langsung ambil kanvas: pergantian halaman tidak boleh berkedip.
    const r = this.root.getBoundingClientRect();
    this.area = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)) * Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
    if (getRenderer()) {
      this.measure();
      choose();
    } else this.fail();
  }

  /** Masih ada yang harus digambar selain gerak air dan daun. */
  get busy() {
    if (!this.live) return false;
    const waiting = this.target !== this.low && !this.broken.has(this.options.parts[this.target]!.id);
    return waiting || this.intro < 1 || this.behind < 1 || this.low !== this.high || Math.abs(this.goal - this.smooth) > 0.002 || Math.abs(pointer.x - pointer.toX) + Math.abs(pointer.y - pointer.toY) > 0.004;
  }

  /** Sejauh mana kamera maju: 0,5 = di tempat. Diisi oleh gulir layar. */
  set progress(value: number) {
    if (value === this.goal) return;
    this.goal = value;
    if (active === this) wake();
  }

  go(index: number) {
    this.target = index;
    if (this.live && index !== this.low && active === this) wake();
    if (this.live || index === this.low) return;
    // Belum tampil: langsung mulai dari tempat yang diminta.
    this.low = this.high = index;
    if (active === this) this.take();
  }

  close() {
    this.watch.disconnect();
    watcher?.unobserve(this.root);
    scenes.delete(this);
    this.letters.forEach((l) => renderer?.forget(l));
    if (active !== this) return;
    active = null;
    choose();
  }

  /** WebGL tidak ada atau hilang: foto biasa di bawah kanvas yang tampil. */
  fail() {
    this.options.box.replaceChildren();
    this.live = false;
    this.options.onLost?.();
    if (active === this) active = null;
  }

  private density() {
    const { width, height } = this.size;
    return Math.min(devicePixelRatio, 2, Math.sqrt((coarse() ? 1.1e6 : 2.4e6) / (width * height))) * quality;
  }

  private measure() {
    const { clientWidth: width, clientHeight: height } = this.options.box;
    if (!width || !height || (width === this.size.width && height === this.size.height)) return;
    this.size = { width, height };
    // Tingginya sama dengan .shade-top dan .shade-bottom di CSS.
    const { dim, hero } = this.options, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / height, wide = !matchMedia(NARROW).matches;
    this.swift = wide ? 1 : SWIFT;
    this.dim = [dim && wide ? 1 : 0, hero ? 9 * rem : 0, dim && !wide ? Math.min(0.62, 27 * rem) : 0];
    const pane = this.options.film && this.root.querySelector<HTMLElement>("[data-window]");
    if (pane) {
      const r = pane.getBoundingClientRect(), box = this.options.box.getBoundingClientRect();
      this.cabin = { frame: { x: r.left - box.left, y: r.top - box.top, width: r.width, height: r.height }, round: parseFloat(getComputedStyle(pane).borderRadius) || 0, dim: [0, 0, matchMedia(ON_GLASS).matches ? Math.min(0.62, (22 * rem * height) / r.height) : 0] };
    }
    this.letters.forEach((l) => renderer?.forget(l));
    this.letters.clear();
    if (active !== this) this.options.box.replaceChildren();
    else if (this.live) this.paint();
  }

  /** Bagian layar tempat foto ke-sekian digambar. */
  private frameOf(id: PlaceId): Frame {
    return this.cabin && id !== this.options.parts[0]!.id ? this.cabin.frame : { x: 0, y: 0, ...this.size };
  }

  /** Huruf disalin dari judul di halaman: tempat, ukuran, dan fontnya sama persis. */
  private write(id: PlaceId): Letters | null {
    const el = this.root.querySelector<HTMLElement>(`[data-name="${id}"]`), text = el?.textContent;
    if (!el || !text || !renderer) return null;
    const style = getComputedStyle(el), size = parseFloat(style.fontSize);
    const r = el.getBoundingClientRect(), box = this.options.box.getBoundingClientRect();
    const pad = size * 0.3, w = r.width + pad * 2, h = r.height + pad * 2;
    const scale = Math.min(this.density() / quality, 4000 / w);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const g = canvas.getContext("2d")!;
    g.scale(scale, scale);
    g.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    if (style.letterSpacing !== "normal") g.letterSpacing = style.letterSpacing;
    const m = g.measureText(text), signs = [...text];
    const ends = signs.map((_, i) => g.measureText(signs.slice(0, i + 1).join("")).width), starts = signs.map((sign, i) => ends[i]! - g.measureText(sign).width);
    const base = pad + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    // Dasar hitam pekat: warna bayangan yang tipis tetap tipis setelah menjadi tekstur.
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    // Merah dan biru = huruf, berselang-seling supaya ujung yang menjorok ke tetangganya tidak terpotong saat naik. Hijau = bayangan lembutnya, dari huruf yang berada di luar kanvas.
    const away = w * 2;
    Object.assign(g, { shadowColor: "#0f0", shadowBlur: size * 0.16 * scale, shadowOffsetX: away * scale, fillStyle: "#0f0" });
    g.fillText(text, pad - away, base);
    g.shadowColor = "transparent";
    signs.forEach((sign, i) => {
      g.fillStyle = i % 2 ? "#00f" : "#f00";
      g.fillText(sign, pad + starts[i]!, base);
    });
    // Chrome kadang menyisakan garis bayangan setebal satu piksel di tepi kanvas.
    Object.assign(g, { globalCompositeOperation: "source-over", strokeStyle: "#000", lineWidth: 6 / scale });
    g.strokeRect(0, 0, w, h);
    const { width, height, x, y } = this.frameOf(id);
    const [sx, sy, ox, oy] = coverOf(id, width, height);
    const left = r.left - box.left - x - pad, top = r.top - box.top - y - pad;
    return {
      texture: renderer.texture(canvas, true),
      edges: signs.map((_, i) => (i + 1 < signs.length ? (pad + (starts[i + 1]! + ends[i + 1]!) / 2) / w : 1)),
      plane: [width / (sx * w), 0, 0, 0, height / (sy * h), 0, -((ox / sx) * width + left) / w, -((oy / sy) * height + top) / h, 1],
    };
  }

  private lettersOf(id: PlaceId) {
    if (!this.letters.has(id)) this.letters.set(id, this.write(id));
    return this.letters.get(id)!;
  }

  private urlOf({ id, srcset }: Part) {
    const img = this.root.querySelector<HTMLImageElement>(`img[data-photo="${id}"]`);
    if (img?.currentSrc && img.complete) return img.currentSrc;
    const { width, height } = this.frameOf(id);
    const need = (width / coverOf(id, width, height)[0]) * this.density() * 0.8;
    const choices = srcset.split(", ").map((s) => s.split(" ") as [string, string]).map(([url, w]) => ({ url, w: parseInt(w) }));
    return (choices.find((c) => c.w >= need) ?? choices.at(-1)!).url;
  }

  private async fetch(index: number) {
    const part = this.options.parts[index];
    if (!part || !renderer || this.broken.has(part.id)) return;
    try {
      await renderer.load(part.id, this.urlOf(part), coarse() ? 4 : 9);
    } catch (e) {
      console.warn(e);
      this.broken.add(part.id);
      if (index === this.low) this.fail();
    }
  }

  private ready(index: number) {
    const part = this.options.parts[index];
    return !!part && !!renderer?.has(part.id) && (!this.options.film || !!ride);
  }

  /** Mengambil kanvas dan mulai menggambar begitu fotonya siap. */
  take() {
    if (this.ready(this.low)) this.enter();
    else void Promise.all([this.fetch(this.low), this.options.film && board()]).catch((e) => { console.warn(e); this.fail(); }).then(() => active === this && this.ready(this.low) && this.enter());
  }

  private enter() {
    const { box } = this.options;
    if (!renderer || renderer.canvas.parentElement === box) return;
    this.measure();
    // Nama yang sudah terbaca di halaman tidak diulang: ia tetap di tempatnya, lalu benda di depannya muncul perlahan.
    const name = !this.live && this.root.querySelector(`[data-name="${this.options.parts[this.low]!.id}"]`);
    if (name && Number(getComputedStyle(name).opacity) > 0.2) [this.intro, this.behind] = [1, 0];
    box.append(renderer.canvas);
    this.paint();
    box.replaceChildren(renderer.canvas);
    if (this.live) return wake();
    this.live = true;
    wake();
    this.options.onLive?.(true);
  }

  /** Kanvas akan pindah: tinggalkan salinan gambar terakhir supaya pemandangan ini tidak berubah di mata pengunjung. */
  freeze() {
    if (!renderer || renderer.canvas.parentElement !== this.options.box) return;
    this.paint();
    const still = document.createElement("canvas");
    still.width = renderer.canvas.width;
    still.height = renderer.canvas.height;
    still.getContext("2d")!.drawImage(renderer.canvas, 0, 0);
    this.options.box.replaceChildren(still);
  }

  advance(dt: number) {
    if (!this.live) return;
    this.smooth = follow(this.smooth, this.goal, dt, 0.11);
    const { film, onSpeed } = this.options, before = this.x;
    // Di beranda, nama kota baru berdiri setelah keretanya hampir berhenti.
    if (!film || this.low === this.high || this.x > (this.low ? 0.8 : 0.86)) this.intro = Math.min(1, this.intro + dt / RISE);
    this.behind = Math.min(1, this.behind + dt / 0.7);
    if (film && this.low === 0) ride!.run(dt * pace);
    // Kereta di danau dilepas dari memori kalau pengunjung sudah lama di dalam kabin.
    this.settled = film && this.low === this.high && this.low > 0 ? this.settled + dt : 0;
    if (this.settled > 4 && this.settled - dt <= 4) ride!.rest();
    if (this.low === this.high) {
      if (this.target === this.low) {
        const { length } = this.options.parts;
        const next = [this.low + 1, this.low - 1].find((i) => i >= 0 && i < length && !this.ready(i));
        if (next !== undefined && this.intro > 0.6) void this.fetch(next);
      } else if (this.ready(this.target)) {
        this.intro = film && this.target > this.low ? 0 : 1;
        this.moved = 0;
        this.way = this.target > this.low ? 1 : -1;
        this.x = this.way === 1 ? 0 : 1;
        [this.low, this.high] = this.way === 1 ? [this.low, this.target] : [this.target, this.low];
        this.options.onShow?.(this.target);
      } else void this.fetch(this.target);
      return;
    }
    const [end, start] = this.way === 1 ? [this.high, this.low] : [this.low, this.high];
    if (this.target === start) {
      this.way = this.way === 1 ? -1 : 1;
      this.options.onShow?.(this.target);
    }
    this.x += (this.way * dt * (this.target === end || this.target === start ? 1 : 2.2)) / (film ? (this.low ? LEG : BOARD) * this.swift : TRAVEL);
    this.moved = clamp(this.x) - before;
    if (this.low) onSpeed?.(Math.sin(Math.PI * clamp(this.x)) ** 1.5);
    if (this.x > 0 && this.x < 1) return;
    if (this.x <= 0) this.intro = 1;
    this.low = this.high = this.x >= 1 ? this.high : this.low;
    this.x = this.moved = 0;
    onSpeed?.(0);
  }

  /** Keadaan kamera. Saat diam persis sama dengan foto aslinya, supaya tidak ada celah di tepi benda. "a" sedang ditinggalkan dengan berjalan maju, "b" sedang didatangi. */
  private shot(index: number, side: "a" | "b" | "still"): Shot {
    const { film, fall, parts } = this.options, { id } = parts[index]!;
    const e = ease(this.x), walk = film ? 0 : side === "a" ? e * 1.25 : side === "b" ? -0.35 * (1 - e) : 0;
    const on = film ? clamp(this.smooth - index, 0, 0.5) : this.smooth - 0.5;
    // Huruf naik satu per satu dari balik bangunan. Saat ditinggalkan, namanya memudar lebih dulu.
    const arrive = side === "a" ? 1 : film || side === "still" ? this.intro : clamp((this.x - 0.4) / 0.6);
    // Nama yang berdiri paling depan tidak punya tempat bersembunyi, jadi cukup naik sedikit.
    const far = (placeOf(id).name?.depth ?? 0) > 0.5 ? 0.3 : 0.95;
    return {
      id,
      letters: this.lettersOf(id),
      ink: side === "a" && !film ? 1 - clamp(this.x * 2.4) : 1,
      letter: (i) => { const low = 1 - settle(arrive * 1.7 - i * 0.09); return [far * low, clamp((0.75 - low) / 0.35)]; },
      behind: this.behind,
      shift: [(pointer.x + Math.sin(time * 0.31) * 0.12 * pace) * 0.02, (pointer.y + Math.cos(time * 0.23) * 0.12 * pace) * 0.013],
      forward: on * 0.14 + walk,
      fall: fall ?? placeOf(id).fall,
      dim: film && index && this.cabin ? this.cabin.dim : this.dim,
    };
  }

  paint() {
    if (!renderer || renderer.canvas.parentElement !== this.options.box || !this.size.width) return;
    const frame = { x: 0, y: 0, ...this.size };
    renderer.fit(frame.width, frame.height, this.density());
    if (this.options.film) {
      if (!ride) return;
      const travel = this.low !== this.high, from = this.shot(this.low, travel ? "a" : "still");
      return ride.paint({
        ...this.size, density: this.density(), time, wind, look: from.shift, window: this.cabin?.frame ?? frame, round: this.cabin?.round ?? 0,
        from, to: travel ? this.shot(this.high, "b") : undefined, x: this.x, step: this.moved, pass: this.options.passes?.[this.low - 1] ?? "terowongan",
      });
    }
    if (this.low === this.high) renderer.draw(frame, this.density(), time, wind, this.shot(this.low, "still"));
    else renderer.draw(frame, this.density(), time, wind, this.shot(this.low, "a"), this.shot(this.high, "b"), ease(this.x));
  }
}
