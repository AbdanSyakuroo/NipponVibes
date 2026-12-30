import { link, linked, screenShape } from "../program";
import type { Frame } from "../renderer";
import { screenVertex } from "./shaders";

// Bagian dalam gerbong: dinding gelap dengan satu jendela besar, dan apa yang lewat di depan jendela itu di antara dua kota.

/** Yang menutupi pemandangan di antara dua kota. Urutannya dipakai shader. */
export const passes = ["terowongan", "kereta", "jembatan", "bambu"] as const;
export type Pass = (typeof passes)[number];

const tools = /* glsl */ `
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 show(vec3 c) { return pow(1.0 - exp(-c * 1.3), vec3(0.4545)); }
float hash(vec2 p) { uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u); return float((q.x ^ q.y) * 1597334673u) / 4294967295.0; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;

/** Dinding kabin. Di jendelanya hanya ada bayangan bingkai dan kilau kaca, jadi pemandangan di baliknya tetap jernih. */
const wallFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
uniform vec2 uSize, uLean;
uniform vec4 uWindow; // tengah xy, setengah ukuran zw, dalam piksel
uniform float uRound, uScale, uLight, uAlpha;
uniform sampler2D tPhoto, tNext;
uniform vec4 uCover, uCoverNext;
uniform float uMix;
out vec4 color;
${tools}
float box(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
/** Cahaya dari pemandangan di dekat titik q pada jendela. */
vec3 outside(vec2 q, float lod) {
  vec2 t = clamp(q / uWindow.zw * 0.5 + 0.5, 0.06, 0.94);
  vec3 a = lin(textureLod(tPhoto, t * uCover.xy + uCover.zw, lod).rgb);
  if (uMix > 0.0) a = mix(a, lin(textureLod(tNext, t * uCoverNext.xy + uCoverNext.zw, lod).rgb), uMix);
  return a * uLight;
}
void main() {
  vec2 q = (vS * uSize - uWindow.xy) / uScale;
  float pixel = fwidth(q.x) + 1e-5, unit = clamp(uSize.y / 800.0, 0.8, 1.4);
  float d = box(q, uWindow.zw, uRound), depth = 13.0 * unit;
  vec2 inner = q - uLean * unit;
  float g = box(inner, uWindow.zw - depth, uRound - depth * 0.8);
  float e = 0.75 * pixel;

  // Kaca
  float deep = -g / unit;
  float edge = 0.42 * exp(-max(deep, 0.0) / 16.0) + 0.16 * exp(-max(deep, 0.0) / 90.0) * smoothstep(0.3, -1.0, inner.y / uWindow.w);
  float slant = (inner.x + inner.y * 0.62 + uLean.x * 14.0) / uWindow.z;
  float glare = smoothstep(0.02, 0.05, abs(fract(slant * 0.72 + 0.12) - 0.5) - 0.41) * 0.035 * smoothstep(1.0, -1.0, inner.y / uWindow.w);
  vec4 pane = vec4(vec3(glare), edge + glare);

  // Dinding: gelap, dan ikut berwarna oleh pemandangan di luar
  float down = clamp(vS.y, 0.0, 1.0), out0 = max(d, 0.0) / unit;
  vec3 wall = mix(vec3(0.0055, 0.0098, 0.0205), vec3(0.002, 0.0048, 0.0118), down);
  // Lampu lorong yang hangat dari atas
  wall += vec3(0.03, 0.017, 0.007) * exp(-down * 9.0) * exp(-pow((vS.x - 0.5) * 1.7, 2.0));
  vec3 near = outside(q, 5.5), broad = outside(q * 0.6, 7.5);
  wall += near * 0.07 * exp(-out0 / 22.0) + broad * (0.034 * exp(-out0 / 110.0) + 0.004);
  // Ambang di bawah jendela memantulkan pemandangan
  vec2 s = vec2(q.x, q.y - uWindow.w - 17.0 * unit);
  float ledge = box(s, vec2(uWindow.z + 4.0 * unit, 3.5 * unit), 3.5 * unit);
  vec3 sill = wall * 1.5 + outside(vec2(q.x, uWindow.w * 0.72), 4.5) * 0.12;
  wall *= 1.0 - 0.45 * smoothstep(26.0, 0.0, s.y / unit) * smoothstep(uWindow.z + 6.0 * unit, uWindow.z - 20.0 * unit, abs(s.x)) * step(0.0, s.y);
  wall = mix(wall, sill, smoothstep(e, -e, ledge));

  // Sisi dalam lubang jendela, lalu bingkai logam tipis
  vec2 face = -normalize(vec2(dFdx(d) / max(pixel, 1e-4), dFdy(d) / max(pixel, 1e-4)) + 1e-5);
  vec3 reveal = wall * 0.9 + outside(q - face * 60.0, 5.0) * mix(0.1, 0.42, smoothstep(0.0, -depth, d));
  float ring = smoothstep(2.4 * unit + e, 2.4 * unit - e, abs(d - 0.6 * unit));
  vec3 metal = vec3(0.6, 0.46, 0.29) * (0.1 + 0.62 * smoothstep(-0.2, 1.0, face.y) + 0.2 * smoothstep(0.2, 1.0, -face.y)) * (0.35 + 0.65 * uLight) + near * 0.07;
  vec3 solid = mix(reveal, wall, smoothstep(-e, e, d));
  solid = mix(solid, metal, ring);
  solid += (hash(gl_FragCoord.xy) - 0.5) * 0.0011;
  // Karet gelap tempat kaca bertemu dinding
  float seal = smoothstep(2.2 * unit + e, 2.2 * unit - e, abs(g));
  solid = mix(solid, vec3(0.0015), seal * step(d, 0.0));

  float hole = smoothstep(e, -e, g + 1.2 * unit);
  vec4 c = mix(vec4(show(solid), 1.0), pane, hole);
  color = c * uAlpha;
}`;

/** Yang lewat di antara dua kota. x dalam lebar jendela dan ikut bergerak; semuanya sudah dikaburkan searah laju. */
const passFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
uniform float uFrom, uTo, uBlur, uKind, uTime, uAspect;
out vec4 color;
${tools}
float hump(float k, float d) { return floor(k) * d + clamp(fract(k) - 0.5 + d * 0.5, 0.0, d); }
/** Deretan pita selebar w tiap jarak p, dirata-ratakan selebar goresannya. */
float rows(float x, float p, float w, float f) { float k = x / p + 0.5, h = max(0.5 * f / p, 1e-4); return (hump(k + h, w / p) - hump(k - h, w / p)) / (2.0 * h); }
float band(float y, float a, float b, float f) { return smoothstep(a - f, a + f, y) * smoothstep(b + f, b - f, y); }

void main() {
  // wide: di jendela tegak, bendanya tetap sebesar di jendela yang memanjang
  float x = vS.x + uTime, y = vS.y, blur = uBlur + 0.004, wide = clamp(uAspect / 1.8, 0.45, 1.2);
  // Seberapa penuh pita ini menutupi jendela
  float a = smoothstep(uFrom - blur * 0.5, uFrom + blur * 0.5, vS.x) * smoothstep(uTo + blur * 0.5, uTo - blur * 0.5, vS.x);
  if (a <= 0.0) discard;
  float in0 = min(vS.x - uFrom, uTo - vS.x);
  vec3 c;
  if (uKind < 0.5) {
    // Terowongan: bibir beton, lalu gelap dengan lampu yang melesat
    c = vec3(0.006, 0.0065, 0.008) * (1.0 + 0.8 * y);
    float lamp = rows(x, 0.9, 0.075, blur);
    c += vec3(1.0, 0.62, 0.27) * (lamp * band(y, 0.235, 0.262, 0.006) * 5.0 + lamp * exp(-pow((y - 0.25) * 5.0, 2.0)) * 0.2 + rows(x, 0.9, 0.34, blur) * 0.012);
    for (int i = 0; i < 4; i++) { float at = 0.5 + float(i) * 0.062; c += vec3(0.02, 0.02, 0.022) * band(y, at, at + 0.012, 0.004); }
    c += vec3(0.03, 0.028, 0.026) * band(y, 0.86, 1.2, 0.02);
    vec3 lip = vec3(0.17, 0.165, 0.16) * (0.75 + 0.35 * rows(x + 0.03, 0.12, 0.09, blur)) * (0.8 + 0.4 * y);
    c = mix(lip, c, smoothstep(0.16, 0.24, in0));
  } else if (uKind < 1.5) {
    // Kereta Yamanote dari arah berlawanan: badan perak dengan pita hijau, dan jendela yang terang
    float w = rows(x, 0.36, 0.27, blur) * band(y, 0.25, 0.53, 0.006), door = rows(x + 0.18, 1.44, 0.2, blur), joint = rows(x, 2.88, 0.05, blur);
    c = mix(vec3(0.62, 0.66, 0.72), vec3(0.2, 0.22, 0.25), smoothstep(0.0, 0.9, y)) * (0.93 + 0.1 * hash(vec2(floor(y * 60.0), 2.0)));
    c += vec3(0.5) * band(y, 0.08, 0.11, 0.02);
    vec3 green = vec3(0.2, 0.56, 0.045);
    c = mix(c, green, max(band(y, 0.575, 0.635, 0.003), band(y, 0.175, 0.195, 0.003)));
    c = mix(c, green * 0.8, door * band(y, 0.2, 0.84, 0.004) * 0.8);
    // Di dalamnya: lampu di atas, lalu bayangan penumpang yang duduk
    vec3 room = mix(vec3(1.9, 1.75, 1.45), vec3(0.75, 0.62, 0.42), smoothstep(0.25, 0.48, y));
    room *= 1.0 - 0.72 * smoothstep(0.39, 0.45, y + 0.035 * noise(vec2(x * 16.0, 2.0))) * (0.55 + 0.45 * rows(x, 0.09, 0.055, blur));
    c = mix(c, room, w);
    c *= 1.0 - 0.8 * joint;
    c = mix(c, vec3(0.012, 0.014, 0.018), smoothstep(0.84, 0.88, y));
  } else if (uKind < 2.5) {
    // Jembatan di atas teluk: gedung di seberang bergeser pelan, rangka bajanya melesat di depan
    float sea = 0.6, far = vS.x * wide + uTime * 0.05;
    c = mix(vec3(0.06, 0.16, 0.3), vec3(0.6, 0.4, 0.28), smoothstep(0.02, sea, y));
    c += vec3(0.75, 0.42, 0.16) * exp(-pow((y - sea) * 8.0, 2.0) - pow((vS.x - 0.62) * 1.7, 2.0));
    float tall = 0.02 + 0.085 * pow(hash(vec2(floor(far * 44.0), 3.0)), 2.0) + 0.035 * hash(vec2(floor(far * 15.0), 5.0));
    c = mix(c, vec3(0.085, 0.11, 0.165), band(y, sea - tall, sea, 0.002) * 0.86);
    vec3 water = mix(vec3(0.36, 0.26, 0.2), vec3(0.008, 0.03, 0.055), smoothstep(sea, 0.95, y)) * (0.72 + 0.5 * hash(vec2(floor(y * 230.0), 1.0)));
    c = mix(c, water, smoothstep(sea - 0.002, sea + 0.002, y));
    float px = x * wide, pb = blur * wide;
    vec3 steel = vec3(0.24, 0.03, 0.018), lit = vec3(0.62, 0.13, 0.06);
    float cross0 = max(rows(px + (y - 0.5) * 0.5, 0.62, 0.075, pb), rows(px - (y - 0.5) * 0.5, 0.62, 0.075, pb));
    c = mix(c, steel * 0.6, cross0);
    c = mix(c, steel, rows(px, 0.62, 0.13, pb));
    c = mix(c, lit, rows(px - 0.045, 0.62, 0.02, pb) * 0.8);
    float rail = max(band(y, 0.885, 0.955, 0.003), band(y, 0.05, 0.1, 0.003));
    c = mix(c, steel * 0.8, rail);
    c = mix(c, lit, max(band(y, 0.885, 0.893, 0.002), band(y, 0.05, 0.056, 0.002)) * 0.7);
    c = mix(steel * 0.8, c, smoothstep(0.0, 0.06, in0));
  } else {
    // Hutan bambu: batang jauh bergeser pelan dan masih terlihat utuh, yang dekat tinggal goresan
    float shine = exp(-pow((vS.x - 0.58) * 1.8, 2.0)) * smoothstep(0.8, 0.0, y);
    c = mix(vec3(0.3, 0.42, 0.1), vec3(0.02, 0.04, 0.012), smoothstep(0.1, 0.95, y)) + vec3(1.3, 1.25, 0.45) * shine;
    for (int i = 0; i < 7; i++) {
      float k = float(i) / 6.0, near = k * k, pace = mix(0.09, 1.2, near), pitch = mix(0.021, 0.46, near), thick = pitch * mix(0.42, 0.15, k);
      float lx = vS.x * wide + uTime * pace + (y - 0.5) * 0.045 * sin(k * 17.0) + k * 3.71, soft = (uBlur * pace * 0.6 + 0.0012 + 0.008 * near) * wide;
      // Dua deret dengan jarak berbeda, supaya batangnya tidak tampak berbaris
      float other = pitch * 1.618, stem = max(rows(lx, pitch, thick, soft), rows(lx + 0.31 * pitch, other, thick * 0.8, soft));
      float edge = max(rows(lx + thick * 0.22, pitch, thick * 0.3, soft), rows(lx + 0.31 * pitch + thick * 0.18, other, thick * 0.26, soft));
      float knot = i < 4 ? band(fract(y * mix(8.0, 4.0, k) + hash(vec2(floor(lx / pitch + 0.5), float(i)))), 0.0, 0.05, 0.02) : 0.0;
      vec3 tone = mix(vec3(0.13, 0.2, 0.05), vec3(0.008, 0.022, 0.004), smoothstep(0.0, 0.8, k)) * (1.15 - 0.85 * y);
      c = mix(c, tone * (1.0 - 0.45 * knot), stem * 0.94);
      c = mix(c, tone * 2.4 + vec3(0.2, 0.23, 0.04) * (1.0 - y) * (0.4 + shine), edge * 0.6);
    }
    // Daun di atas, tanah yang teduh di bawah
    float leaf = noise(vec2((vS.x * wide + uTime * 0.4) * 9.0, y * 13.0)) * 0.6 + noise(vec2((vS.x * wide + uTime * 0.7) * 21.0, y * 27.0)) * 0.4;
    c = mix(c, vec3(0.05, 0.1, 0.018) + vec3(0.2, 0.26, 0.04) * leaf * leaf, smoothstep(0.3, 0.0, y - 0.22 * leaf + 0.06) * 0.82);
    c *= 1.0 - 0.75 * smoothstep(0.66, 1.0, y);
  }
  color = vec4(show(c), 1.0) * a;
}`;

export type WallFrame = {
  width: number;
  height: number;
  window: Frame;
  round: number;
  /** Jendela tampak mengecil saat kamera masih di luar kereta. 1 = duduk di dalam. */
  scale: number;
  light: number;
  lean: readonly [number, number];
  photo: WebGLTexture;
  cover: readonly number[];
  next?: { photo: WebGLTexture; cover: readonly number[]; mix: number };
};

export function createCabin(gl: WebGL2RenderingContext) {
  const wall = link(gl, screenVertex, wallFragment), pass = link(gl, screenVertex, passFragment);
  const compiled = linked(gl, [wall, pass]);
  const screen = screenShape(gl);
  const paint = () => {
    gl.bindVertexArray(screen);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  };

  const drawWall = (f: WallFrame) => {
    const { x, y, width, height } = f.window, { width: w, height: h } = gl.canvas;
    gl.viewport(0, 0, w, h);
    gl.useProgram(wall.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, f.photo);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, f.next?.photo ?? f.photo);
    gl.uniform1i(wall.at("tPhoto"), 0);
    gl.uniform1i(wall.at("tNext"), 1);
    gl.uniform2f(wall.at("uSize"), f.width, f.height);
    gl.uniform2f(wall.at("uLean"), ...f.lean);
    gl.uniform4f(wall.at("uWindow"), x + width / 2, y + height / 2, width / 2, height / 2);
    gl.uniform1f(wall.at("uRound"), f.round);
    gl.uniform1f(wall.at("uScale"), f.scale);
    gl.uniform1f(wall.at("uLight"), f.light);
    gl.uniform1f(wall.at("uAlpha"), 1);
    gl.uniform4fv(wall.at("uCover"), f.cover);
    gl.uniform4fv(wall.at("uCoverNext"), f.next?.cover ?? f.cover);
    gl.uniform1f(wall.at("uMix"), f.next?.mix ?? 0);
    paint();
  };

  /** from dan to: tepi kiri dan kanan yang lewat, 0–1 lebar jendela. moved: jarak yang sudah ditempuh, blur: jarak per gambar. */
  const drawPass = (window: Frame, density: number, kind: Pass, from: number, to: number, moved: number, blur: number) => {
    gl.viewport(window.x * density, gl.canvas.height - (window.y + window.height) * density, window.width * density, window.height * density);
    gl.useProgram(pass.program);
    gl.uniform1f(pass.at("uFrom"), from);
    gl.uniform1f(pass.at("uTo"), to);
    gl.uniform1f(pass.at("uTime"), moved);
    gl.uniform1f(pass.at("uBlur"), blur);
    gl.uniform1f(pass.at("uKind"), passes.indexOf(kind));
    gl.uniform1f(pass.at("uAspect"), window.width / window.height);
    paint();
  };

  return { compiled, drawWall, drawPass };
}
