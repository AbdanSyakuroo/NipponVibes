import type { Place, Stage } from "./sound";
import tapes from "./tapes.json";

// Pencampur suara. Yang terdengar mengikuti pemandangan yang paling luas terlihat: danau, kabin, satu kota, atau malam di kaki halaman.
// Semua rekamannya dibuat oleh scripts/build-sound.py, dan masing-masing baru diunduh saat tempatnya didatangi.

type Tape = keyof typeof tapes;
type Range = readonly [least: number, most: number];

const VOLUME = 1.6;
const PAD = 0.25; // detik yang diulang di kedua ujung putaran, sama dengan di scripts/build-sound.py
const KEEP = 150; // detik rekaman yang tetap terbuka di memori
const TICK = 100; // milidetik

/** Yang terus terdengar di tiap tempat, dan kerasnya. */
const beds: Record<Place, Partial<Record<Tape, number>>> = {
  danau: { danau: 1, fajar: 1 },
  malam: { malam: 1, fajar: 0.8 },
  sakura: { danau: 0.6 },
  kereta: { kabin: 1.4 },
  urayasu: { urayasu: 1 },
  tokyo: { tokyo: 1 },
  shibuya: { shibuya: 1 },
  kyoto: { kyoto: 1 },
  nara: { nara: 1 },
  osaka: { osaka: 1 },
};

/** Yang hanya sesekali terdengar. first: detik sesudah tiba, every: jarak ke yang berikutnya. */
const calls: Partial<Record<Place, readonly { tape: Tape; gain?: number; pan?: number; first: Range; every: Range }[]>> = {
  danau: [{ tape: "frasa", pan: 0.2, first: [2.4, 3.4], every: [9, 16] }, { tape: "uguisu", gain: 0.65, pan: 0.7, first: [6, 9], every: [12, 24] }],
  malam: [{ tape: "frasa", gain: 0.7, pan: 0.2, first: [2.4, 3.6], every: [11, 19] }, { tape: "lonceng", gain: 0.5, first: [6, 9], every: [36, 52] }],
  sakura: [{ tape: "sakura", first: [0.6, 0.8], every: [80, 120] }],
  kyoto: [{ tape: "lonceng", first: [9, 13], every: [30, 46] }],
  nara: [{ tape: "kayu", pan: 0.4, first: [8, 11], every: [9, 18] }, { tape: "uguisu", gain: 0.5, pan: 0.7, first: [15, 22], every: [24, 40] }],
};

const melodyOf = (place: Place) => (`tiba-${place}` in tapes ? (`tiba-${place}` as Tape) : undefined);
const between = ([least, most]: Range) => least + Math.random() * (most - least);

export type Mixer = ReturnType<typeof createMixer>;

export function createMixer(context: AudioContext, stages: ReadonlyMap<Element, Stage>) {
  const master = new GainNode(context, { gain: 0 });
  master.connect(context.destination);
  // Semua suara tempat lewat sini. Saat pengunjung membaca isi halaman, suaranya menjauh: lebih pelan, dan nada tingginya hilang.
  const distance = new GainNode(context, { gain: 1 });
  const veil = new BiquadFilterNode(context, { type: "lowpass", frequency: 18000, Q: 0.3 });
  veil.connect(distance).connect(master);

  const slide = (param: AudioParam, value: number, seconds: number) => param.setTargetAtTime(value, context.currentTime, seconds);

  // ---------- rekaman ----------

  const shelf = new Map<Tape, { buffer: Promise<AudioBuffer>; used: number; seconds: number }>();
  const load = (tape: Tape) => {
    const known = shelf.get(tape);
    if (known) {
      known.used = context.currentTime;
      return known.buffer;
    }
    const buffer = fetch(`/suara/${tape}.m4a`).then((r) => {
      if (!r.ok) throw new Error(`Suara ${tape}: ${r.status}`);
      return r.arrayBuffer();
    }).then((data) => context.decodeAudioData(data));
    const entry = { buffer, used: context.currentTime, seconds: 0 };
    shelf.set(tape, entry);
    buffer.then((b) => {
      entry.seconds = b.duration;
      // Rekaman yang terbuka memakan banyak memori. Yang paling lama tidak dipakai dilepas; berkasnya masih ada di simpanan browser.
      let total = [...shelf.values()].reduce((sum, e) => sum + e.seconds, 0);
      for (const [old, e] of [...shelf].sort((a, b) => a[1].used - b[1].used)) {
        if (total <= KEEP) break;
        if (e === entry || layers.has(old)) continue;
        shelf.delete(old);
        total -= e.seconds;
      }
      // Sambungannya terputus: jangan diminta terus-menerus.
    }, () => setTimeout(() => shelf.delete(tape), 12000));
    return buffer;
  };
  const quietly = (tape: Tape) => void load(tape).catch(() => {});

  // ---------- putaran ----------

  type Layer = { gain: GainNode; source?: AudioBufferSourceNode; level: number; end?: ReturnType<typeof setTimeout> };
  const layers = new Map<Tape, Layer>();

  const drop = (tape: Tape, layer: Layer) => {
    clearTimeout(layer.end);
    layer.source?.stop();
    layer.gain.disconnect();
    if (layers.get(tape) === layer) layers.delete(tape);
  };

  const raise = (tape: Tape, level: number, seconds: number) => {
    let layer = layers.get(tape);
    if (!layer) {
      if (!level) return;
      const made: Layer = { gain: new GainNode(context, { gain: 0 }), level: 0 };
      layer = made;
      layers.set(tape, made);
      made.gain.connect(veil);
      load(tape).then((buffer) => {
        if (layers.get(tape) !== made) return;
        const length = (tapes[tape] as { loop: number }).loop;
        made.source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart: PAD, loopEnd: PAD + length });
        made.source.connect(made.gain);
        made.source.start(0, PAD + Math.random() * length);
        slide(made.gain.gain, made.level, 0.5);
      }).catch(() => { if (layers.get(tape) === made) drop(tape, made); });
    }
    if (layer.level === level) return;
    layer.level = level;
    clearTimeout(layer.end);
    if (layer.source) slide(layer.gain.gain, level, seconds);
    const gone = layer;
    if (!level) layer.end = setTimeout(() => drop(tape, gone), seconds * 6000);
  };

  // ---------- bunyi sekali ----------

  type Voice = { source: AudioBufferSourceNode; gain: GainNode };
  const voices = new Set<Voice>();
  const lastSlot = new Map<Tape, number>();

  type Way = { gain?: number; pan?: number; /** Detik sebelum mulai. */ after?: number; into?: AudioNode; /** Masih pantas dibunyikan sesudah rekamannya selesai diunduh? */ still?: () => boolean };
  const play = async (tape: Tape, { gain = 1, pan = 0, after = 0, into = veil, still }: Way = {}) => {
    const at = context.currentTime + after;
    const buffer = await load(tape).catch(() => null);
    if (!buffer || !on || still?.() === false) return;
    const info = tapes[tape] as { slot?: number; count?: number };
    let slot = Math.floor(Math.random() * (info.count ?? 1));
    if (info.count && slot === lastSlot.get(tape)) slot = (slot + 1) % info.count;
    lastSlot.set(tape, slot);
    const voice: Voice = { source: new AudioBufferSourceNode(context, { buffer }), gain: new GainNode(context, { gain }) };
    voice.source.connect(voice.gain).connect(new StereoPannerNode(context, { pan: pan * (Math.random() * 2 - 1) })).connect(into);
    voice.source.onended = () => { voice.gain.disconnect(); voices.delete(voice); };
    voices.add(voice);
    if (info.slot) voice.source.start(at, slot * info.slot, info.slot);
    else voice.source.start(at);
  };
  const hush = () => voices.forEach((v) => { slide(v.gain.gain, 0, 0.3); v.source.stop(context.currentTime + 1.8); });

  // ---------- telinga ----------

  let on = false, near = true, clock: ReturnType<typeof setInterval> | undefined, rest: ReturnType<typeof setTimeout> | undefined;
  let here: Stage = { place: "danau" }, since = 0, boarded = -1, greeted = false, rode = false;
  let next: number[] = [];
  /** Perjalanan antarkota: tempat yang ditinggalkan, laju tertinggi sejauh ini, dan apakah keretanya sudah mulai melambat. */
  let left: Place = "danau", peak = 0, slowing = false;
  const sung = new Map<Place, number>();

  /** Tiba di tempat lain. */
  const arrive = (to: Stage, now: number) => {
    if (to.place !== here.place) {
      hush();
      since = now;
      left = here.place;
      peak = 0;
      greeted = rode = slowing = false;
      next = (calls[to.place] ?? []).map((c) => now + between(c.first));
    }
    // Naik dari tepi danau: keretanya datang, berhenti, lalu pintunya menutup suara di luar.
    if (to.inside && !here.inside && to.riding) {
      boarded = now;
      void play("datang");
    }
  };

  const listen = () => {
    const now = context.currentTime;
    let best: Stage | undefined, most = 0;
    for (const [el, stage] of stages) {
      const r = el.getBoundingClientRect();
      const area = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)) * Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
      if (area > most) [best, most] = [stage, area];
    }
    const share = most / (innerWidth * innerHeight), close = share > (near ? 0.16 : 0.24);
    if (close !== near) {
      near = close;
      slide(distance.gain, near ? 1 : 0.42, 0.6);
      slide(veil.frequency, near ? 18000 : 950, 0.45);
    }
    if (near && best) {
      arrive(best, now);
      here = { ...best };
    } else here = { ...here, riding: false, speed: 0 };

    const { place, night, rain, inside, riding = false, speed = 0 } = here;
    const boarding = riding && boarded >= 0;
    if (!riding) boarded = -1;
    rode ||= riding;
    peak = Math.max(peak, speed);
    slowing ||= speed < peak - 0.03;
    const melody = melodyOf(place), there = !riding || slowing;

    // Selama keretanya masih menambah laju, yang terdengar kota yang ditinggalkan. Kota tujuan muncul begitu keretanya melambat.
    const want = new Map<Tape, number>(Object.entries(beds[there || !inside ? place : left]) as [Tape, number][]);
    const scale = (by: number) => want.forEach((level, tape) => want.set(tape, level * by));
    if (melody && there && night) { scale(0.75); want.set("malam", 0.7); }
    if (melody && there && rain) { scale(0.75); want.set("hujan", 0.9); }
    if (inside) {
      scale(boarding ? 0 : (1 - speed) ** 1.4);
      want.set("kabin", boarding ? (now - boarded > 1.2 ? 0.9 : 0) : 0.35 + speed);
      want.set("laju", speed ** 1.4);
      const rate = layers.get("kabin")?.source?.playbackRate;
      if (rate) slide(rate, 0.9 + speed * 0.3, 0.2);
    }
    layers.forEach((_, tape) => { if (!want.has(tape)) raise(tape, 0, 0.4); });
    want.forEach((level, tape) => raise(tape, Math.round(level * 100) / 100, riding && !boarding ? 0.14 : 0.45));

    if (!near || riding) return;
    // Melodi stasiunnya terdengar sekali saat tiba, dan tidak diulang kalau baru saja terdengar.
    if (melody && !greeted && now - since > (rode ? 0.2 : 0.9)) {
      greeted = true;
      if (now - (sung.get(place) ?? -99) > 40) {
        sung.set(place, now);
        void play(melody, { still: () => here.place === place });
      }
    }
    calls[place]?.forEach((c, i) => {
      if (now < (next[i] ??= now + between(c.first))) return;
      next[i] = now + between(c.every);
      void play(c.tape, { gain: c.gain, pan: c.pan, still: () => here.place === place });
    });
    // Suara perhentian berikutnya diambil sesudah yang ini terdengar.
    if (here.next && now - since > 1.5) {
      const ahead = melodyOf(here.next);
      for (const tape of [...(inside ? [] : (["datang", "kabin", "laju"] as const)), ...(Object.keys(beds[here.next]) as Tape[]), ...(ahead ? [ahead] : [])]) quietly(tape);
    }
  };

  const run = () => {
    clearInterval(clock);
    clearTimeout(rest);
    if (on && !document.hidden) {
      void context.resume();
      slide(master.gain, VOLUME, 0.35);
      clock = setInterval(listen, TICK);
      listen();
      return;
    }
    slide(master.gain, 0, 0.09);
    rest = setTimeout(() => {
      if (!on) {
        layers.forEach((layer, tape) => drop(tape, layer));
        voices.forEach((v) => v.source.stop());
      }
      void context.suspend();
    }, 500);
  };
  document.addEventListener("visibilitychange", run);
  // Panggilan masuk di HP menghentikan suara. Sentuhan berikutnya melanjutkannya.
  addEventListener("pointerdown", () => { if (on && context.state !== "running") void context.resume(); }, { passive: true });

  return {
    turn: (value: boolean) => {
      if (on === value) return;
      on = value;
      if (on) {
        void play("nyala", { into: master });
        quietly("cap");
        next = (calls[here.place] ?? []).map((c) => context.currentTime + between(c.first));
        since = context.currentTime;
        greeted = false;
      }
      run();
    },
    stamp: (after: number) => void play("cap", { gain: 0.7, after, into: master }),
  };
}
