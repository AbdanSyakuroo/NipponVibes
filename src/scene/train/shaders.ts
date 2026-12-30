const light = /* glsl */ `
uniform sampler2D tPhoto;
uniform float uHorizon;
const vec3 SUN = vec3(-0.918, 0.2, -0.342);
const vec3 SUNLIGHT = vec3(1.0, 0.6, 0.36);

vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 show(vec3 c) { return pow(1.0 - exp(-c * 1.3), vec3(0.4545)); }

/** Yang terlihat ke arah r: langit di atas cakrawala, danau di bawahnya. Warnanya diambil dari foto itu sendiri. */
vec3 air(vec3 r, float lod) {
  float u = 0.5 + 0.47 * atan(r.x, abs(r.z) + 1e-3) / 1.5708, up = pow(abs(r.y), 0.75);
  float v = r.y > 0.0 ? uHorizon - 0.03 - (uHorizon - 0.06) * up : uHorizon + 0.04 + (0.93 - uHorizon) * up;
  return lin(textureLod(tPhoto, vec2(u, v), lod).rgb);
}
/** Cahaya sekeliling yang jatuh ke permukaan menghadap n. */
vec3 around(vec3 n) {
  vec3 sky = lin(textureLod(tPhoto, vec2(0.7, 0.22), 7.0).rgb), low = lin(textureLod(tPhoto, vec2(0.72, 0.86), 7.0).rgb), glow = lin(textureLod(tPhoto, vec2(0.25, 0.5), 7.0).rgb);
  return mix(low * 0.6, sky * 1.1, smoothstep(-0.7, 0.9, n.y)) + glow * 0.22 * (1.0 - abs(n.y)) * (0.6 - 0.4 * n.x);
}`;

export const bodyVertex = /* glsl */ `#version 300 es
layout(location = 0) in vec4 point;
layout(location = 1) in vec3 normal;
uniform mat4 uScreen, uModel;
uniform float uMirror;
out vec3 vP, vN, vW, vL;
out float vH;
void main() {
  vec4 w = uModel * vec4(point.xyz, 1.0);
  vP = point.xyz;
  vH = point.w;
  vL = normal;
  vN = mat3(uModel) * normal;
  vW = w.xyz;
  gl_Position = uScreen * vec4(w.x, w.y * uMirror, w.z, 1.0);
}`;

/** Cat putih mengilap, garis merah, dan jendela besar yang memperlihatkan kabinnya. */
export const bodyFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 vP, vN, vW, vL;
in float vH;
uniform vec3 uEye;
uniform mat4 uModel;
uniform float uHead, uBlur, uTail, uOpen, uFill;
uniform sampler2D tMark;
out vec4 color;
${light}

/** Bagian piksel (selebar f) yang tertutup antara a dan b. */
float cover(float x, float a, float b, float f) { return clamp((min(x + f * 0.5, b) - max(x - f * 0.5, a)) / f, 0.0, 1.0); }
/** Deretan kotak selebar w tiap jarak p, dirata-ratakan selebar jejak pikselnya: di kejauhan menyatu, tidak berkedip. */
float train(float k, float d) { return floor(k) * d + clamp(fract(k) - 0.5 + d * 0.5, 0.0, d); }
float rows(float x, float p, float w, float f) { float k = x / p + 0.5, h = max(0.5 * f / p, 1e-4); return (train(k + h, w / p) - train(k - h, w / p)) / (2.0 * h); }
float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float soft(float d, float f) { return 1.0 - smoothstep(-0.7, 0.7, d / f); }

const float PITCH = 2.05;

/** Kabin di balik kaca: lampu di langit-langit, deretan kursi, dan jendela di sisi seberang. */
vec3 cabin(vec3 p, vec3 d, vec3 behind, float far) {
  vec3 mean = vec3(0.8, 0.4, 0.13);
  if (far > 0.98) return mean;
  float side = sign(p.z), reach = max(abs(d.z), 0.12);
  vec3 seat = p + d * (0.55 / reach), wall = p + d * (3.1 / reach);
  vec3 c = mix(vec3(0.4, 0.17, 0.05), vec3(1.25, 0.66, 0.23), smoothstep(1.4, 2.9, wall.y));
  float view = soft(box(vec2(mod(wall.x + PITCH * 0.5, PITCH) - PITCH * 0.5, wall.y - 2.2), vec2(0.81, 0.42), 0.17), 0.06);
  c = mix(c, behind * 0.8, view * 0.85);
  if (wall.y > 2.95) {
    vec3 top = p + d * ((2.95 - p.y) / max(d.y, 1e-3));
    c = mix(vec3(1.1, 0.62, 0.25), vec3(3.4, 2.5, 1.5), smoothstep(0.36, 0.24, abs(top.z)));
  }
  // Sandaran kursi dengan alas kepala putih, seperti di Shinkansen
  vec2 q = vec2(mod(seat.x, 1.025) - 0.5125, seat.y);
  c = mix(c, vec3(0.05, 0.016, 0.02) * (0.6 + smoothstep(1.4, 2.2, q.y)), soft(box(q - vec2(0.0, 1.5), vec2(0.24, 0.64), 0.12), 0.025));
  c = mix(c, vec3(0.62, 0.5, 0.36), soft(box(q - vec2(0.0, 1.99), vec2(0.2, 0.13), 0.06), 0.02));
  return mix(c, mean, far);
}

void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vW);
  if (dot(n, v) < 0.0) n = -n;
  float fx = length(vec2(dFdx(vP.x), dFdy(vP.x))) + 1e-4, fy = length(vec2(dFdx(vP.y), dFdy(vP.y))) + 1e-4, fh = fwidth(vH) + 1e-5;
  float gx = fx + uBlur, f1 = max(fx, fy);
  bool head = uHead > 0.5;
  float inner = head ? step(-13.49, vP.x) : step(abs(vP.x), 9.99);
  float side = smoothstep(0.45, 0.8, abs(normalize(vL).z));

  // Jendela
  float first = head ? -5.8 : 0.0, many = head ? 2.0 : 3.0;
  float x = vP.x - first, near = x - PITCH * clamp(round(x / PITCH), -many, many);
  float shape = box(vec2(near, vP.y - 2.2), vec2(0.81, 0.42), 0.17);
  float wide = rows(x, PITCH, 1.62, gx) * cover(x, -(many + 0.5) * PITCH, (many + 0.5) * PITCH, gx) * cover(vP.y, 1.78, 2.62, fy);
  float glass = mix(soft(shape, f1), wide, smoothstep(0.08, 0.22, gx)) * side;
  float close = 1.0 - smoothstep(0.05, 0.14, gx);
  float rim = (1.0 - smoothstep(0.0, 1.0, abs(shape - 0.028) / max(0.022, fx))) * side * close;

  // Pintu
  float gate = head ? vP.x + 12.05 : abs(vP.x) - 8.62;
  float leaf = box(vec2(gate, vP.y - 1.86), vec2(0.5, 1.08), 0.1);
  float seam = (1.0 - smoothstep(0.0, 1.0, abs(leaf) / max(0.014, fx))) * side * close * 0.7;
  float pane = mix(soft(box(vec2(gate, vP.y - 2.3), vec2(0.22, 0.4), 0.1), f1), cover(gate, -0.22, 0.22, gx) * cover(vP.y, 1.9, 2.7, fy), smoothstep(0.08, 0.22, gx)) * side;
  glass = max(glass, pane);

  // Kaca kokpit dan lampu di atas hidung
  float lamp = 0.0, core = 0.0, visor = 0.0;
  if (head && vP.x > 1.0 && vL.y > -0.1) {
    vec2 c = vec2((vP.x - 7.15) / 1.95, vP.z / (0.86 - 0.1 * (vP.x - 7.15)));
    float hood = pow(pow(abs(c.x), 2.6) + pow(abs(c.y), 2.6), 1.0 / 2.6) - 1.0, f = max(fwidth(hood), 1e-4);
    visor = (1.0 - smoothstep(-f, f, hood)) * smoothstep(0.55, 0.62, vH);
    visor *= 1.0 - 0.35 * soft(abs(abs(vP.z) - 0.27) - 0.014, max(fwidth(vP.z), 0.004)) * step(vP.x, 8.6);
    glass = max(glass, visor);
    // Lampu mengikuti lengkung hidung: makin ke depan makin ke tengah
    float k = vP.x - 10.2, slope = 0.8 - 0.13 * k - 0.06 * k * k;
    vec2 l = vec2(k / 0.95, (abs(vP.z) - slope) / max(0.02, 0.085 - 0.03 * k));
    float e = length(l) - 1.0;
    lamp = 1.0 - smoothstep(-1.0, 1.0, e / max(fwidth(e), 1e-3));
    core = lamp * (1.0 - smoothstep(0.3, 0.62, length(l * vec2(1.15, 1.0) + vec2(0.05, 0.1))));
  }

  vec3 paint = vec3(0.76, 0.76, 0.77);
  if (head) {
    vec2 m = vec2((vP.x - 0.35) / 4.4, (2.52 - vP.y) / 0.64);
    if (uTail > 0.5) m.x = 1.0 - m.x;
    if (all(greaterThan(m, vec2(0.0))) && all(lessThan(m, vec2(1.0)))) paint = mix(paint, vec3(0.016, 0.03, 0.06), texture(tMark, m).a * side);
  }
  paint = mix(paint, vec3(0.56, 0.008, 0.026), cover(vH, 0.312, 0.35, fh));
  float skirt = smoothstep(0.165 + fh, 0.165 - fh, vH);
  paint = mix(paint, vec3(0.05, 0.055, 0.065), skirt);
  paint *= 1.0 - 0.8 * max(rim, seam);
  if (inner < 0.5) paint = vec3(0.13, 0.135, 0.15) * (0.75 + 0.25 * sin(vP.x * 90.0));

  // Kolong kereta lebih gelap
  float shade = mix(0.3, 1.0, smoothstep(0.0, 0.42, vH)) * mix(0.25, 1.0, inner);
  vec3 r = reflect(-v, n);
  float facing = max(dot(n, v), 0.0), graze = pow(1.0 - facing, 5.0);
  vec3 c = paint * (around(n) * 1.35 * shade + SUNLIGHT * 0.5 * smoothstep(0.0, 0.9, dot(n, SUN)) * smoothstep(0.0, 0.34, vH));
  c += air(r, 2.6) * (0.1 + 0.6 * graze) * shade * inner;
  // Kilau fajar yang memanjang di lengkung atap
  c += SUNLIGHT * pow(max(dot(n, normalize(SUN + v)), 0.0), 60.0) * 0.4 * inner * (1.0 - skirt);

  if (glass > 0.0) {
    vec3 into = normalize(transpose(mat3(uModel)) * -v);
    vec3 room = visor > 0.5 ? vec3(0.012, 0.014, 0.02) : cabin(vP, into, air(-v, 3.0), smoothstep(0.03, 0.12, gx));
    float mirror = 0.06 + 0.7 * graze;
    c = mix(c, room * (1.0 - mirror) + air(r, 1.6) * mirror * 1.2, glass);
  }
  c = mix(c, vec3(0.02) + air(r, 2.0) * 0.25, lamp);
  c = mix(c, uTail > 0.5 ? vec3(2.4, 0.04, 0.03) : vec3(5.0, 4.7, 4.1), core);
  c *= uFill;
  // Kaca jendela tengah menjadi bening saat kamera mendekat: yang terlihat di baliknya kabin yang sebenarnya
  float open = uOpen * soft(shape, f1) * side * step(abs(x), PITCH * 0.5);
  color = vec4(show(c), 1.0) * (1.0 - open);
}`;

export const deckVertex = /* glsl */ `#version 300 es
layout(location = 0) in vec4 point;
layout(location = 1) in vec3 normal;
layout(location = 2) in float along;
uniform mat4 uScreen;
uniform float uMirror;
out vec3 vN, vW;
out vec2 vS;
void main() {
  vN = normal;
  vW = point.xyz;
  vS = vec2(along, point.w);
  gl_Position = uScreen * vec4(point.x, point.y * uMirror, point.z, 1.0);
}`;

/** Jembatan beton: rel mengilap, dan bayangan di bawah kereta yang sedang lewat. */
export const deckFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 vN, vW;
in vec2 vS;
uniform vec3 uEye;
uniform vec2 uTrain;
out vec4 color;
${light}
void main() {
  if (vW.y < 0.0) discard;
  vec3 n = normalize(vN), v = normalize(uEye - vW);
  float under = smoothstep(uTrain.x - 1.5, uTrain.x + 1.5, vS.x) * smoothstep(uTrain.y + 0.5, uTrain.y - 3.5, vS.x);
  float shade = mix(0.35, 1.0, smoothstep(0.0, 1.2, vW.y));
  vec3 paint = vec3(0.3, 0.295, 0.3), c;
  bool top = n.y > 0.5;
  // Celah pertemuan bentang tiap 12 meter, dan sisi yang makin gelap ke bawah
  if (!top) {
    float f = fwidth(vS.x) + 1e-4, gap = abs(mod(vS.x + 0.0, 12.0) - 6.0);
    paint *= 1.0 - 0.6 * clamp((0.05 + f * 0.5 - gap) / f, 0.0, 1.0) * min(1.0, 0.1 / f);
    paint *= mix(0.62, 1.0, smoothstep(0.6, 1.4, vW.y));
  }
  if (top) shade *= 1.0 - under * 0.86 * smoothstep(3.0, 1.5, abs(vS.y));
  c = paint * (around(n) * 1.3 * shade + SUNLIGHT * 0.5 * max(dot(n, SUN), 0.0) * (top ? 1.0 - under : 1.0));
  if (top && vW.y < 1.25) {
    float f = fwidth(vS.y) + 1e-4, rail = clamp((0.05 + f * 0.5 - abs(abs(vS.y) - 0.72)) / f, 0.0, 1.0) * min(1.0, 0.1 / f);
    c = mix(c, air(reflect(-v, n), 4.0) * 0.8 + 0.02, rail * (1.0 - under * 0.8));
    c *= 1.0 - 0.35 * smoothstep(1.7, 2.1, abs(vS.y));
  }
  c += air(reflect(-v, n), 6.0) * 0.12 * pow(1.0 - max(dot(n, v), 0.0), 5.0) * shade;
  color = vec4(show(c), 1.0);
}`;

export const screenVertex = /* glsl */ `#version 300 es
layout(location = 0) in vec2 corner;
out vec2 vS;
void main() {
  vS = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/** Menempelkan gambar kereta ke atas foto. Pantulannya di air digoyang riak yang membesar ke arah kamera. */
export const layFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
uniform sampler2D tLayer;
uniform float uWater, uShore, uTime, uAspect;
out vec4 color;

float hash(vec2 p) { uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u); return float((q.x ^ q.y) * 1597334673u) / 4294967295.0; }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) - 0.5;
}

void main() {
  vec2 p = vec2(vS.x, 1.0 - vS.y);
  if (uWater < 0.5) { color = texture(tLayer, p); return; }
  float far = vS.y - uShore;
  if (far <= 0.0) discard;
  // Letak di permukaan air, dalam meter: x ke samping, y menjauh
  float z = 4.7 / (far + 0.004);
  vec2 w = vec2((vS.x - 0.5) * uAspect * z * 0.68, z);
  float a = noise(w * vec2(0.5, 1.5) + vec2(uTime * 0.25, uTime * 0.9)) + 0.6 * noise(w * vec2(1.3, 3.7) + vec2(-uTime * 0.5, uTime * 1.5) + 40.0) + 0.35 * noise(w * vec2(3.1, 8.3) + vec2(uTime * 0.9, -uTime * 2.1) + 90.0);
  a *= smoothstep(0.0, 0.03, far);
  vec2 off = vec2(a * 0.004, a * 0.03) * (0.25 + far * 1.6);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 6; i++) { float t = (float(i) - 2.5) / 5.0; sum += texture(tLayer, p + off + vec2(0.0, t * (0.003 + far * 0.03))); }
  sum /= 6.0;
  float mirror = mix(0.78, 0.4, smoothstep(0.0, 0.42, far));
  color = vec4(sum.rgb * vec3(0.8, 0.86, 0.92), sum.a) * mirror;
}`;

/** Pendar lampu depan. */
export const glowFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
uniform vec4 uSpot;
uniform float uAspect;
out vec4 color;
void main() {
  vec2 q = (vS - uSpot.xy) * vec2(uAspect, 1.0) / uSpot.z;
  float r = length(q), a = exp(-r * r * 60.0) * 0.8 + 0.12 / (1.0 + r * r * 60.0) + exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 4.0) * 0.22;
  color = vec4(vec3(1.0, 0.9, 0.74) * a * uSpot.w * smoothstep(1.0, 0.4, r), 0.0);
}`;
