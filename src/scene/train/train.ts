import { coverOf } from "../places";
import { link, linked, screenShape } from "../program";
import { CAR, GAP, HEAD, headCar, middleCar, type Mesh } from "./body";
import { bodyFragment, bodyVertex, deckFragment, deckVertex, glowFragment, layFragment, screenVertex } from "./shaders";
import { at, pose, project, range, type Lens } from "./track";

/** Lensa foto danau: garis airnya di 0,637 tinggi foto. */
const LAKE: Lens = { center: 0.5, horizon: 0.635, focal: 0.829, aspect: 16 / 9 };
const EYE = 3.2; // tinggi mata di atas air
const CARS = 8;

/** Panjang seluruh rangkaian, dari hidung ke hidung. */
export const LENGTH = HEAD * 2 + CAR * (CARS - 2) + GAP * (CARS - 1);

/** Rangkaian: jarak tengah tiap gerbong dari hidung paling depan. */
const cars = Array.from({ length: CARS }, (_, i) => {
  const head = i === 0 || i === CARS - 1;
  return { head, back: i === CARS - 1, length: head ? HEAD : CAR, at: i === 0 ? HEAD / 2 : i === CARS - 1 ? LENGTH - HEAD / 2 : HEAD + GAP + CAR / 2 + (i - 1) * (CAR + GAP) };
});

/** Jembatan ramping di atas air: lantai, dinding tepi, dan tiang tiap 12 meter. */
function deck(): Mesh {
  const data: number[] = [], index: number[] = [];
  /** Tiap titik: letak (3), jarak ke samping dari tengah rel, arah permukaan (3), letak di sepanjang jalur. */
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], from: number, to: number) => {
    const start = data.length / 8;
    [a, b, c, d].forEach((p, i) => data.push(...p, ...n, i === 0 || i === 3 ? from : to));
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  // Penampang: jarak ke samping dan tinggi, searah jarum jam.
  const shape = [[-2.3, 1.42], [-2.3, 0.92], [-1.1, 0.6], [1.1, 0.6], [2.3, 0.92], [2.3, 1.42], [2.12, 1.42], [2.12, 1.2], [-2.12, 1.2], [-2.12, 1.42]] as const;
  const ends = Array.from({ length: (range.end - range.start) / 4 + 1 }, (_, i) => {
    const s = range.start + i * 4, p = at(s), q = at(s + 1), long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return { s, p, side: [(q[1] - p[1]) / long, -(q[0] - p[0]) / long] as const };
  });
  for (let i = 1; i < ends.length; i++) {
    const a = ends[i - 1]!, b = ends[i]!;
    shape.forEach((from, k) => {
      const to = shape[(k + 1) % shape.length]!, dy = to[1] - from[1], ds = to[0] - from[0], long = Math.hypot(dy, ds);
      const spot = (e: typeof a, [s, y]: readonly [number, number]) => [e.p[0] + e.side[0] * s, y, e.p[1] + e.side[1] * s, s];
      quad(spot(a, from), spot(b, from), spot(b, to), spot(a, to), [(a.side[0] * dy) / long, -ds / long, (a.side[1] * dy) / long], a.s, b.s);
    });
  }
  for (let s = range.start + 6; s < range.end; s += 12) {
    const p = at(s), round = 14, foot = (u: readonly [number, number], y: number) => [p[0] + u[0] * 0.55, y, p[1] + u[1] * 0.55, 0];
    const ring = Array.from({ length: round + 1 }, (_, k) => [Math.cos((k / round) * Math.PI * 2), Math.sin((k / round) * Math.PI * 2)] as const);
    for (let k = 0; k < round; k++) {
      const u = ring[k]!, v = ring[k + 1]!, m = [(u[0] + v[0]) / 2, 0, (u[1] + v[1]) / 2];
      quad(foot(u, -0.4), foot(v, -0.4), foot(v, 0.7), foot(u, 0.7), m, s, s);
    }
  }
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

export type LakeFrame = {
  width: number;
  height: number;
  /** Letak hidung kereta di jalur, dan lajunya dalam meter per detik. */
  front: number;
  speed?: number;
  time: number;
  photo: WebGLTexture;
  /** Nama merek di badan gerbong depan. */
  mark: WebGLTexture;
  /** Geseran kamera ke kanan dan ke bawah, sama dengan geseran fotonya. */
  look: readonly [number, number];
};

/** Letak hidung saat jendela tengah gerbong ketiga tepat di depan kamera. */
export const STOP = cars[2]!.at;
const SILL = 2.2; // tinggi tengah jendela dari rel
const LONG = 1.35; // panjang fokus dalam tinggi layar

export type NearFrame = {
  width: number;
  height: number;
  /** Jarak hidung ke kanan dari tengah layar, dan jarak kamera ke kaca jendela, dalam meter. */
  front: number;
  distance: number;
  blur: number;
  /** Titik di layar yang dituju kamera, 0–1. */
  center: readonly [number, number];
  /** Seberapa bening kaca jendela tengah. */
  open: number;
  photo: WebGLTexture;
  mark: WebGLTexture;
};

/** Nama merek untuk ditempel di badan kereta. */
export function brand(font: string) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!;
  Object.assign(canvas, { width: 1100, height: 160 });
  Object.assign(g, { font: `600 132px ${font}`, textBaseline: "middle", letterSpacing: "-2px" });
  g.fillText("NipponVibes", 8, 84, 1084);
  return canvas;
}

export function createTrain(gl: WebGL2RenderingContext) {
  const body = link(gl, bodyVertex, bodyFragment), way = link(gl, deckVertex, deckFragment);
  const lay = link(gl, screenVertex, layFragment), glow = link(gl, screenVertex, glowFragment);
  const compiled = linked(gl, [body, way, lay, glow]);

  const mesh = ({ data, index }: Mesh, along = false) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const parts = along ? [4, 3, 1] : [4, 3], stride = parts.reduce((a, b) => a + b) * 4;
    parts.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, parts.slice(0, i).reduce((a, b) => a + b, 0) * 4);
    });
    gl.bindVertexArray(null);
    return { array, count: index.length };
  };
  const head = mesh(headCar()), middle = mesh(middleCar()), bridge = mesh(deck(), true);

  const screen = screenShape(gl);

  // Kereta digambar ke kanvasnya sendiri dengan tepi yang dihaluskan, lalu ditempel di atas foto.
  type Layer = { width: number; height: number; draw: WebGLFramebuffer; read: WebGLFramebuffer; texture: WebGLTexture; buffers: WebGLRenderbuffer[] };
  const layers: (Layer | undefined)[] = [];
  const layer = (slot: number, width: number, height: number, samples: number): Layer => {
    const old = layers[slot];
    if (old?.width === width && old.height === height) return old;
    drop(old);
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const store = (format: number) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
      return buffer;
    };
    const read = gl.createFramebuffer(), draw = samples ? gl.createFramebuffer() : read, buffers: WebGLRenderbuffer[] = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, read);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, draw);
    if (samples) {
      buffers.push(store(gl.RGBA8));
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, buffers[0]!);
    }
    const depth = store(gl.DEPTH_COMPONENT24);
    buffers.push(depth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    return (layers[slot] = { width, height, draw, read, texture, buffers });
  };
  function drop(old?: Layer) {
    if (!old) return;
    old.buffers.forEach((b) => gl.deleteRenderbuffer(b));
    new Set([old.draw, old.read]).forEach((f) => gl.deleteFramebuffer(f));
    gl.deleteTexture(old.texture);
  }

  const begin = (to: Layer) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.draw);
    gl.viewport(0, 0, to.width, to.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
  };
  const finish = (to: Layer) => {
    gl.disable(gl.DEPTH_TEST);
    if (to.draw === to.read) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to.draw);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.read);
    gl.blitFramebuffer(0, 0, to.width, to.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  };

  /** Satu gerbong dengan bahan yang sudah disiapkan. */
  const car = (c: (typeof cars)[number], model: Float32Array, open = 0) => {
    const shape = c.head ? head : middle;
    gl.uniformMatrix4fv(body.at("uModel"), false, model);
    gl.uniform1f(body.at("uHead"), c.head ? 1 : 0);
    gl.uniform1f(body.at("uTail"), c.back ? 1 : 0);
    gl.uniform1f(body.at("uOpen"), open);
    gl.bindVertexArray(shape.array);
    gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
  };
  const textures = (photo: WebGLTexture, mark: WebGLTexture) => [mark, photo].forEach((t, i) => {
    gl.activeTexture(gl.TEXTURE1 - i);
    gl.bindTexture(gl.TEXTURE_2D, t);
  });

  /** Mengisi satu kanvas dengan jembatan dan seluruh gerbong. */
  const fill = (to: Layer, screenMatrix: Float32Array, eye: readonly number[], mirror: number, f: LakeFrame) => {
    begin(to);
    for (const p of [way, body]) {
      gl.useProgram(p.program);
      gl.uniformMatrix4fv(p.at("uScreen"), false, screenMatrix);
      gl.uniform1f(p.at("uMirror"), mirror);
      gl.uniform3f(p.at("uEye"), eye[0]!, eye[1]! * mirror, eye[2]!);
      gl.uniform1i(p.at("tPhoto"), 0);
      gl.uniform1f(p.at("uHorizon"), LAKE.horizon);
      if (p === way) {
        gl.uniform2f(p.at("uTrain"), f.front - LENGTH, f.front);
        gl.bindVertexArray(bridge.array);
        gl.drawElements(gl.TRIANGLES, bridge.count, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.uniform1i(body.at("tMark"), 1);
    gl.uniform1f(body.at("uFill"), 1);
    gl.uniform1f(body.at("uBlur"), (f.speed ?? 0) / 260);
    for (const c of cars) {
      const s = f.front - c.at;
      if (s > range.start + c.length / 2 && s < range.end - c.length / 2) car(c, pose(s, c.length, c.back));
    }
    finish(to);
  };

  /** Menempelkan kereta di atas danau yang sudah digambar di kanvas utama. */
  const lake = (f: LakeFrame) => {
    const { width: w, height: h } = gl.canvas, cover = coverOf("fuji-danau", f.width, f.height);
    const camera = { x: f.look[0] * 14, y: EYE - f.look[1] * 6, z: 0, yaw: 0 }, eye = [camera.x, camera.y, camera.z];
    const matrix = project(camera, LAKE, cover);
    gl.activeTexture(gl.TEXTURE0);
    const front = layer(0, w, h, 4), under = layer(1, Math.ceil(w / 2), Math.ceil(h / 2), 0);
    textures(f.photo, f.mark);
    fill(under, matrix, eye, -1, f);
    fill(front, matrix, eye, 1, f);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(lay.program);
    gl.uniform1i(lay.at("tLayer"), 0);
    gl.uniform1f(lay.at("uShore"), (LAKE.horizon + 0.002 - cover[3]) / cover[1]);
    gl.uniform1f(lay.at("uTime"), f.time);
    gl.uniform1f(lay.at("uAspect"), f.width / f.height);
    gl.bindVertexArray(screen);
    gl.enable(gl.BLEND);
    for (const [water, from] of [[1, under], [0, front]] as const) {
      gl.uniform1f(lay.at("uWater"), water);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // Pendar lampu depan dan pantulannya di air, hanya kalau hidungnya menghadap kamera
    const model = pose(f.front - HEAD / 2, HEAD);
    gl.useProgram(glow.program);
    gl.uniform1f(glow.at("uAspect"), f.width / f.height);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (f.front < range.end - HEAD) for (const z of [-0.78, 0.78]) for (const flip of [1, -1]) {
      const p = [0, 1, 2].map((k) => model[k]! * 10.3 + model[4 + k]! * 1.92 + model[8 + k]! * z + model[12 + k]!) as [number, number, number];
      const clip = [0, 1, 3].map((k) => matrix[k]! * p[0] + matrix[4 + k]! * p[1] * flip + matrix[8 + k]! * p[2] + matrix[12 + k]!) as [number, number, number];
      if (clip[2] < 1) continue;
      const away = Math.hypot(camera.x - p[0], camera.z - p[2]), facing = (model[0]! * (camera.x - p[0]) + model[2]! * (camera.z - p[2])) / away - Math.sign(z) * 0.12;
      const size = Math.min(0.5, 7 / clip[2]) * Math.min(1, f.width / f.height), power = Math.max(0, facing - 0.55) * 1.6 * (flip > 0 ? 1 : 0.35);
      if (power <= 0) continue;
      gl.uniform4f(glow.at("uSpot"), clip[0] / clip[2] / 2 + 0.5, 0.5 - clip[1] / clip[2] / 2, size, power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);
  };

  /** Kereta yang datang tepat di depan kamera, dilihat lurus dari samping. */
  const near = (f: NearFrame) => {
    const { width: w, height: h } = gl.canvas, to = layer(0, w, h, 4), aspect = f.width / f.height;
    const matrix = project({ x: 0, y: SILL, z: 0, yaw: 0 }, { center: f.center[0], horizon: f.center[1], focal: LONG / aspect, aspect }, [1, 1, 0, 0]);
    textures(f.photo, f.mark);
    begin(to);
    gl.useProgram(body.program);
    gl.uniformMatrix4fv(body.at("uScreen"), false, matrix);
    gl.uniform1f(body.at("uMirror"), 1);
    gl.uniform3f(body.at("uEye"), 0, SILL, 0);
    gl.uniform1i(body.at("tPhoto"), 0);
    gl.uniform1i(body.at("tMark"), 1);
    gl.uniform1f(body.at("uHorizon"), LAKE.horizon);
    gl.uniform1f(body.at("uFill"), 1.45); // sisi yang menghadap kamera membelakangi fajar, jadi dicerahkan
    gl.uniform1f(body.at("uBlur"), f.blur);
    const seen = (f.distance + 4) / LONG * aspect;
    for (const c of cars) {
      const x = f.front - c.at, way = c.back ? -1 : 1;
      if (Math.abs(x) < c.length / 2 + seen) car(c, new Float32Array([way, 0, 0, 0, 0, 1, 0, 0, 0, 0, way, 0, x, 0, f.distance + 1.68, 1]), c === cars[2] ? f.open : 0);
    }
    finish(to);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(lay.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, to.texture);
    gl.uniform1i(lay.at("tLayer"), 0);
    gl.uniform1f(lay.at("uWater"), 0);
    gl.bindVertexArray(screen);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  };

  /** Melepas kanvas kereta saat danaunya tidak lagi terlihat. */
  const rest = () => {
    layers.forEach(drop);
    layers.length = 0;
  };

  return { compiled, lake, near, rest };
}
