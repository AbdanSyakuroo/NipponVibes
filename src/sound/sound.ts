import type { DestinationSlug } from "@/content/cities";
import type { PlaceId } from "@/scene/places";
import type { Mixer } from "./mixer";

// Suara situs. Mati sampai tombolnya ditekan, dan mati lagi setiap kali halaman dimuat ulang.
// Berkas ini ikut di semua halaman, jadi isinya hanya keadaan. Pencampurnya (mixer.ts) dan rekamannya baru diunduh sesudah tombolnya ditekan.

export type Place = "danau" | "malam" | "kereta" | "sakura" | DestinationSlug;

/** Satu pemandangan di halaman, menurut telinga. Komponennya cukup menulis keadaannya di sini; pencampur melihatnya sepuluh kali sedetik. */
export type Stage = {
  place: Place;
  /** Terdengar serangga malam. */
  night?: boolean;
  /** Di kotanya sedang turun hujan. */
  rain?: boolean;
  /** Dilihat dari dalam kabin kereta. */
  inside?: boolean;
  /** Keretanya sedang berjalan, dan lajunya terhadap laju tertinggi (0–1). */
  riding?: boolean;
  speed?: number;
  /** Perhentian berikutnya, supaya suaranya sudah siap saat kereta tiba. */
  next?: Place;
};

/** Foto malam di tempat yang tenang. Di pusat kota yang ramai tidak terdengar serangga. */
const NIGHT = new Set<PlaceId>(["urayasu-kastil-malam", "kyoto-yasaka", "nara-lampion"]);

/** Tempat yang terdengar di satu foto. */
export const heard = (id: PlaceId): Pick<Stage, "place" | "night"> => ({
  place: id === "kyoto-sakura" ? "sakura" : id.startsWith("fuji") ? "danau" : (id.split("-")[0] as Place),
  night: NIGHT.has(id),
});

const listeners = new Set<() => void>();
const stages = new Map<Element, Stage>();
let on = false;
let context: AudioContext | undefined;
let mixer: Promise<Mixer> | undefined;

const set = (value: boolean) => {
  on = value;
  listeners.forEach((fn) => fn());
};

export const sound = {
  subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  isOn: () => on,
  toggle: () => {
    if (typeof AudioContext === "undefined") return; // iPhone yang sudah sangat lama.
    set(!on);
    if (on) {
      // Browser hanya mengizinkan suara yang dinyalakan di dalam ketukan, jadi bagian ini tidak boleh menunggu unduhan.
      context ??= new AudioContext({ latencyHint: "balanced" });
      // iPhone yang sedang senyap tetap membunyikan sesuatu yang sengaja diputar pemiliknya, seperti video.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
      void context.resume();
      mixer ??= import("./mixer").then((m) => m.createMixer(context!, stages));
    }
    mixer?.then((m) => m.turn(on)).catch((e: unknown) => {
      console.warn(e);
      mixer = undefined;
      if (on) set(false);
    });
  },
  /** Untuk hal lain yang bersuara sendiri, seperti video. */
  off: () => { if (on) sound.toggle(); },
  /** Mendaftarkan pemandangan. Kembalinya fungsi untuk mencabutnya. */
  watch: (el: Element, stage: Stage) => { stages.set(el, stage); return () => { stages.delete(el); }; },
  /** Bunyi stempel, sekian detik lagi. Tidak terjadi apa-apa selama suaranya mati. */
  stamp: (after: number) => { if (on) void mixer?.then((m) => m.stamp(after)); },
};
