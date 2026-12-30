"""Mengubah foto di public/images menjadi pemandangan 3D di public/scenes.

Untuk tiap foto dibuat dua berkas kecil:
  <nama>.avif        R = kedalaman untuk kamera, G = kedalaman asli, B = apa saja yang berdiri di depan nama kota
  <nama>-latar.webp  foto tanpa objek dekat, untuk mengisi celah yang terbuka saat kamera bergerak

Pakai:   pip install onnxruntime numpy pillow
         python scripts/build-scenes.py            semua foto di daftar SCENES
         python scripts/build-scenes.py kyoto-yasaka

Depth Anything V2 Small (kedalaman, 95 MB) dan ViTMatte Small (tepi objek, 99 MB) diunduh sekali ke node_modules/.cache.
"""
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PHOTOS, OUT = ROOT / "public/images", ROOT / "public/scenes"
CACHE = ROOT / "node_modules/.cache"
MODELS = {
    "depth-anything-v2-small.onnx": "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx",
    "vitmatte-small.onnx": "https://huggingface.co/Xenova/vitmatte-small-composition-1k/resolve/main/onnx/model.onnx",
}

# nama foto: (batas, lunak). Yang kedalamannya di atas batas masuk kanal biru: benda yang berdiri di depan nama kota. 0 = langit, 1 = paling dekat.
SKY = (0.004, 0.02)
SCENES = {
    "fuji-danau": (0.002, 0.007),
    "fuji-chureito": (0.002, 0.007),
    "urayasu-kastil-siang": SKY,
    "urayasu-kastil-malam": SKY,
    "tokyo-malam": (0.003, 0.012),
    "tokyo-menara": (0.1, 0.05),
    "shibuya-crossing": (0.52, 0.04),
    "shibuya-malam": (0.42, 0.04),
    "kyoto-yasaka": (0.03, 0.03),
    "kyoto-fushimi": (0.5, 0.05),
    "kyoto-sakura": (0.03, 0.03),
    "nara-kasuga": (0.2, 0.05),
    "nara-momiji": (0.3, 0.05),
    "nara-lampion": (0.66, 0.04),
    "osaka-dotonbori": (0.34, 0.03),
    "osaka-shinsekai": (0.5, 0.05),
    "osaka-malam": SKY,
    "kereta": (0.5, 0.05),
}

# Kotak berisi ranting halus di depan langit: kiri, atas, kanan, bawah, semuanya dibagi lebar foto.
BRANCHES = {"kyoto-yasaka": (0.08, 0.0, 0.47, 0.235)}
# Kotak berisi menara setipis tiang. Seluruhnya diberi satu kedalaman, supaya tidak meliuk saat kamera bergerak.
SPIRES = {"tokyo-malam": (0.205, 0.165, 0.235, 0.3)}

MAP_W, BACK_W, EDGE = 1440, 960, 7
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)


def box(a, r):
    k = 2 * r + 1
    s = np.pad(a, ((r + 1, r), (r + 1, r)), mode="edge").astype(np.float64).cumsum(0).cumsum(1)
    return (s[k:, k:] - s[:-k, k:] - s[k:, :-k] + s[:-k, :-k]) / (k * k)


def slide(a, r, pick):
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r, r)
        a = pick(sliding_window_view(np.pad(a, pad, mode="edge"), 2 * r + 1, axis=axis), axis=-1)
    return a


def resize(a, size, how=Image.BILINEAR):
    return np.asarray(Image.fromarray(a.astype(np.float32)).resize(size, how))


def depth_of(net, photo):
    w, h = photo.size
    s = 1204 / max(w, h)
    size = round(w * s / 14) * 14, round(h * s / 14) * 14
    x = (np.asarray(photo.resize(size, Image.LANCZOS), np.float32) / 255 - MEAN) / STD
    d = net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0].squeeze()
    lo, hi = np.percentile(d, 0.3), np.percentile(d, 99.7)
    return np.clip((d - lo) / (hi - lo), 0, 1)


def smooth(a, low, high):
    t = np.clip((a - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def matte(cut, rgb, sure, band):
    """Menentukan di tiap piksel tepi, berapa bagian yang milik objek depan. Hasilnya rapi sampai ke ranting."""
    hint = np.where(band, 0.5, sure).astype(np.float32)
    x = np.concatenate([(rgb - 0.5) / 0.5, hint[..., None]], -1).astype(np.float32).transpose(2, 0, 1)
    h, w = hint.shape
    x = np.pad(x, ((0, 0), (0, -h % 32), (0, -w % 32)))
    return cut.run(None, {"pixel_values": x[None]})[0][0, 0, :h, :w]


def maps_of(cut, name, photo, d):
    limit, soft = SCENES[name]
    size = MAP_W, round(MAP_W * photo.height / photo.width)
    rgb = np.asarray(photo.resize(size, Image.LANCZOS), np.float32) / 255
    d = np.clip(resize(d, size, Image.BICUBIC), 0, 1)
    top, low = slide(d, EDGE, np.max), slide(d, EDGE, np.min)
    near = (d > limit + soft / 2).astype(np.float32)
    reach = np.where(top - low > (0.03 if limit < 0.02 else 0.08), 1, 0)
    band = (slide(near, EDGE, np.max) > slide(near, EDGE, np.min)) & (reach > 0)
    if name in BRANCHES:
        left, upper, right, lower = (round(v * MAP_W) for v in BRANCHES[name])
        band[upper:lower, left:right] = True
    share = matte(cut, rgb, near, band)
    fine = np.where(band, low + share * (top - low), d).astype(np.float32)
    front = np.where(band, share, smooth(d, limit, limit + soft))
    if name in BRANCHES:
        # Langit di sela ranting ikut terbaca seperempat tertutup. Tanpa ini nama kota di baliknya memudar.
        twigs = np.zeros_like(band)
        twigs[upper:lower, left:right] = True
        front = np.where(twigs, np.clip((front - 0.34) / 0.4, 0, 1), front)
    if name in SPIRES:
        left, upper, right, lower = (round(v * MAP_W) for v in SPIRES[name])
        part = np.s_[upper:lower, left:right]
        fine[part] = np.where(front[part] > 0.15, np.median(fine[part][front[part] > 0.95]), fine[part])
    # Peta untuk kamera dilebarkan 3 piksel, supaya yang tergores saat kamera bergerak adalah latar, bukan objeknya.
    camera = np.clip(box(slide(fine, 3, np.max), 1), 0, 1)
    return fine, np.dstack([(np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8) for c in (camera, fine, front)])


def back_of(photo, fine):
    """Pinggiran tiap objek diganti dengan apa yang ada tepat di belakangnya, dipantulkan supaya teksturnya tetap ada."""
    size = BACK_W, round(BACK_W * photo.height / photo.width)
    rgb = np.asarray(photo.resize(size, Image.LANCZOS), np.float32)
    d = resize(fine, size)
    h, w = d.shape
    yy, xx = np.mgrid[0:h, 0:w]
    best, y, x = np.full((h, w), 1e9), yy.copy(), xx.copy()
    behind = np.minimum(d - 0.05, (d + slide(d, 20, np.min)) / 2)
    # Dari tiap piksel, cari ke segala arah: mana piksel terdekat yang jelas lebih jauh dari kamera?
    for angle in np.arange(0, 2 * np.pi, np.pi / 12):
        for step in range(1, 40, 2):
            sy = np.clip(yy + round(step * np.sin(angle)), 0, h - 1)
            sx = np.clip(xx + round(step * np.cos(angle)), 0, w - 1)
            hit = (step < best) & (d[sy, sx] < behind)
            best = np.where(hit, step, best)
            # Maju sedikit melewati tepi, lalu sejauh jarak tadi lagi (pantulan) kalau masih sama jauhnya.
            for reach in (step + 4, 2 * step + 4):
                ty = np.clip(yy + round(reach * np.sin(angle)), 0, h - 1)
                tx = np.clip(xx + round(reach * np.cos(angle)), 0, w - 1)
                fits = hit & (d[ty, tx] < behind)
                y, x = np.where(fits, ty, y), np.where(fits, tx, x)
    near = (best < 1e9).astype(np.float32)
    out = rgb[y, x]
    # Bagian yang diisi dihaluskan sedikit; bagian asli tidak disentuh.
    soft = np.dstack([box(out[..., k], 3) for k in range(3)])
    blend = np.clip(box(near, 1), 0, 1)[..., None]
    return np.clip(out * (1 - blend) + soft * blend + 0.5, 0, 255).astype(np.uint8)


def main():
    names = sys.argv[1:] or list(SCENES)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 5
    nets = []
    for file, url in MODELS.items():
        path = CACHE / file
        if not path.exists():
            CACHE.mkdir(parents=True, exist_ok=True)
            print(f"Mengunduh {file}…", flush=True)
            urllib.request.urlretrieve(url, path)
        nets.append(ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"]))
    net, cut = nets
    OUT.mkdir(parents=True, exist_ok=True)
    for name in names:
        started = time.time()
        photo = Image.open(PHOTOS / f"{name}.webp").convert("RGB")
        fine, maps = maps_of(cut, name, photo, depth_of(net, photo))
        Image.fromarray(maps).save(OUT / f"{name}.avif", quality=80, subsampling="4:4:4", speed=5)
        Image.fromarray(back_of(photo, fine)).save(OUT / f"{name}-latar.webp", quality=72, method=5)
        sizes = [(OUT / f).stat().st_size // 1024 for f in (f"{name}.avif", f"{name}-latar.webp")]
        print(f"{name:24} {photo.size}  peta {sizes[0]} KB  latar {sizes[1]} KB  {time.time() - started:.1f} dtk", flush=True)


main()
