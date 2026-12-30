"""Moncong kereta yang masuk peron di beranda: public/images/moncong.webp.

Bentuknya dihitung dari fungsi yang sama dengan kereta 3D di pembuka (src/scene/train/body.ts), dilihat tegak
lurus dari samping dan dipendekkan supaya muat di layar. Warnanya memakai gradasi .car di station.css, jadi
sambungannya dengan gerbong pertama tidak terlihat. Kalau gradasi atau garis .car berubah, ubah juga di sini.

Jalankan: python scripts/build-nose.py   (butuh numpy dan Pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "images" / "moncong.webp"

# Satuan gambar: tinggi kereta = 500. Badan putih berakhir di 443, di bawahnya kolong yang gelap.
WIDE, HIGH, BODY = 860, 500, 443
LONG, TIP = 800, 8  # panjang bagian yang meruncing, dan letak ujungnya
SCALE, FINE = 2, 2  # piksel tiap satuan, dan penghalusan tepi

FLOOR, ROOF, HALF, NOSE, FRONT = 0.3, 3.66, 1.68, 12.5, 13.5  # meter, sama dengan body.ts

CAR = [(0, "8f9dac"), (0.03, "cfd8e1"), (0.09, "fbfcfd"), (0.24, "ffffff"), (0.6, "f1f4f7"), (0.8, "dbe1e8"), (0.886, "a9b3be")]
UNDER = [(0, "1d2228"), (1, "0e1115")]
STRIPE = (0.8025, 0.816)  # garis merah, dalam bagian dari tinggi kereta


def ramp(stops, v):
    at = [s[0] for s in stops]
    rgb = np.array([[int(s[1][i:i + 2], 16) for i in (0, 2, 4)] for s in stops], float)
    return np.stack([np.interp(v, at, rgb[:, k]) for k in range(3)], -1)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


px = SCALE * FINE
xs, ys = (np.arange(WIDE * px) + 0.5) / px, (np.arange(HIGH * px) + 0.5) / px
t = np.clip((xs - TIP) / LONG, 0, 1)
height = ROOF - ys / BODY * (ROOF - FLOOR)  # meter di atas rel, tiap baris

# Irisan badan di tiap kolom, sama seperti skin() di body.ts. Hanya ujungnya dibulatkan lebih panjang, karena dari samping sudutnya kelihatan.
near = np.sqrt(1 - (1 - np.minimum(1, t / 0.1)) ** 3.6)
rise = np.sin(np.pi / 2 * t ** 1.04) ** 1.12
top, low = mix(1.12, ROOF, rise), mix(FLOOR, 0.62, (1 - t) ** 4)
middle = mix((top + low) / 2, 0.86, (1 - t) ** 6)
half = HALF * (1 - (1 - t) ** 2.35) ** 0.74
power = mix(2.15, 3.3, smooth(0.1, 1, t))
dome = 0.24 * np.exp(-(((t - 0.52) / 0.13) ** 2))

turn = np.linspace(-np.pi / 2, np.pi / 2, 1400)
s, c = np.sin(turn), np.cos(turn)
z = np.full((len(ys), len(xs)), np.nan)  # seberapa menonjol kulitnya ke arah mata
part = np.full_like(z, np.nan)  # 0 di tepi atas, 1 di tepi bawah
rel = np.full_like(z, np.nan)  # tinggi relatif seperti vH di shader
for i in range(len(xs)):
    if xs[i] < TIP:
        continue
    zz = np.abs(c) ** (2 / power[i]) * half[i] * near[i]
    yy = middle[i] + np.sign(s) * np.abs(s) ** (2 / power[i]) * np.where(s > 0, top[i] - middle[i], middle[i] - low[i]) * near[i]
    yy = yy + np.where(s > 0, dome[i] * np.exp(-((zz / 0.72) ** 2)) * s, 0)
    yy = np.maximum.accumulate(yy)
    inside = (height <= yy[-1]) & (height >= yy[0])
    z[inside, i] = np.interp(height[inside], yy, zz)
    part[inside, i] = (yy[-1] - height[inside]) / max(1e-6, yy[-1] - yy[0])
    rel[inside, i] = (height[inside] - low[i]) / (top[i] - low[i])

body = ~np.isnan(z)
unit = (ROOF - FLOOR) / BODY / px  # meter tiap piksel
deep = np.where(body, z, 0)
zy, zx = np.gradient(deep, unit)
long = np.sqrt(zx ** 2 + zy ** 2 + 1)
ahead, down = np.where(body, zx, 0) / long, np.where(body, zy, 0) / long  # seberapa menghadap ke depan dan ke atas/bawah

color = ramp(CAR, np.nan_to_num(part) * 0.886)
# Badan yang membulat ke depan sedikit lebih teduh, terutama yang menghadap ke bawah.
under = np.clip(-down, 0, 1)
color *= (1 - 0.2 * np.clip(ahead, 0, 1) ** 2.4 - 0.16 * np.clip(ahead, 0, 1) * under)[..., None]
color += (np.array([255, 236, 214]) - color) * (0.22 * np.exp(-(((np.nan_to_num(part) - 0.3) / 0.13) ** 2)) * smooth(0.02, 0.3, ahead))[..., None]

metre = FRONT - t * NOSE  # letak x seperti di shader
hh = np.nan_to_num(rel)


def paint(share, rgb):
    global color
    color = color + (np.asarray(rgb, float) - color) * np.clip(share, 0, 1)[..., None]


edge = lambda d: 1 - smooth(-1, 1, d / np.maximum(np.hypot(*np.gradient(d)), 1e-6))

# Garis merah turun mengikuti badan sampai ke ujung
band = np.nan_to_num(part) * 0.886
paint(edge(np.maximum(STRIPE[0] - band, band - STRIPE[1])) * body, (200, 20, 42))

# Kaca kokpit
cx = (metre - 7.15) / 1.95
hood = (np.abs(cx)[None, :] ** 2.6 + np.abs(deep / (0.86 - 0.1 * (metre - 7.15))[None, :]) ** 2.6) ** (1 / 2.6) - 1
visor = edge(hood) * smooth(0.55, 0.62, hh) * body
sky = np.clip((cx + 1) / 2, 0, 1)[None, :] * np.ones_like(hh)
paint(visor, mix(np.array([24, 35, 50.0]), np.array([92, 112, 136.0]), (sky ** 2.2)[..., None]))

# Lampu: rumah gelap, inti terang
k = metre - 10.2
lx, lz = (k / 0.95)[None, :], (deep - (0.8 - 0.13 * k - 0.06 * k * k)[None, :]) / np.maximum(0.02, 0.085 - 0.03 * k)[None, :]
paint(edge(np.sqrt(lx ** 2 + lz ** 2) - 1) * body * (hh > 0.45), (20, 27, 38))
paint((1 - smooth(0.34, 0.66, np.sqrt((lx * 1.15 + 0.05) ** 2 + (lz + 0.1) ** 2))) * body * (hh > 0.45), (255, 250, 232))

alpha = body.astype(float)

# Kolong gelap di bawah badan, dengan sudut depan yang membulat
X, Y = np.meshgrid(xs, ys)
foot = ROOF - low
foot = foot / (ROOF - FLOOR) * BODY
lean = 150 + (Y - 420) * 0.55
skirt = (Y > foot[None, :] - 1) & (X > lean) & ~body
corner = (X < lean + 26) & (Y > HIGH - 22) & (np.hypot(X - lean - 26, Y - HIGH + 22) > 26)
skirt &= ~corner
dark = ramp(UNDER, np.clip((Y - BODY) / (HIGH - BODY), 0, 1))
color = np.where(skirt[..., None], dark, color)
alpha = np.where(skirt, 1.0, alpha)

# Penghalusan tepi: warna dirata-ratakan dengan bobot alfanya
def shrink(a):
    return a.reshape(HIGH * SCALE, FINE, WIDE * SCALE, FINE, -1).mean((1, 3))


weight = shrink(alpha)
rgb = shrink(color * alpha[..., None]) / np.maximum(weight, 1e-6)
image = np.concatenate([np.clip(rgb, 0, 255), weight * 255], -1).round().astype("uint8")
Image.fromarray(image, "RGBA").save(OUT, quality=90, method=6, alpha_quality=95)
print(OUT.name, image.shape[1], "x", image.shape[0], f"{OUT.stat().st_size / 1024:.0f} KB")
