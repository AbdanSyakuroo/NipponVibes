"""Penutup setiap halaman: danau di beranda pada malam hari, dan kereta terakhir yang melintas di atasnya.

public/images/danau-malam.webp   foto fuji-danau yang digelapkan, dengan bintang, lampu kota, dan pantulannya
public/images/kereta-malam.webp  enam gerbong dilihat dari samping, jendelanya menyala, dengan pantulan di air

Jalankan: python scripts/build-night.py [danau|kereta]   (butuh numpy dan Pillow)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "public" / "images"
rng = np.random.default_rng(7)

# Potongan foto yang dipakai (baris dari atas), dan garis airnya. Sama dengan .foot-lake di foot.css.
W, H = 2560, 1440
CUT, SHORE = (120, 1240), 917


def load(path, size=None, mode="RGB"):
    im = Image.open(path).convert(mode)
    if size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def blur(a, r):
    """Blur Gauss di kedua arah, dihitung di ruang frekuensi supaya jari-jari besar tetap cepat."""
    a = a.astype(np.float32)
    for axis in (0, 1):
        n, pad = a.shape[axis], int(r * 3) + 1
        side = [(0, 0)] * a.ndim
        side[axis] = (pad, pad)
        wide = np.pad(a, side, mode="edge")
        f = np.exp(-2 * (np.pi * np.fft.rfftfreq(n + 2 * pad) * r) ** 2).astype(np.float32)
        shape = [1] * a.ndim
        shape[axis] = -1
        back = np.fft.irfft(np.fft.rfft(wide, axis=axis) * f.reshape(shape), n + 2 * pad, axis=axis)
        a = np.take(back, np.arange(pad, pad + n), axis=axis).astype(np.float32)
    return a


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def ramp(stops, v):
    at = [s[0] for s in stops]
    cols = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(v, at, cols[:, k]) for k in range(3)], -1)


def noise(shape, cell, octaves=5):
    """Awan bertingkat dari kisi acak yang dibesarkan."""
    out, part, total = np.zeros(shape, np.float32), 1.0, 0.0
    for _ in range(octaves):
        grid = rng.random((max(2, int(shape[0] / cell) + 2), max(2, int(shape[1] / cell) + 2)), np.float32)
        out += part * np.asarray(Image.fromarray(grid, "F").resize((shape[1], shape[0]), Image.BICUBIC))
        total += part
        part *= 0.55
        cell = max(2, cell / 2)
    return out / total


def spots(shape, xs, ys, size, light, color):
    """Titik cahaya bulat. Tiap titik digambar di petak kecilnya sendiri."""
    out = np.zeros((*shape, 3), np.float32)
    for x, y, s, l, c in zip(xs, ys, size, light, color):
        r = int(np.ceil(s * 3.2))
        x0, x1, y0, y1 = max(0, int(x) - r), min(shape[1], int(x) + r + 1), max(0, int(y) - r), min(shape[0], int(y) + r + 1)
        if x1 <= x0 or y1 <= y0:
            continue
        gx, gy = np.arange(x0, x1) - x, np.arange(y0, y1) - y
        out[y0:y1, x0:x1] += (l * np.exp(-(gy[:, None] ** 2 + gx[None, :] ** 2) / (2 * s * s)))[..., None] * c
    return out


# ---------- Danau ----------

def ridge(photo, depth, x0, x1):
    """Garis punggung gunung: jalur tepi warna yang paling jelas di dekat batas peta kedalaman, tersambung dari kolom ke kolom."""
    first = np.argmax(depth[:, x0:x1] > 0.02, 0)
    rows = first[None, :] + np.arange(-6, 34)[:, None]
    cols = np.arange(x0, x1)[None, :]
    band = lambda d: sum(photo[rows + k, cols] for k in d) / len(d)
    edge = np.abs(band(range(1, 6)) - band(range(-5, 0))).sum(-1)
    edge = np.minimum(edge, 0.3) - 0.02 * np.clip(np.abs(np.arange(-6, 34) - 7) - 5, 0, None)[:, None]  # lekuk salju di bawah punggungnya jangan ikut terpilih
    best, back = edge[:, 0].copy(), np.zeros(edge.shape, int)
    for c in range(1, edge.shape[1]):
        tries = []
        for step in range(-3, 4):
            # Baris dihitung dari batas kedalaman, jadi selisihnya antar kolom ikut diperhitungkan.
            r = np.arange(edge.shape[0]) + first[c] - first[c - 1] + step
            ok = (r >= 0) & (r < edge.shape[0])
            tries.append(np.where(ok, best[np.clip(r, 0, edge.shape[0] - 1)] - 0.02 * abs(step), -1e9))
        tries = np.stack(tries)
        pick = tries.argmax(0)
        back[:, c] = np.clip(np.arange(edge.shape[0]) + first[c] - first[c - 1] + pick - 3, 0, edge.shape[0] - 1)
        best = tries.max(0) + edge[:, c]
    at = int(best.argmax())
    out = np.zeros(edge.shape[1])
    for c in range(edge.shape[1] - 1, -1, -1):
        out[c] = rows[at, c]
        at = back[at, c]
    even = lambda n: np.convolve(np.pad(out, n // 2, mode="edge"), np.ones(n) / n, "valid")
    crater = np.arange(x0, x1) - W * 0.471  # lereng kirinya landai dan rata, kawahnya tidak
    return mix(even(81), even(5), smooth(-14, 14, crater))


def lake():
    photo = load(IMAGES / "fuji-danau.webp", (W, H))
    depth = load(ROOT / "public" / "scenes" / "fuji-danau.avif", (W, H))[..., 0]
    light = photo @ np.array([0.3, 0.59, 0.11], np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    # Langit: di luar puncak bersalju, langitnya selalu jauh lebih terang daripada daratan. Puncaknya sendiri mengikuti garis punggung gunung.
    sky = smooth(0.4, 0.56, light)
    x0, x1 = int(W * 0.35), int(W * 0.665)
    line = ridge(photo, depth, x0, x1)
    share = smooth(x0, x0 + 40, xx[0, x0:x1]) * smooth(x1, x1 - 40, xx[0, x0:x1])
    sky[:, x0:x1] = mix(sky[:, x0:x1], smooth(line + 0.8, line - 1.6, yy[:, x0:x1]), share)
    sky = np.clip(blur(sky * (yy < SHORE * 0.93), 0.8), 0, 1)

    # Warna malam, dengan sisa cahaya tipis di belakang gunung.
    up = yy / SHORE
    night = ramp([(0, "0b1626"), (0.22, "0d1b32"), (0.5, "142a4c"), (0.72, "23446d"), (0.88, "3d6486"), (1, "5c8095")], up)
    glow = np.exp(-(((xx / W - 0.3) / 0.36) ** 2)) * smooth(0.45, 0.92, up)
    night += glow[..., None] * rgb("5a4a3c") * 0.42
    cloud = light - blur(light, 60)
    night += (np.clip(cloud, -0.2, 0.2) * smooth(0.1, 0.5, up))[..., None] * rgb("7f9ab8") * 0.42

    # Bima Sakti dari kanan gunung ke kiri atas, dengan celah debu yang gelap.
    ax, ay, bx, by = W * 0.76, SHORE * 0.86, W * 0.36, -SHORE * 0.12
    long = np.hypot(bx - ax, by - ay)
    across = ((xx - ax) * (by - ay) - (yy - ay) * (bx - ax)) / long
    fine, wide = noise((H, W), 210), noise((H, W), 420)
    bend = across + (wide - 0.5) * 210
    band = np.exp(-((bend / 165) ** 2)) * (0.4 + 0.95 * smooth(0.3, 0.72, fine))
    veins = 1 - np.abs(noise((H, W), 150, 6) - 0.5) * 5.5
    dust = np.exp(-(((bend + 16) / 62) ** 2)) * smooth(0.35, 0.95, veins)
    fade = smooth(0.98, 0.5, up)
    milk = np.clip(band * (1 - 0.66 * dust), 0, None) * fade
    night += milk[..., None] * (rgb("8ea6d6") * 0.2 + rgb("d8b9a6") * 0.06)

    # Bintang: banyak yang redup, sedikit yang terang, lebih rapat di dalam Bima Sakti.
    n = 5200
    sx, sy = rng.random(n * 3) * W, rng.random(n * 3) ** 1.12 * SHORE * 0.94
    at = (np.clip(sy, 0, H - 1).astype(int), np.clip(sx, 0, W - 1).astype(int))
    keep = rng.random(n * 3) < (0.16 + 0.95 * np.clip(milk[at], 0, 1)) * (0.25 + 0.75 * fade[at])
    sx, sy = sx[keep][:n], sy[keep][:n]
    power = np.clip(rng.pareto(2.3, len(sx)) * 0.13 + 0.09, 0, 1.25)
    tint = np.array([rgb("cfe0ff"), rgb("ffffff"), rgb("fff0d8"), rgb("ffd9b8")])[rng.choice(4, len(sx), p=[0.4, 0.36, 0.17, 0.07])]
    stars = spots((H, W), sx, sy, 0.62 + 0.62 * np.sqrt(power), power * 1.15, tint)
    big = np.argsort(-power)[:26]
    stars += spots((H, W), sx[big], sy[big], np.full(26, 7.5), power[big] * 0.1, tint[big])
    night += stars * fade[..., None] ** 0.6

    # Daratan: nyaris hitam kebiruan. Salju di puncak memantulkan cahaya bintang.
    snow = smooth(0.24, 0.8, light) * smooth(0.8, 0.7, up)
    haze = smooth(SHORE * 0.55, SHORE, yy)
    land = (0.55 + 0.9 * light)[..., None] * mix(rgb("0f1c33"), rgb("16283f"), haze[..., None])
    land = mix(land, rgb("8aa6cc") * (0.25 + 0.72 * light)[..., None], (snow * 0.82)[..., None])
    # Rumah-rumah di seberang danau hanya tampak sebagai bayangan.
    scene = mix(land, night, sky[..., None])

    # Lampu kota: di tempat atap dan dinding yang terang di foto aslinya, ditambah deretan lampu jembatan.
    y0, y1 = int(SHORE - 66), SHORE - 6
    near = light[y0:y1] - blur(light, 6)[y0:y1]
    near = np.where(sky[y0:y1] > 0.1, 0, near) * (xx[y0:y1] > W * 0.2)
    order = np.argsort(-near.ravel())[:9000]
    px, py, taken = [], [], np.zeros_like(near, bool)
    for i in order:
        r, c = divmod(int(i), W)
        if taken[max(0, r - 5):r + 6, max(0, c - 7):c + 8].any():
            continue
        taken[r, c] = True
        px.append(c)
        py.append(r + y0)
        if len(px) == 210:
            break
    px, py = np.array(px, np.float32), np.array(py, np.float32)
    bridge = np.linspace(W * 0.318, W * 0.505, 17)
    px, py = np.append(px, bridge), np.append(py, np.full(17, SHORE - 27) - 6 * np.sin(np.linspace(0, np.pi, 17)))
    glowing = np.clip(rng.gamma(2.0, 0.34, len(px)), 0.16, 1.5)
    glowing[-17:] = 0.85
    kinds = np.array([rgb("ffc27a"), rgb("ffd9a3"), rgb("fff1d6"), rgb("cfe3ff"), rgb("ff9d5c")])[rng.choice(5, len(px), p=[0.42, 0.3, 0.14, 0.07, 0.07])]
    kinds[-17:] = rgb("ffcf8f")
    lamps = spots((H, W), px, py, 1.15 + 0.75 * glowing, glowing, kinds)
    halo = blur(lamps, 9) * 2.6 + blur(lamps, 34) * 3.4
    above = scene + lamps + halo
    above[SHORE:] = 0

    # Air: pantulan dari atas, makin jauh makin buram, dengan riak mendatar.
    rows = np.arange(SHORE, H)
    far = (rows - SHORE) / (H - SHORE)
    soft = [above[:SHORE], blur(above[:SHORE], 2.4), blur(above[:SHORE], 6)]
    # Lampu memanjang ke bawah di air.
    streak = lamps[:SHORE][::-1].copy()
    long_streak = np.zeros((H - SHORE, W, 3), np.float32)
    reach = min(150, SHORE)
    for k in range(reach):
        for d in range(0, 210, 2):
            if k + d < H - SHORE:
                long_streak[k + d] += streak[k] * np.exp(-d / 62) * 0.05
    ripple = noise((H - SHORE, W), 46, 4) - 0.5
    fine_r = noise((H - SHORE, 8), 3.0, 3)[:, :1] - 0.5
    water = np.zeros((H - SHORE, W, 3), np.float32)
    for i, y in enumerate(rows):
        t = far[i]
        push = (ripple[i] * 26 + fine_r[i] * 22) * (0.25 + t)
        src = np.clip(SHORE - 1 - (i * 1.0 + push * 0.55), 0, SHORE - 1)
        lo = src.astype(int)
        cols = np.clip(np.arange(W) + (push * 0.35).astype(int), 0, W - 1)
        a, b = (soft[0], soft[1]) if t < 0.18 else (soft[1], soft[2])
        m = np.clip(t / 0.18 if t < 0.18 else (t - 0.18) / 0.4, 0, 1)
        water[i] = mix(a[lo, cols], b[lo, cols], m)
        long_streak[i] = long_streak[i][cols]
    long_streak = blur(long_streak, 1.6)
    long_streak *= (0.62 + 0.76 * smooth(0.3, 0.7, noise((H - SHORE, W), 10, 2)))[..., None]
    water = water * (0.62 - 0.2 * far)[:, None, None] + rgb("0b1626") * (0.12 + 0.3 * far)[:, None, None] + long_streak * 1.15
    scene = above
    scene[SHORE:] = water
    # Garis tepi air yang tipis
    scene[SHORE - 2:SHORE + 1] = scene[SHORE - 2:SHORE + 1] * 0.8 + rgb("6f90ad") * 0.13

    # Puncak dan kaki gambar menyatu dengan warna malam di kaki halaman.
    a, b = CUT
    out = np.clip(scene[a:b], 0, 1)
    row = np.arange(b - a, dtype=np.float32)[:, None, None]
    out = mix(rgb("0b1626"), out, smooth(0, 230, row) * smooth(b - a, b - a - 210, row))
    out += (rng.random(out.shape, np.float32) - 0.5) / 255 * 1.6  # butiran halus supaya langitnya tidak bergaris
    im = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype("uint8"))
    im.save(IMAGES / "danau-malam.webp", quality=90, method=6)
    return im


# ---------- Kereta ----------

CARS, CAR, HEAD, TIP = 6, 25.0, 27.0, 12.5  # jumlah gerbong, panjangnya, panjang gerbong ujung, dan bagian yang meruncing (meter)
FLOOR, ROOF, RAIL = 0.42, 3.66, 0.0
SCALE, FINE = 18, 4  # piksel tiap meter, dan penghalusan tepi
AHEAD, BEHIND, ABOVE, BELOW = 15.0, 3.0, 1.2, 4.6  # ruang untuk sorot lampu, cahaya, dan pantulannya


def train():
    long = HEAD * 2 + CAR * (CARS - 2)
    w, h = int((BEHIND + long + AHEAD) * SCALE), int((ABOVE + ROOF + BELOW) * SCALE)
    px = SCALE * FINE
    x = (np.arange(w * FINE) + 0.5) / px - BEHIND  # meter dari ekor
    y = ABOVE + ROOF - (np.arange(int((ABOVE + ROOF) * SCALE) * FINE) + 0.5) / px  # meter di atas rel
    X, Y = np.meshgrid(x, y)

    # Siluet: kedua ujungnya meruncing, sama seperti kereta 3D di beranda.
    t = np.clip(np.minimum(x, long - x) / TIP, 0, 1)
    rise = np.sin(np.pi / 2 * t ** 1.04) ** 1.12
    top, low = mix(1.12, ROOF, rise), mix(FLOOR, 0.66, (1 - t) ** 4)
    near = np.sqrt(np.clip(1 - (1 - np.minimum(1, t / 0.1)) ** 3.6, 0, 1))
    middle = (top + low) / 2
    top, low = middle + (top - middle) * near, middle - (middle - low) * near
    on = (x > 0) & (x < long)
    body = ((Y < top) & (Y > low) & on).astype(np.float32)
    under = ((Y <= low + 0.02) & (Y > RAIL + 0.04) & (x > 3.4) & (x < long - 3.4)).astype(np.float32)
    v = np.clip((top - Y) / np.maximum(top - low, 1e-3), 0, 1)
    color = ramp([(0, "9db4d3"), (0.05, "748aab"), (0.2, "4f6383"), (0.55, "384963"), (0.86, "26334b"), (1, "182236")], v)
    # Garis merah
    stripe = ((Y > 1.02) & (Y < 1.2)).astype(np.float32) * smooth(2.2, 3.4, np.minimum(X, long - X))
    color = mix(color, rgb("a51a30"), stripe[..., None])

    # Jendela penumpang, pintu, dan sambungan gerbong
    seams = [HEAD + CAR * i for i in range(CARS - 1)]
    light = np.zeros_like(color)
    warm = [rgb("ffe0a6"), rgb("ffd48c"), rgb("ffe9c2"), rgb("ffc873")]

    def tile(cx, cy, hw, hh, r):
        q = np.hypot(np.maximum(np.abs(X - cx) - hw + r, 0), np.maximum(np.abs(Y - cy) - hh + r, 0)) - r
        return smooth(0.03, -0.03, q)

    ends = [0.0, *seams, long]
    for a, b in zip(ends, ends[1:]):
        first, last = a + (10.8 if a == 0 else 3.3), b - (10.8 if b == long else 3.3)
        count = int((last - first) / 1.98)
        for cx in np.linspace(first, last, count + 1):
            cols = slice(max(0, int((cx + BEHIND - 1.1) * px)), int((cx + BEHIND + 1.1) * px))
            sub = np.s_[:, cols]
            q = np.hypot(np.maximum(np.abs(X[sub] - cx) - 0.62 + 0.17, 0), np.maximum(np.abs(Y[sub] - 2.3) - 0.36 + 0.17, 0)) - 0.17
            pane = smooth(0.03, -0.03, q)
            shine = rng.uniform(0.78, 1.06)
            lit = warm[rng.integers(4)] * shine * (0.86 + 0.22 * (Y[sub] - 1.94) / 0.72)[..., None]
            if rng.random() < 0.46:  # penumpang yang melihat ke luar
                who = cx + rng.uniform(-0.3, 0.3)
                head = np.hypot(X[sub] - who, (Y[sub] - 2.27) * 0.92) < 0.155
                chest = np.hypot((X[sub] - who) * 0.8, Y[sub] - 1.86) < 0.25
                lit = np.where((head | chest)[..., None], lit * 0.3 + rgb("3a2417") * 0.3, lit)
            color[sub] = mix(color[sub], rgb("131b2a"), smooth(0.1, 0.04, q)[..., None] * 0.7)
            color[sub] = mix(color[sub], lit, pane[..., None])
            light[sub] += lit * pane[..., None]
        for cx in ([a + 1.75] if a else []) + ([b - 1.75] if b != long else []):
            color = mix(color, rgb("1a2436"), (tile(cx, 1.62, 0.5, 1.12, 0.12) * 0.55)[..., None])
            pane = tile(cx, 2.2, 0.17, 0.36, 0.1)[..., None]
            color = mix(color, warm[1] * 0.85, pane)
            light += warm[1] * 0.85 * pane
    for s0 in seams:
        color = mix(color, rgb("070c15"), smooth(0.26, 0.18, np.abs(X - s0))[..., None])

    # Kaca kokpit, lampu depan putih, lampu belakang merah
    for side in (0, 1):
        d = X if side == 0 else long - X
        cockpit = smooth(0.06, -0.06, np.abs((d - 6.35) / 1.9) ** 2.4 + np.abs((Y - (1.42 + 0.215 * d)) / 0.34) ** 2.4 - 1)
        glass = mix(rgb("33455f"), rgb("0d1524"), smooth(-0.3, 0.2, (Y - (1.42 + 0.215 * d)) * -1.6)[..., None])
        color = mix(color, glass, (cockpit * body * smooth(0.03, 0.075, v))[..., None])
        lamp = smooth(0.04, -0.04, np.abs((d - 3.1) / 0.72) ** 2 + np.abs((Y - 1.5 - (d - 3.1) * 0.16) / 0.11) ** 2 - 1)[..., None]
        tone = rgb("fff6e2") * 1.0 if side else rgb("ff4a3a") * 0.9
        color = mix(color, tone, lamp)
        light += tone * lamp * (2.6 if side else 1.3)

    alpha = np.maximum(body, under)
    color = np.where((body > 0.5)[..., None], color, rgb("04070d"))
    shrink = lambda a: a.reshape(a.shape[0] // FINE, FINE, a.shape[1] // FINE, FINE, -1).mean((1, 3))
    flat, cover, glow = shrink(color * alpha[..., None]), shrink(alpha), shrink(light)
    bloom = blur(glow, 3.2) * 0.62 + blur(glow, 10) * 0.75 + blur(glow, 26) * 0.6
    # Sorot lampu depan di atas rel
    gx, gy = np.arange(w) / SCALE - BEHIND - long + 2.6, ABOVE + ROOF - np.arange(flat.shape[0]) / SCALE
    beam = np.exp(-np.clip(gx, 0, None) / 4.6) * smooth(-0.6, 0.8, gx)
    spread = np.exp(-(((gy[:, None] - 1.4 + 0.035 * gx[None, :]) / (0.3 + 0.085 * np.clip(gx, 0, None)[None, :])) ** 2))
    bloom = bloom + (beam[None, :] * spread)[..., None] * rgb("ffeccb") * 0.5

    flat = flat + bloom * (1 - 0.45 * cover)
    cover = np.maximum(cover, np.clip(bloom.max(-1, keepdims=True), 0, 1))

    # Pantulannya di air: terbalik, memanjang, dan pecah oleh riak.
    rows = h - flat.shape[0]
    base = int(0.34 * SCALE)
    mirror = np.concatenate([flat, cover], -1)[::-1]
    mirror = blur(mirror, 1.1) * 0.55 + blur(mirror, 3.0) * 0.45
    below = np.zeros((rows, w, 4), np.float32)
    wave = noise((rows, w), 30, 3) - 0.5
    long_wave = noise((rows, 6), 2.6, 2)[:, :1] - 0.5
    for i in range(base, rows):
        f = (i - base) / (rows - base)
        push = (wave[i] * 9 + long_wave[i] * 15) * (0.35 + f)
        src = np.clip((i - base) * 0.92 + push * 0.55, 0, mirror.shape[0] - 1).astype(int)
        cols = np.clip(np.arange(w) + push.astype(int), 0, w - 1)
        below[i] = mirror[src, cols] * (0.7 * (1 - f) ** 1.2)
    out = np.concatenate([np.concatenate([flat, cover], -1), below])
    a = np.clip(out[..., 3:], 0, 1)
    rgb_out = np.clip(out[..., :3] / np.maximum(a, 1e-4), 0, 1)
    im = Image.fromarray((np.concatenate([rgb_out, a], -1) * 255 + 0.5).astype("uint8"), "RGBA")
    im.save(IMAGES / "kereta-malam.webp", quality=86, method=6, alpha_quality=90)
    print("kereta-malam.webp", im.size, f"{(IMAGES / 'kereta-malam.webp').stat().st_size / 1024:.0f} KB", "rel di", round((ABOVE + ROOF) / (ABOVE + ROOF + BELOW), 4), "badan", round(ROOF / (ABOVE + ROOF + BELOW), 4))
    return im


if __name__ == "__main__":
    if "kereta" not in sys.argv:
        im = lake()
        print("danau-malam.webp", im.size, f"{(IMAGES / 'danau-malam.webp').stat().st_size / 1024:.0f} KB", "garis air di", round((SHORE - CUT[0]) / (CUT[1] - CUT[0]), 4))
    if "danau" not in sys.argv:
        train()
