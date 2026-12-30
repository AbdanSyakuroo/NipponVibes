import { coverOf, falls, placeOf, type Fall, type PlaceId } from "./places";
import { link, linked, screenShape, type Program } from "./program";
import { fallFragment, fallVertex, sceneFragment, screenVertex } from "./shaders";

/** Nama yang sudah digambar ke tekstur. edges: batas kanan tiap huruf di kanal warnanya, yaitu tengah huruf berikutnya, 0–1 lebar tekstur. */
export type Letters = { texture: WebGLTexture; plane: number[]; edges: number[] };

/** Angin dari kursor: hembusan yang terkumpul, letak kursor di layar (0–1), dan seberapa kuat ia menyibak. */
export type Wind = { x: number; y: number; atX: number; atY: number; stir: number };

/** Peneduh: di sudut bawah layar lebar (0 atau 1), di balik header, dan di bawah layar sempit (tinggi dibagi tinggi layar). */
export type Dim = readonly [corners: number, header: number, low: number];

/** Keadaan satu tempat pada satu gambar. */
export type Shot = {
  id: PlaceId;
  letters: Letters | null;
  /** Tampaknya nama (0–1), dan keadaan tiap huruf: seberapa jauh masih di bawah tempatnya, dan seberapa tampak. */
  ink: number;
  letter: (index: number) => readonly [rise: number, shown: number];
  /** Seberapa tertutup namanya oleh benda di depannya (0–1). */
  behind: number;
  /** Geseran kamera ke kanan dan ke bawah, lalu majunya. */
  shift: readonly [number, number];
  forward: number;
  fall?: Fall;
  /** Pemandangan yang dilewati kereta: seberapa jauh bergeser ke samping, dan sepanjang apa goresannya. Dalam lebar bingkai. */
  slide?: readonly [number, number];
  /** Peneduh untuk teks halaman, lihat lit() di shaders.ts. */
  dim?: Dim;
};

/** Bagian kanvas tempat foto digambar, dalam piksel CSS dari kiri atas. */
export type Frame = { x: number; y: number; width: number; height: number };

type Loaded = { photo: WebGLTexture; maps: WebGLTexture; back: WebGLTexture; width: number; used: number };

const CLEAR: Dim = [0, 0, 0];
const counts: Record<Fall, number> = { daun: 46, sakura: 90, cahaya: 56, hujan: 260, salju: 200 };
const MOST = 10; // huruf per nama
const PIVOT = 0.12;

async function open(url: string) {
  // Sama dengan permintaan <img> di Chrome, jadi foto yang sudah tampil diambil dari cache dan tidak diunduh dua kali.
  const res = await fetch(url, { headers: { accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8" } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;

/** Menggambar foto sebagai ruang. Mengembalikan null kalau perangkat tidak punya WebGL2 yang cukup cepat. */
export function createRenderer() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  const scene = link(gl, screenVertex, sceneFragment, ["corner"]);
  const fall = link(gl, fallVertex, fallFragment, ["corner", "seed"]);
  const compiled = linked(gl, [scene, fall]);
  const at = (program: Program, name: string) => program.at(name);
  const screen = screenShape(gl);

  const flakes = gl.createVertexArray();
  gl.bindVertexArray(flakes);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: 260 * 4 }, () => Math.random()), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");

  const texture = (source: TexImageSource, mipmap = false) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    return t;
  };

  const blank = texture(new ImageData(1, 1));

  const loaded = new Map<PlaceId, Loaded>();
  const loading = new Map<PlaceId, Promise<void>>();
  let clock = 0;

  /** Memuat satu tempat. Kalau memori grafis sudah penuh, tempat yang paling lama tidak dilihat dilepas. */
  const load = (id: PlaceId, photoUrl: string, limit: number) => {
    if (loaded.has(id)) return Promise.resolve();
    let job = loading.get(id);
    if (!job) {
      job = (async () => {
        const [photo, maps, back] = await Promise.all([open(photoUrl), open(`/scenes/${id}.avif`), open(`/scenes/${id}-latar.webp`)]);
        await compiled;
        loaded.set(id, { photo: texture(photo, true), maps: texture(maps), back: texture(back), width: photo.width, used: ++clock });
        [photo, maps, back].forEach((b) => b.close());
        while (loaded.size > limit) {
          const [oldest, old] = [...loaded].filter(([k]) => k !== id).sort((a, b) => a[1].used - b[1].used)[0]!;
          [old.photo, old.maps, old.back].forEach((t) => gl.deleteTexture(t));
          loaded.delete(oldest);
        }
      })().finally(() => loading.delete(id));
      loading.set(id, job);
    }
    return job;
  };

  const place = (key: "A" | "B", shot: Shot, width: number, height: number, density: number) => {
    const set = loaded.get(shot.id)!, p = placeOf(shot.id), unit = key === "A" ? 0 : 4;
    set.used = ++clock;
    const cover = coverOf(shot.id, width, height, 1 + Math.max(0, -shot.forward) * 0.8);
    const u = (name: string) => at(scene, `u${key}.${name}`);
    ([["tPhoto", set.photo], ["tMaps", set.maps], ["tBack", set.back], ["tInk", shot.letters?.texture ?? blank]] as const).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + unit + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(at(scene, name + key), unit + i);
    });
    gl.uniform4f(u("cover"), ...cover);
    gl.uniform4f(u("cam"), shot.shift[0] * cover[0], shot.shift[1] * cover[1], shot.forward, PIVOT);
    gl.uniform4f(u("tune"), ...p.vanish, Math.max(0, Math.log2((set.width * cover[0]) / (width * density)) - 0.35), p.shade ?? 0);
    gl.uniform2f(u("slide"), (shot.slide?.[0] ?? 0) * cover[0], (shot.slide?.[1] ?? 0) * cover[0]);
    const edges = shot.letters?.edges ?? [];
    gl.uniform4f(u("ink"), p.name?.depth ?? 0, shot.letters ? shot.ink : 0, Math.min(MOST, edges.length), shot.behind);
    gl.uniform3fv(at(scene, `uLetters${key}[0]`), Array.from({ length: MOST }, (_, i) => [edges[i] ?? 1, ...shot.letter(i)]).flat());
    gl.uniformMatrix3fv(u("plane"), false, shot.letters?.plane ?? [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    const w = p.water ?? ([0, 0, 0, 0, 0, 0] as const);
    gl.uniform4f(u("water"), w[0], w[1], w[2], w[3]);
    gl.uniform2f(u("shore"), w[4], w[5]);
    return cover;
  };

  const drop = (shot: Shot, cover: readonly number[], alpha: number, time: number, wind: Wind, pixel: number, size: readonly [number, number]) => {
    const kind = shot.fall;
    if (!kind || alpha <= 0) return;
    const u = (name: string) => at(fall, name);
    gl.useProgram(fall.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, loaded.get(shot.id)!.maps);
    gl.uniform1i(u("tMaps"), 0);
    gl.uniform4f(u("uCover"), cover[0]!, cover[1]!, cover[2]!, cover[3]!);
    gl.uniform4f(u("uCam"), shot.shift[0] * cover[0]!, shot.shift[1] * cover[1]!, shot.forward, PIVOT);
    gl.uniform2f(u("uVanish"), ...placeOf(shot.id).vanish);
    gl.uniform2f(u("uSize"), ...size);
    gl.uniform1f(u("uTime"), time);
    gl.uniform1f(u("uKind"), falls.indexOf(kind));
    gl.uniform2f(u("uWind"), wind.x, wind.y);
    gl.uniform2f(u("uPointer"), wind.atX, wind.atY);
    gl.uniform1f(u("uStir"), wind.stir);
    gl.uniform1f(u("uPixel"), pixel);
    gl.uniform1f(u("uAlpha"), alpha);
    gl.uniform3f(u("uDim"), ...(shot.dim ?? CLEAR));
    gl.bindVertexArray(flakes);
    gl.enable(gl.BLEND);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, counts[kind]);
    gl.disable(gl.BLEND);
  };

  /** Menyamakan ukuran kanvas dengan kotaknya. */
  const fit = (width: number, height: number, density: number) => {
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  };

  /** Ukuran dalam piksel CSS; density = piksel kanvas per piksel CSS. mix 0 = tempat pertama, 1 = tempat kedua. */
  const draw = (frame: Frame, density: number, time: number, wind: Wind, first: Shot, second?: Shot, mix = 0) => {
    const { width, height } = frame, size = [width * density, height * density] as const;
    gl.viewport(frame.x * density, canvas.height - (frame.y + height) * density, ...size);
    gl.useProgram(scene.program);
    gl.uniform1f(at(scene, "uAspect"), width / height);
    gl.uniform1f(at(scene, "uTime"), time);
    gl.uniform1f(at(scene, "uMix"), second ? mix : 0);
    gl.uniform3f(at(scene, "uDim"), ...(first.dim ?? CLEAR));
    gl.uniform2f(at(scene, "uGrid"), 1440, 960);
    const a = place("A", first, width, height, density);
    const b = place("B", second ?? first, width, height, density);
    gl.bindVertexArray(screen);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const pixel = Math.min(1, 0.55 + width / 2600) * density;
    drop(first, a, second ? 1 - mix * 2.5 : 1, time, wind, pixel, size);
    if (second) drop(second, b, mix * 2.5 - 1.5, time, wind, pixel, size);
  };

  return { gl, canvas, compiled, fit, load, has: (id: PlaceId) => loaded.has(id), photo: (id: PlaceId) => loaded.get(id)?.photo, draw, texture, forget: (l: Letters | null) => l && gl.deleteTexture(l.texture) };
}
