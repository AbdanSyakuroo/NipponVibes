/** Segitiga selayar penuh. vS = posisi di layar, 0–1 dari kiri atas. */
export const screenVertex = /* glsl */ `#version 300 es
in vec2 corner;
out vec2 vS;
void main() {
  vS = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/**
 * Peneduh di belakang teks halaman dan header, sama bentuknya dengan .shade-bottom dan .shade-top di CSS.
 * Digambar di sini supaya yang meredup hanya fotonya; nama kotanya tetap putih bersih.
 */
const shade = /* glsl */ `
// Layar lebar: sudut bawah x (0 atau 1). Di balik header: tingginya y. Layar sempit: tinggi peneduh bawah z. Tinggi dibagi tinggi layar, 0 = tidak ada.
uniform vec3 uDim;
float lit(vec2 s) {
  vec2 p = vec2(s.x, 1.0 - s.y);
  float text = 0.92 * (1.0 - smoothstep(0.35, 1.0, length(p / vec2(0.62, 0.88))));
  float side = 0.66 * (1.0 - smoothstep(0.2, 1.0, length(vec2(1.0 - p.x, p.y) / vec2(0.34, 0.72))));
  float head = uDim.y > 0.0 ? s.y / uDim.y : 1.0;
  head = head < 0.42 ? 0.72 - 0.16 * max(0.0, head) / 0.42 : 0.56 * max(0.0, 1.0 - (head - 0.42) / 0.58);
  float low = uDim.z > 0.0 ? clamp(1.0 - p.y / uDim.z, 0.0, 1.0) : 0.0;
  low = low < 0.18 ? low / 0.9 : low < 0.46 ? mix(0.2, 0.56, (low - 0.18) / 0.28) : low < 0.8 ? mix(0.56, 0.8, (low - 0.46) / 0.34) : mix(0.8, 0.86, (low - 0.8) / 0.2);
  return mix(1.0, (1.0 - text) * (1.0 - side) * (1.0 - 0.36 * smoothstep(0.4, 0.0, p.y)), uDim.x) * (1.0 - head) * (1.0 - low);
}`;

/**
 * Tiap piksel melacak garis pandangnya sampai menabrak permukaan di peta kedalaman.
 * uCam: geser xy, maju z, poros kedalaman w. Kedalaman 0 = langit, 1 = paling dekat.
 */
export const sceneFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
out vec4 color;

struct Place {
  vec4 cover;   // layar -> foto: skala xy, geser zw
  vec4 cam;     // geser xy, maju z, poros w
  vec4 tune;    // titik hilang xy, mip foto z, redup langit w
  vec4 ink;     // nama: kedalaman x, tampak y, jumlah huruf z, seberapa tertutup benda di depannya w
  vec4 water;   // atas x, bawah y, kiri-kanan atas zw
  vec2 shore;   // kiri-kanan bawah
  mat3 plane;   // foto -> kanvas nama
  vec2 slide;   // geser ke samping x, panjang goresan y
};

uniform float uAspect, uTime, uMix;
uniform vec2 uGrid;
uniform sampler2D tPhotoA, tMapsA, tBackA, tInkA, tPhotoB, tMapsB, tBackB, tInkB;
uniform Place uA, uB;
// Tiap huruf naik sendiri: x = batas kanannya di kanvas nama, y = seberapa jauh ia masih di bawah tempatnya, z = seberapa tampak.
uniform vec3 uLettersA[10], uLettersB[10];

const float FAR = 0.1, NEAR = 0.9;
const int STEPS = 28;
${shade}

// Bilangan bulat, bukan sin(): di sebagian kartu grafis Intel, sin() memberi hasil berbeda untuk titik yang sama.
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
  return float((q.x ^ q.y) * 1597334673u) / 4294967295.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 4; i++) { sum += part * noise(p); p = p * 2.03 + vec2(17.0, 9.0); part *= 0.5; }
  return sum;
}

float within(vec2 t) { vec2 e = step(0.0, t) * step(t, vec2(1.0)); return e.x * e.y; }

vec3 look(sampler2D photo, sampler2D maps, sampler2D back, sampler2D ink, Place k, vec3 letters[10], float speed, out float depth) {
  vec2 p = vS * k.cover.xy + k.cover.zw;
  vec2 out0 = p - k.tune.xy;
  // Letak di foto untuk kedalaman d selalu base + dir * d, jadi pelacakannya cukup di satu garis lurus.
  vec2 base = k.tune.xy + vec2(k.slide.x, 0.0) + out0 * (1.0 - k.cam.z * FAR) - k.cam.xy * k.cam.w;
  vec2 dir = k.cam.xy - out0 * k.cam.z * NEAR;
  float top = k.cam.z > 0.0 ? min(1.0, (1.0 / k.cam.z - FAR) / NEAR - 0.002) : 1.0;

  // Kamera yang nyaris diam hanya menggeser foto beberapa piksel, jadi langkahnya cukup sedikit.
  float reach = length(dir * uGrid);
  int steps = int(clamp(reach * 0.5, 5.0, float(STEPS)));
  float d = top, above = top, len = top / float(steps);
  for (int i = 0; i <= steps; i++) {
    if (textureLod(maps, base + dir * d, 0.0).r >= d) break;
    above = d;
    d -= len;
  }
  float below = max(d, 0.0);
  for (int i = 0; i < 5; i++) {
    float mid = (below + above) * 0.5;
    if (textureLod(maps, base + dir * mid, 0.0).r >= mid) below = mid; else above = mid;
  }
  vec2 uv = base + dir * below;
  vec3 m = textureLod(maps, uv, 0.0).rgb;
  depth = min(below, m.g + 0.02);
  float front = m.b;

  // Celah yang baru terbuka di balik objek: garis pandang menabrak lompatan kedalaman, bukan permukaan.
  float gap = 0.0;
  if (reach > 0.4) {
    vec2 e = dir / reach * 2.6;
    vec3 m1 = textureLod(maps, uv + e, 0.0).rgb, m2 = textureLod(maps, uv - e, 0.0).rgb;
    gap = smoothstep(0.05, 0.12, abs(m1.r - m2.r)) * smoothstep(0.4, 3.0, reach);
    depth = mix(depth, min(m1.g, m2.g), gap);
    front = mix(front, min(m1.b, m2.b), gap);
  }

  // Air beriak
  float row = (uv.y - k.water.x) / max(k.water.y - k.water.x, 1e-4);
  if (row > 0.0 && k.water.y > 0.0) {
    float left = mix(k.water.z, k.shore.x, row), right = mix(k.water.w, k.shore.y, row);
    float wet = smoothstep(0.0, 0.03, uv.x - left) * smoothstep(0.0, 0.03, right - uv.x) * smoothstep(0.0, 0.12, row);
    float wave = sin(uv.y * 210.0 / (0.5 + row) - uTime * 1.7) + 0.6 * sin(uv.y * 90.0 + uv.x * 40.0 + uTime * 1.1);
    uv += vec2(wave * 0.0016, wave * 0.0009) * wet * (0.35 + row);
  }

  float soft = max(0.0, k.tune.z + speed * depth * 5.0);
  vec3 c;
  if (k.slide.y > 0.0008) {
    // Kereta melaju: pemandangan menjadi goresan mendatar, yang dekat lebih panjang
    float line = k.slide.y * (0.45 + 0.8 * depth), start = hash(gl_FragCoord.xy);
    c = vec3(0.0);
    for (int i = 0; i < 10; i++) c += textureLod(photo, uv + vec2(((float(i) + start) / 10.0 - 0.5) * line, 0.0), max(soft, log2(line * 200.0))).rgb;
    c /= 10.0;
    gap = 0.0;
  } else c = textureLod(photo, uv, soft).rgb;
  if (gap > 0.0) c = mix(c, textureLod(back, base + dir * depth, 0.0).rgb, gap);

  c *= 1.0 - k.tune.w * smoothstep(0.62, 0.0, vS.y) * (1.0 - front);
  c = mix(vec3(0.043, 0.086, 0.149), c, lit(vS));

  // Nama kota berdiri di kedalamannya sendiri, di belakang benda yang lebih dekat
  if (k.ink.y > 0.0) {
    vec2 at = k.tune.xy + vec2(k.slide.x, 0.0) + out0 * (1.0 - k.cam.z * (FAR + NEAR * k.ink.x)) + k.cam.xy * (k.ink.x - k.cam.w);
    vec3 q = k.plane * vec3(at, 1.0);
    vec2 t = q.xy / q.z;
    float shown = (1.0 - front * k.ink.w) * k.ink.y;
    // Bayangan lembutnya baru muncul setelah huruf terakhir hampir sampai, supaya tidak terpotong di sela huruf yang masih naik.
    c *= 1.0 - 0.3 * within(t) * textureLod(ink, t, 0.0).g * shown * smoothstep(0.25, 0.0, letters[int(k.ink.z) - 1].y);
    // Huruf ganjil di kanal merah, huruf genap di kanal biru.
    for (int p = 0; p < 2; p++) {
      vec2 now = vec2(0.0);
      for (int i = p; i < int(k.ink.z); i += 2) { now = letters[i].yz; if (t.x < letters[i].x) break; }
      vec2 u = vec2(t.x, t.y - now.x), letter = textureLod(ink, u, 0.0).rb;
      c = mix(c, vec3(1.0), within(u) * (p == 0 ? letter.x : letter.y) * shown * now.y);
    }
  }

  return c;
}

void main() {
  float a, b;
  vec3 c = look(tPhotoA, tMapsA, tBackA, tInkA, uA, uLettersA, uMix, a);
  if (uMix > 0.001) {
    vec3 next = look(tPhotoB, tMapsB, tBackB, tInkB, uB, uLettersB, 0.0, b);
    // Yang jauh terbuka lebih dulu, yang dekat lewat paling akhir: seperti berjalan masuk.
    float n = clouds(vS * vec2(uAspect, 1.0) * 3.0);
    c = mix(c, next, smoothstep(0.0, 0.2, uMix * 1.44 - a * 0.92 - n * 0.3 * (1.0 - a)));
  }
  color = vec4(c, 1.0);
}`;

/** Daun, kelopak, hujan, salju, dan bintik cahaya. Ikut tertutup benda yang lebih dekat. */
export const fallVertex = /* glsl */ `#version 300 es
in vec2 corner;
in vec4 seed;
uniform vec4 uCover, uCam;
uniform vec2 uVanish, uSize;
uniform float uTime, uKind, uPixel, uStir;
// Angin dari gerakan kursor, dan letak kursornya di layar.
uniform vec2 uWind, uPointer;
out vec2 vQ, vUv;
out float vDepth, vSeed, vSoft, vLit;
${shade}

void main() {
  float d = 0.12 + seed.z * 1.0;
  vec2 speed = uKind < 1.5 ? vec2(0.05, 0.075) : uKind < 2.5 ? vec2(-0.012, -0.012) : uKind < 3.5 ? vec2(0.1, 1.5) : vec2(0.02, 0.07);
  float t = uTime * (0.45 + d * 0.75);
  vec2 s = fract(seed.xy + speed * t + uWind * (0.35 + d)) * 1.3 - 0.15;
  float sway = uKind < 2.5 || uKind > 3.5 ? sin(uTime * (0.5 + seed.w) + seed.w * 40.0) : 0.0;
  s.x += sway * 0.02;
  // Yang dekat dengan kursor tersibak ke pinggir
  vec2 away0 = (s - uPointer) * vec2(uSize.x / uSize.y, 1.0);
  float near = exp(-dot(away0, away0) * 22.0) * uStir;
  s += normalize(away0 + 1e-4) * near * 0.09 * (0.4 + d);

  vec2 p = s * uCover.xy + uCover.zw;
  vec2 away = p - uVanish;
  float shrink = 1.0 - uCam.z * (0.1 + 0.9 * d);
  p = uVanish + away / max(shrink, 0.12) - uCam.xy * (d - uCam.w);
  s = (p - uCover.zw) / uCover.xy;

  float spin = uTime * (0.6 + seed.w * 1.6) + seed.w * 60.0 + (uWind.x + near) * 5.0;
  vec2 q = corner;
  float base = uKind < 0.5 ? 26.0 : uKind < 1.5 ? 15.0 : uKind < 2.5 ? 16.0 : uKind < 3.5 ? 30.0 : 9.0;
  float px = base * (0.25 + d * d * 1.25) * uPixel;
  if (uKind < 1.5) {
    q *= vec2(cos(spin * 1.3) * 0.75 + 0.2, 1.0);
    float a = spin * 0.7;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  } else if (uKind > 2.5 && uKind < 3.5) q = vec2(q.x * 0.05 - q.y * 0.066, q.y);

  vQ = corner;
  vUv = uCover.zw + s * uCover.xy;
  // Permukaan di kedalaman d yang terlihat di titik ini
  vUv = uVanish + (vUv - uVanish) * shrink + uCam.xy * (d - uCam.w);
  vDepth = d;
  vSeed = seed.w;
  vSoft = smoothstep(0.75, 1.12, d);
  vLit = lit(s);
  vec2 clip = vec2(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0) + q * px / uSize * vec2(2.0, 2.0);
  gl_Position = vec4(clip, 0.0, shrink < 0.1 ? 0.0 : 1.0);
}`;

export const fallFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vQ, vUv;
in float vDepth, vSeed, vSoft, vLit;
uniform sampler2D tMaps;
uniform float uKind, uAlpha, uTime;
out vec4 color;

void main() {
  float blur = 0.08 + vSoft * 0.5, r = length(vQ), a = 0.0;
  vec3 c = vec3(1.0);
  if (uKind < 0.5) {
    // Daun maple: lima jari dari gelombang di sekeliling lingkaran
    float th = atan(vQ.x, vQ.y);
    float edge = 0.34 + 0.4 * pow(abs(cos(th * 2.5)), 1.6) * (0.75 + 0.25 * cos(th)) + 0.05 * cos(th * 15.0);
    a = smoothstep(blur, -blur, r - edge);
    c = mix(vec3(0.78, 0.13, 0.06), vec3(0.95, 0.42, 0.1), vSeed) * (0.75 + 0.35 * vQ.y);
  } else if (uKind < 1.5) {
    // Kelopak sakura, sedikit berlekuk di ujungnya
    vec2 q = vQ * vec2(1.5, 1.0);
    q.y += 0.18 * smoothstep(0.35, 0.0, abs(q.x)) * step(0.0, q.y);
    a = smoothstep(blur, -blur, length(q) - 0.75);
    c = mix(vec3(1.0, 0.8, 0.84), vec3(1.0, 0.94, 0.95), vSeed) * (0.86 + 0.16 * vQ.y);
  } else if (uKind < 2.5) {
    a = exp(-r * r * 5.0) * (0.45 + 0.55 * sin(uTime * (0.7 + vSeed) + vSeed * 50.0));
    c = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.93, 0.8), vSeed);
  } else if (uKind < 3.5) {
    a = smoothstep(1.0, 0.3, abs(vQ.x)) * smoothstep(1.0, 0.4, abs(vQ.y)) * 0.38;
    c = vec3(0.86, 0.92, 1.0);
  } else a = smoothstep(1.0, 0.25 - vSoft * 0.25, r) * 0.92;

  // Ada benda yang lebih dekat di sini? Partikelnya lewat di belakangnya.
  a *= 1.0 - smoothstep(vDepth - 0.02, vDepth + 0.02, textureLod(tMaps, vUv, 0.0).g);
  a *= uAlpha * (1.0 - vSoft * 0.45);
  color = vec4(c * a * vLit, a);
}`;
