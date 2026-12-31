"""Suara situs: danau, kabin kereta, enam kota, malam hari, dan melodi tiap stasiun.

public/suara/*.m4a     hasilnya. Baru diunduh kalau pengunjung menekan tombol suara
src/sound/tapes.json   panjang tiap rekaman, dipakai oleh src/sound/mixer.ts

Bahannya rekaman CC0 dari Freesound (daftar TAKES), diunduh sekali ke node_modules/.cache/suara.
Melodinya disusun di naskah ini dan dimainkan oleh rekaman taishogoto, alat musik petik Jepang. Satu-satunya lagu
yang sudah ada adalah "Sakura Sakura", lagu rakyat dari zaman Edo.

Jalankan: python scripts/build-sound.py [nama ...]   (butuh numpy dan ffmpeg)
"""
import json
import subprocess
import sys
import urllib.request
from functools import cache
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

ROOT = Path(__file__).resolve().parent.parent
OUT, TAPES, CACHE = ROOT / "public/suara", ROOT / "src/sound/tapes.json", ROOT / "node_modules/.cache/suara"
SR = 48000
PAD = 0.25  # detik yang diulang di kedua ujung putaran, supaya jeda dari pengodean AAC tidak terdengar

# nama: (nomor di Freesound, nomor perekamnya). Nama perekam dan halamannya ada di src/content/credits.ts.
TAKES = {
    "danau": (390287, 6132202),
    "uguisu": (524526, 4365231),
    "kabin": (872228, 19256798),
    "peron": (17209, 21830),
    "urayasu": (39052, 21830),
    "tokyo": (18443, 21830),
    "shibuya": (31791, 21830),
    "kiyomizu": (13650, 21830),
    "tojiin": (46193, 21830),
    "lonceng": (397352, 3200265),
    "kenrokuen": (67114, 21830),
    "mokugyo": (607215, 541139),
    "osaka": (785169, 5522272),
    "serangga": (365257, 179538),
    "hujan": (75069, 384438),
    "cap": (470710, 9906084),
    "taishogoto": (678381, 14784311),
}


# ---------- alat ----------

@cache
def tape(name):
    """Seluruh rekaman asli: (sampel, 2). Dibaca utuh, karena letak yang diminta di tengah berkas MP3 bisa meleset lebih dari sedetik."""
    number, owner = TAKES[name]
    path = CACHE / f"{number}.mp3"
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        url = f"https://cdn.freesound.org/previews/{number // 1000}/{number}_{owner}-hq.mp3"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
            path.write_bytes(r.read())
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def take(name, start=0.0, end=None):
    """Potongan dari detik start sampai end."""
    return tape(name)[seconds(start) : None if end is None else seconds(end)].astype(np.float64)


db = lambda v: 10 ** (v / 20)
level = lambda x: 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)
seconds = lambda s: int(round(s * SR))
silence = lambda s: np.zeros((seconds(s), 2))


def tone(x, low=None, high=None, bumps=(), steep=2):
    """Membuang suara di bawah low dan di atas high, lalu menaikkan atau menurunkan daerah tertentu: (Hz, dB, lebar dalam oktaf)."""
    size = 1 << int(np.ceil(np.log2(len(x) + SR // 4)))
    f = np.fft.rfftfreq(size, 1 / SR)
    f[0] = 1e-3
    g = np.ones_like(f)
    if low:
        g /= np.sqrt(1 + (low / f) ** (2 * steep))
    if high:
        g /= np.sqrt(1 + (f / high) ** (2 * steep))
    for hz, gain, wide in bumps:
        g *= db(gain * np.exp(-((np.log2(f / hz) / wide) ** 2)))
    return np.fft.irfft(np.fft.rfft(x, size, axis=0) * g[:, None], size, axis=0)[: len(x)]


def smooth(v, n):
    """Rata-rata bergerak dengan jendela Hann selebar n."""
    n = max(3, n | 1)
    w = np.hanning(n + 2)[1:-1]
    return np.convolve(np.pad(v, n // 2, mode="reflect" if len(v) > n else "edge"), w / w.sum(), "valid")


BLOCK = 240  # 5 milidetik


def blocks(x):
    """Tenaga per 5 milidetik."""
    n = len(x) // BLOCK
    return np.square(x[: n * BLOCK]).reshape(n, BLOCK, -1).mean((1, 2))


def follow(x, gain):
    """Mengalikan suara dengan besar yang dihitung per 5 milidetik."""
    at = (np.arange(len(gain)) + 0.5) * BLOCK
    return x * np.interp(np.arange(len(x)), at, gain)[:, None]


def even(x, amount, window=2.0, most=9):
    """Meratakan keras dan pelan yang berubah lambat, supaya tidak ada bagian yang tiba-tiba menonjol."""
    e = np.sqrt(smooth(blocks(x), int(window * SR / BLOCK)) + 1e-14)
    return follow(x, np.clip((np.median(e) / e) ** amount, db(-most), db(most)))


def soften(x, over=8):
    """Meredam hentakan yang lebih dari sekian dB di atas rata-ratanya: percikan, langkah kaki, pintu."""
    n = len(x) // BLOCK
    peak = np.abs(x[: n * BLOCK]).reshape(n, BLOCK, -1).max((1, 2))
    peak = sliding_window_view(np.pad(peak, 4, mode="edge"), 9).max(1)
    limit = db(level(x) + over)
    return follow(x, smooth(np.minimum(1, limit / (peak + 1e-9)), 9))


def loop(x, length, fade):
    """Putaran tanpa sambungan: ekornya dilebur ke kepalanya."""
    n, f = seconds(length), seconds(fade)
    assert len(x) >= n + f, f"rekamannya kurang panjang: {len(x) / SR:.1f} s"
    y, t = x[:n].copy(), (np.linspace(0, 1, f) * np.pi / 2)[:, None]
    y[:f] = x[:f] * np.sin(t) + x[n : n + f] * np.cos(t)
    return y


def spread(y, near=0.35):
    """Rekaman mono dilebarkan: tiap telinga juga mendengar saat yang lain dari putaran yang sama. near: bagian yang tetap di tengah."""
    m, a, b = y.mean(1), np.sqrt(near), np.sqrt(1 - near)
    return np.stack([a * m + b * np.roll(m, int(len(m) * 0.31)), a * m + b * np.roll(m, int(len(m) * 0.67))], 1)


def frames(x, size, hop):
    w = np.hanning(size + 1)[:-1]
    x = np.pad(x, (size, size))
    return np.fft.rfft(sliding_window_view(x, size)[::hop] * w, axis=1)


def unframe(X, size, hop, n):
    w = np.hanning(size + 1)[:-1]
    y, total = np.zeros(len(X) * hop + size), np.zeros(len(X) * hop + size)
    for i, part in enumerate(np.fft.irfft(X, size, axis=1)):
        y[i * hop : i * hop + size] += part * w
        total[i * hop : i * hop + size] += w * w
    return (y / np.maximum(total, 1e-6))[size : size + n]


def clean(x, over=2.2, floor=0.05, size=1024):
    """Memisahkan suara dari desis dan lalu lintas di belakangnya. Yang tidak melebihi derau dasar di nadanya dikecilkan sampai floor."""
    m = x.mean(1)
    X = frames(m, size, size // 4)
    a = np.abs(X)
    base = np.percentile(a, 60, axis=0, keepdims=True) * over
    g = np.clip((a / (base + 1e-12) - 0.75) * 2, 0, 1)
    # Lubang kecil di antara nada ditutup, dan titik yang berdiri sendiri dibuang: itulah yang biasanya terdengar bergemericik.
    pad = np.pad(g, ((3, 3), (2, 2)), mode="edge")
    near = sliding_window_view(pad, (7, 5))
    g = near.mean((2, 3)) ** 0.7
    g = np.clip(g * 2.4, floor, 1)
    y = unframe(X * g, size, size // 4, len(m))
    return np.stack([y, y], 1)


@cache
def room(length, dark=2600, early=0.03, seed=3):
    """Gema buatan: derau yang memudar, nada tinggi memudar lebih cepat. Dipakai untuk memberi jarak dan ruang."""
    rng = np.random.default_rng(seed)
    n = seconds(length)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for lo, hi, last in ((90, 350, 0.85), (350, 1200, 1.0), (1200, 3500, 0.72), (3500, 9000, 0.4)):
        ir += tone(rng.standard_normal((n, 2)), lo, hi, steep=3) * np.exp(-6.9 * t / (length * last))[:, None] / (1 + (lo / dark) ** 2)
    ir *= np.minimum(1, t / early)[:, None]
    return ir / np.sqrt(np.square(ir).sum(0))


def echo(x, ir, mix, tail=None):
    """Menambahkan gema sebesar mix. tail: detik yang ditambahkan di belakang untuk ekor gemanya."""
    n = len(x) + (len(ir) if tail is None else seconds(tail))
    size = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    far = np.fft.irfft(np.fft.rfft(x, size, axis=0) * np.fft.rfft(ir, size, axis=0), size, axis=0)
    y = np.zeros((n, 2))
    y[: len(x)] = x
    y[: min(n, size)] += far[:n] * mix
    return y


def ends(x, up=0.01, down=0.4):
    """Naik dan turun dari diam di kedua ujungnya."""
    a, b = seconds(up), seconds(down)
    x = x.copy()
    x[:a] *= (np.sin(np.linspace(0, np.pi / 2, a)) ** 2)[:, None]
    x[-b:] *= (np.cos(np.linspace(0, np.pi / 2, b)) ** 2)[:, None]
    return x


def speed(x, rate):
    """Diputar lebih cepat atau lambat. rate: satu angka, atau laju untuk tiap sampel hasilnya."""
    at = np.arange(0, len(x) - 1, rate) if np.isscalar(rate) else np.cumsum(rate) - rate[0]
    at = at[at < len(x) - 2]
    # Nada di atas batas dengar baru dibuang dulu supaya tidak berbalik turun menjadi derau.
    top = float(np.max(rate))
    x = tone(x, high=0.42 * SR / top, steep=8) if top > 1 else x
    i, f = at.astype(int), (at % 1)[:, None]
    p0, p1, p2, p3 = (x[np.clip(i + k, 0, len(x) - 1)] for k in (-1, 0, 1, 2))
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))


def loudness(x, short=False):
    """Kerasnya menurut telinga (ITU-R BS.1770), dalam LUFS. short: bagian 0,4 detik yang paling keras."""
    size = 1 << int(np.ceil(np.log2(len(x) + SR)))
    z = np.exp(-2j * np.pi * np.fft.rfftfreq(size))
    shelf = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z**2) / (1 - 1.69065929318241 * z + 0.73248077421585 * z**2)
    cut = (1 - 2 * z + z**2) / (1 - 1.99004745483398 * z + 0.99007225036621 * z**2)
    y = np.fft.irfft(np.fft.rfft(x, size, axis=0) * (shelf * cut)[:, None], size, axis=0)[: len(x)]
    w, h = seconds(0.4), seconds(0.1)
    if len(y) < w:
        y = np.pad(y, ((0, w - len(y)), (0, 0)))
    total = np.concatenate([np.zeros((1, 2)), np.cumsum(np.square(y), 0)])
    at = np.arange(0, len(y) - w + 1, h)
    p = ((total[at + w] - total[at]) / w).sum(1)
    lufs = lambda v: -0.691 + 10 * np.log10(v + 1e-15)
    if short:
        return lufs(p.max())
    p = p[lufs(p) > -70]
    return lufs(p[lufs(p) > lufs(p.mean()) - 10].mean()) if len(p) else -99


def at_level(x, lufs, short=False, most=-3.0):
    """Disetel ke satu tingkat keras, dengan puncak tidak lebih dari most dBFS."""
    x = x * db(lufs - loudness(x, short))
    top = 20 * np.log10(np.abs(x).max())
    if top > most:
        limit = db(most)
        n = len(x) // BLOCK
        peak = np.abs(x[: n * BLOCK]).reshape(n, BLOCK, -1).max((1, 2))
        peak = sliding_window_view(np.pad(peak, 4, mode="edge"), 9).max(1)
        x = np.clip(follow(x, smooth(np.minimum(1, limit / (peak + 1e-9)), 7)), -limit * 1.05, limit * 1.05)
    return x


# ---------- taishogoto ----------

# Detik tiap nada mulai dipetik di rekamannya, dari C4 naik setengah nada sampai D#6.
STRUCK = [0.29, 7.71, 14.52, 21.81, 29.13, 35.48, 42.41, 50.22, 57.20, 64.02, 70.22, 76.21, 82.14, 88.89, 95.14, 101.05, 106.38, 111.59, 116.57, 122.25, 129.41, 135.55, 142.30, 148.89, 156.98, 162.66, 168.13, 175.11]
RINGS = 4.15  # detik tiap nada boleh berdengung. Sesudahnya terdengar jari pemain meredam senarnya
NAMES = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def key(name):
    """'D5' menjadi nomor MIDI."""
    return NAMES[name[:-1]] + 12 * (int(name[-1]) + 1)


@cache
def string(midi):
    """Satu nada, disetel tepat dan dibuat sama kerasnya dengan nada lain. Nada di bawah C4 diturunkan satu oktaf dari rekaman di atasnya."""
    if midi < 60:
        return speed(string(midi + 12), 0.5)
    i = midi - 60
    x = tone(take("taishogoto", STRUCK[i] - 0.012, STRUCK[i] + RINGS), low=95)
    start = seconds(0.25)
    part = x[start : start + 65536].mean(1) * np.hanning(65536)
    m, f, want = np.abs(np.fft.rfft(part, 1 << 19)), np.fft.rfftfreq(1 << 19, 1 / SR), 440 * 2 ** ((midi - 69) / 12)
    zone = (f > want * 0.96) & (f < want * 1.04)
    x = speed(x, want / f[zone][np.argmax(m[zone])])
    return ends(x / np.sqrt(np.mean(np.square(x[: seconds(0.5)]))), 0.002, 1.3)


def pluck(events, length, rng, bright=1.0):
    """Memainkan daftar petikan: (detik, nada atau beberapa nada, kuat 0-1)."""
    y = silence(length)
    for when, notes, force in events:
        for k, name in enumerate(notes.split()):
            midi = key(name)
            # Makin pelan dipetik, makin redup bunyinya.
            x = tone(string(midi), high=(900 + 5200 * force**1.3) * bright, steep=1, bumps=((2900, -4, 0.8),))
            at = seconds(max(0, when + k * 0.028 + rng.normal(0, 0.005)))
            x = x[: len(y) - at]
            side = np.clip((midi - 72) * 0.022, -0.3, 0.3)
            y[at : at + len(x)] += x * (force * rng.uniform(0.94, 1.04)) * np.sqrt([1 - side, 1 + side])
    return y


def glow(notes, length, rng, dark=1500):
    """Nada petik yang direntang menjadi hamparan panjang: warna bunyinya tetap, saat dipetiknya hilang."""
    size, hop = seconds(0.6), seconds(0.15)
    n = seconds(length)
    y = np.zeros((n + size * 2, 2))
    w = np.hanning(size)
    for name in notes.split():
        x = tone(string(key(name)), high=dark, steep=2).mean(1)
        a = seconds(0.2)
        colour = np.abs(np.fft.rfft(np.stack([x[a + s : a + s + size] * w for s in range(0, seconds(0.6), hop)]), axis=1)).mean(0)
        part = np.zeros_like(y)
        for at in range(0, n + size, hop):
            for side in (0, 1):
                part[at : at + size, side] += np.fft.irfft(colour * np.exp(2j * np.pi * rng.random(len(colour))), size) * w
        y += part / np.sqrt(np.mean(np.square(part)))
    return y[size // 2 : size // 2 + n]


def song(events, length, chords=(), seed=1, wet=0.32, bright=1.0, under=0.16):
    """Petikan dengan gema aula, di atas hamparan nada yang mengembang pelan. chords: (mulai, lama, nada)."""
    rng = np.random.default_rng(seed)
    y = pluck(events, length, rng, bright)
    for when, last, notes in chords:
        g = glow(notes, last, rng)
        t = np.linspace(0, 1, len(g))
        at = seconds(when)
        g = g[: len(y) - at] * (np.minimum(1, t / 0.35) * np.minimum(1, (1 - t) / 0.55))[: len(y) - at, None] ** 1.5
        y[at : at + len(g)] += g * under
    return ends(tone(echo(y, room(2.9), wet, 0)[: len(y)], low=110, high=9000), 0.003, 1.1)


# ---------- rekaman ----------

LOOPS, SHOTS = {}, {}


def bed(length, lufs, kbps=96):
    """Mendaftarkan satu putaran."""
    return lambda make: LOOPS.setdefault(make.__name__, (make, length, lufs, kbps))


def shot(lufs, kbps=96, slots=None):
    """Mendaftarkan bunyi sekali jalan. slots: beberapa bunyi dalam satu berkas, masing-masing sepanjang sekian detik."""
    return lambda make: SHOTS.setdefault(make.__name__, (make, lufs, kbps, slots))


@bed(19, -31)
def danau(length):
    """Riak Danau Biwa. Percikannya dijinakkan supaya tenang, naik-turunnya dibiarkan."""
    x = soften(even(tone(take("danau", 0.2, 23.4), 130, 6500, ((3000, -3, 1.2),)), 0.35), 8)
    return spread(loop(x, length, 4), 0.45)


@bed(14, -33, 56)
def kabin(length):
    """Di dalam Shinkansen: dengung badan kereta, ditambah desir angin halus di kaca yang tidak tertangkap mikrofonnya."""
    hum = spread(loop(tone(even(take("kabin", 2.6, 30.4), 0.5), 60, 1400), length, 3), 0.4)
    wind = np.random.default_rng(5).standard_normal((seconds(length + 3), 2))
    wind = loop(tone(wind, 260, 1300, ((620, 4, 0.7),), steep=1), length, 3)
    return hum / np.sqrt(np.mean(hum**2)) + wind / np.sqrt(np.mean(wind**2)) * 0.5


@bed(5, -27)
def laju(length):
    """Shinkansen yang lewat dengan kecepatan penuh, dengan detak roda di sambungan rel. Hanya terdengar selama perjalanan."""
    rush = loop(even(tone(take("peron", 36.9, 43.1), 110, 6000), 0.8, 0.8), length, 1.1)
    beat = speed(even(tone(take("peron", 13.0, 20.4), 90, 2600), 0.7, 1.4), 1.15)
    return rush + loop(beat, length, 1.1) * db(level(rush) - level(beat) + 1)


@bed(20.5, -30)
def urayasu(length):
    """Pantai musim panas dengan suara tonggeret di kejauhan."""
    return loop(soften(even(tone(take("urayasu", 0.8, 25.6), 120, 9000), 0.6), 8), length, 4)


@bed(19.5, -30)
def tokyo(length):
    """Trotoar Ginza."""
    x = soften(even(tone(take("tokyo", 0.8, 24.7), 130, 8000, ((250, -3, 1), (2600, 2, 1))), 0.4), 8)
    y = loop(x, length, 4)
    return y + np.roll(y[:, ::-1], len(y) // 2, 0) * 0.5


@bed(23, -30)
def shibuya(length):
    """Penyeberangan Shibuya: langkah dan percakapan ribuan orang."""
    return loop(soften(even(tone(take("shibuya", 44.0, 71.2), 140, 9000, ((250, -3, 1),)), 0.5), 7), length, 4)


@bed(14, -31)
def kyoto(length):
    """Langkah di panggung kayu Kuil Kiyomizu, dan lantai Kuil Tojiin yang berdecit seperti burung saat diinjak."""
    steps = spread(loop(soften(even(tone(take("kiyomizu", 0.9, 19.0), 110, 7000, ((180, -2, 1),)), 0.5), 8), length, 4), 0.45)
    floor = loop(soften(even(tone(take("tojiin", 1.9, 19.9), 900, 7500), 0.6), 7), length, 4)
    return steps + floor * db(level(steps) - level(floor) - 7)


@bed(14, -31)
def nara(length):
    """Aliran air di taman Jepang, dengan angin pelan di dedaunan."""
    # Diputar sedikit lebih lambat supaya alirannya terdengar lebih dalam, bukan mendesis.
    water = tone(speed(take("kenrokuen", 2.2, 20.4), 0.82), 150, 4200, ((700, 3, 1), (3500, -4, 1)), steep=1)
    water = loop(soften(even(water, 0.5), 8), length, 4)
    rng = np.random.default_rng(11)
    leaves = tone(rng.standard_normal((seconds(length), 2)), 700, 5200, steep=1)
    t = np.arange(len(leaves)) / len(leaves) * 2 * np.pi
    sway = np.stack([0.5 + 0.3 * np.sin(t * 2 + p) + 0.2 * np.sin(t * 5 + p * 2) for p in (0.4, 1.7)], 1)
    leaves *= np.clip(sway, 0.05, 1) ** 1.5
    return water + leaves * db(level(water) - level(leaves) - 5)


@bed(18, -30)
def osaka(length):
    """Jalan yang ramai di Osaka."""
    x = soften(even(tone(take("osaka", 51.8, 74.2), 140, 9000, ((250, -3, 1), (2600, 2, 1))), 0.5), 7)
    return loop(x, length, 4)


@bed(15, -35)
def malam(length):
    """Serangga musim gugur di kejauhan, dan air danau yang hampir diam."""
    # Satu serangga berdengung tetap di 2,6 kHz. Didiamkan hampir seluruhnya, karena nada yang tidak pernah putus melelahkan telinga.
    x = tone(take("serangga", 1, 20.2), 1500, 7000, ((2630, -18, 0.16), (4450, -5, 0.4)))
    bugs = loop(echo(even(x, 0.4), room(1.6), 0.8, 0), length, 4)
    water = spread(loop(soften(even(tone(take("danau", 0.2, 22), 140, 1500), 0.75), 5), length, 4), 0.3)
    return bugs / np.sqrt(np.mean(bugs**2)) * 0.55 + water / np.sqrt(np.mean(water**2))


@bed(14, -33)
def hujan(length):
    """Hujan di beranda rumah di Nakano, Tokyo."""
    return loop(even(tone(take("hujan", 0.5, 18.6), 220, 9000, ((4000, -3, 1),)), 0.5), length, 4)


@bed(26, -33, 64)
def fajar(length):
    """Hamparan nada untuk danau saat fajar dan malam: empat akor yang saling melebur, dibuat dari petikan taishogoto yang direntang."""
    rng, y, last = np.random.default_rng(21), silence(length), length / 4
    # Jarak antarnadanya lebar. Dua nada yang berdempetan akan bergetar kasar kalau dibunyikan terus.
    for i, notes in enumerate(("D3 A3 D4 A4 D5", "G3 D4 G4 B4", "E3 B3 E4 G4 B4", "A3 E4 A4 E5")):
        g = glow(notes, last * 2, rng, dark=620)
        t = np.linspace(-1, 1, len(g))[:, None]
        at = (np.arange(len(g)) + seconds(i * last)) % len(y)
        y[at] += g * np.cos(t * np.pi / 2) ** 2
    return tone(np.tile(y, (3, 1)), 120, 2200)[len(y) : 2 * len(y)]


@shot(-25, 64, 3.6)
def uguisu():
    """Empat kicau burung uguisu, penanda musim semi di Jepang, dengan gema lembah."""
    out = []
    for start, end in ((0.75, 2.45), (11.55, 12.8), (28.5, 30.2), (53.7, 55.4)):
        lead = min(start, 1.5)
        x = clean(tone(take("uguisu", start - lead, end + 1.5), 1150, 6000, steep=4))[seconds(lead) : seconds(lead + end - start)]
        x = ends(x / np.sqrt(np.mean(np.square(x)) + 1e-12), 0.08, 0.25)
        out.append(ends(echo(tone(x, high=5200), room(1.3, seed=9), 0.3, 1.5)[: seconds(3.6)], 0.02, 0.5))
    return out


@shot(-24)
def datang():
    """Kereta datang dan berhenti di depan pengunjung. Lajunya turun mengikuti gambar di beranda (board di src/scene/train/ride.ts)."""
    t = np.arange(seconds(2.3)) / SR
    slow = np.clip(1 - t / 1.86, 0, 1)
    wheels = speed(even(tone(take("peron", 13.05, 19), 80, 5500), 0.5, 1.2), 0.5 + 1.15 * slow)
    rush = speed(tone(take("peron", 36.2, 43), 120, 5000), 0.45 + 0.75 * slow)[: len(t)]
    n = min(len(wheels), len(rush))
    slow = slow[:n, None]
    x = wheels[:n] / np.sqrt(np.mean(wheels[: SR // 2] ** 2)) * slow**0.7 + rush[:n] / np.sqrt(np.mean(rush[: SR // 2] ** 2)) * 0.8 * slow**1.4
    return ends(tone(echo(ends(x, 0.28, 0.3), room(1.8), 0.22, 1.3), low=80, high=7000), 0.05, 0.9)


@shot(-24)
def lonceng():
    """Lonceng kuil yang dipukul dari jauh. Dengungnya terlalu rendah untuk pengeras suara HP, jadi nada di atasnya dikuatkan sedikit."""
    x = tone(take("lonceng", 0.25, 15), 45, 3000, steep=2)
    low = tone(x, high=170, steep=3)
    rich = np.tanh(low / (np.sqrt(np.mean(low**2)) * 1.4)) * np.sqrt(np.mean(low**2))
    x = tone(x, bumps=((75, -7, 0.8), (420, 3, 1.2))) + tone(rich, 150, 700, steep=3) * 1.8
    # Sesudah nada tingginya habis, yang tersisa di sana hanya angin di mikrofon.
    air = tone(x, low=420, steep=4)
    x = x - air + air * np.exp(-np.maximum(0, np.arange(len(x)) / SR - 1.8) / 0.9)[:, None]
    return ends(echo(x, room(2.6), 0.35, 0), 0.004, 5)


@shot(-29)
def kayu():
    """Ketukan mokugyo dari Gunung Koya, diturunkan nadanya supaya terdengar seperti pancuran bambu di taman kuil."""
    x = speed(tone(take("mokugyo"), 200), 0.56)
    x = x[max(0, np.argmax(np.abs(x).max(1) > np.abs(x).max() * 0.05) - 100) :][: seconds(0.9)]
    return ends(echo(tone(ends(x, 0.001, 0.2), high=3800), room(1.4, seed=9), 0.4, 1.1), 0.001, 0.6)


@shot(-23)
def cap():
    """Stempel kayu yang ditekan ke kertas."""
    x = tone(take("cap", 0.6, 1.3), 90, 7000)
    return ends(x[max(0, np.argmax(np.abs(x).max(1) > np.abs(x).max() * 0.08) - 60) :][: seconds(0.5)], 0.001, 0.25)


@shot(-24, 80)
def nyala():
    """Dua petikan sebagai tanda suaranya sudah menyala. Kecil, jadi langsung terdengar begitu tombolnya ditekan."""
    return ends(song([(0, "D5", .7), (.17, "A5", .85)], 2.2, seed=9, wet=0.45), 0.002, 0.9)


# Di Jepang tiap stasiun punya melodinya sendiri. Keenam melodi ini disusun untuk situs ini, bukan tiruan melodi stasiun aslinya.

@shot(-23)
def tiba_urayasu():
    """Riang seperti kotak musik, tiga ketuk."""
    b = 0.36
    tune = [(0, "G4", .75), (1, "B4", .6), (2, "D5", .7), (3, "G5", .95), (5, "E5", .65), (6, "D5", .8), (7, "E5", .6), (8, "B4", .6), (9, "D5", .85), (12, "G5", .5)]
    base = [(0, "G3", .5), (3, "C4 G4", .4), (6, "G3 D4", .4), (9, "G3 D4", .45)]
    return song([(t * b, n, f) for t, n, f in tune + base], 7.4, [(0, 6.6, "G3 D4 B4")], seed=1)


@shot(-23)
def tiba_tokyo():
    """Lebar dan tenang, seperti aula stasiun besar."""
    b = 0.62
    tune = [(0, "D4 A4", .8), (1, "D5", .75), (2, "E5", .8), (2.75, "F#5", .7), (3.5, "A5", 1), (6, "D5 A5", .4)]
    base = [(0, "D3", .6), (2, "A3 E4", .45), (3.5, "D3 A3 D4", .55)]
    return song([(t * b, n, f) for t, n, f in tune + base], 7.6, [(0, 3, "D3 A3 D4"), (1.9, 5, "D3 A3 F#4 A4")], seed=2, wet=0.4)


@shot(-23)
def tiba_shibuya():
    """Cepat dan melompat, seperti lampu penyeberangan yang baru hijau."""
    b = 0.118
    tune = [(0, "B4", .8), (3, "D5", .7), (6, "E5", .85), (8, "E5", .55), (10, "G5", .9), (13, "A5", .95), (16, "G5", .7), (19, "E5", .75), (22, "D5", .7), (24, "E5", .95)]
    base = [(0, "E3 B3", .5), (6, "E4", .4), (10, "G3 D4", .5), (16, "A3 E4", .5), (24, "E3 B3 G4 B4", .5)]
    return song([(t * b, n, f) for t, n, f in tune + base], 6.6, [(0, 2.6, "E3 B3 G4"), (2.2, 4.4, "E3 B3 E4 G4")], seed=3)


@shot(-23)
def tiba_kyoto():
    """Tangga nada miyako-bushi, bebas dan perlahan seperti pembukaan lagu koto."""
    tune = [(0, "D5", .9), (.95, "A4", .6), (1.42, "Bb4", .7), (1.84, "A4", .55), (2.62, "G4", .5), (3.0, "Eb4", .6), (3.75, "D4 A4", .75), (4.75, "D5", .4), (5.0, "D5", .3), (5.2, "D5", .24)]
    base = [(0, "D3 A3", .5), (3.75, "D3", .55)]
    return song(tune + base, 8.2, [(0, 7.8, "D3 A3 D4")], seed=4, wet=0.42, under=0.12)


@shot(-23)
def tiba_nara():
    """Pelan seperti lagu pengantar tidur."""
    b = 0.5
    tune = [(0, "D4", .6), (1, "G4", .65), (2, "A4", .65), (3, "B4", .7), (4, "D5", .85), (6.5, "A4", .6), (7.5, "B4", .65), (8.5, "G4", .7)]
    base = [(0, "G3", .5), (4, "D4 G4", .35), (6.5, "D3", .4), (8.5, "G3 D4", .5)]
    return song([(t * b, n, f) for t, n, f in tune + base], 8.4, [(0, 4, "G3 D4 G4"), (3, 5.2, "G3 D4 B4")], seed=5, wet=0.4, bright=.85)


@shot(-23)
def tiba_osaka():
    """Ramai seperti musik festival, dengan ayunan."""
    b = 0.31
    tune = [(0, "G4", .8), (.66, "G4", .5), (1, "A4", .7), (1.66, "B4", .7), (2, "D5", .95), (2.66, "B4", .6), (3, "D5", .75), (3.66, "E5", .8), (4, "G5", 1), (5, "E5", .7), (5.66, "D5", .65), (6, "E5", .8), (6.66, "D5", .6), (7, "B4", .7), (8, "G4 D5 G5", .9)]
    base = [(0, "G3 D4", .55), (2, "G3 D4", .5), (4, "C4 G4", .5), (6, "D4 A4", .5), (8, "G3 D4", .6)]
    return song([(t * b, n, f) for t, n, f in tune + base], 6.8, [(0, 2.8, "G3 D4 B4"), (2.2, 4.4, "G3 D4 G4")], seed=6)


@shot(-25)
def sakura():
    """Sakura Sakura: baris pertama, kedua, dan penutupnya."""
    b = 0.7
    tune = [
        (0, "D5", .7), (1, "D5", .65), (2, "E5", .85), (4, "D5", .7), (5, "D5", .65), (6, "E5", .85),
        (8, "D5", .65), (9, "E5", .7), (10, "F5", .8), (11, "E5", .7), (12, "D5", .7), (13, "E5", .6), (13.5, "D5", .5), (14, "Bb4", .75),
        (16, "A4", .65), (17, "Bb4", .7), (18, "E5", .8), (18.5, "D5", .55), (19, "Bb4", .65), (20.2, "A4", .8),
    ]
    base = [(0, "D3 A3", .5), (2, "A3 E4", .35), (4, "D3 A3", .5), (6, "A3 E4", .35), (8, "D3 A3", .5), (10, "D4", .3), (12, "D3 A3", .45), (14, "Bb3 F4", .4), (16, "A3 E4", .45), (18, "Bb3", .4), (20.2, "A3 E4", .55), (21.2, "A4", .3)]
    chords = [(0, 5.4, "D3 A3 D4"), (4.4, 5.6, "D3 A3 F4"), (9.2, 4, "Bb3 D4 F4"), (12.4, 6.6, "A3 E4 A4")]
    return song([(t * b, n, f) for t, n, f in tune + base], 19.4, chords, seed=7, wet=0.42, bright=.9, under=0.13)


@shot(-26, 80, 6)
def frasa():
    """Lima kalimat pendek untuk danau. Dipilih acak dan jarang, jadi tidak pernah terdengar sebagai lagu yang diulang."""
    lines = [
        [(0, "D5", .7), (.75, "A4", .5), (1.5, "B4", .55), (2.25, "D5", .7)],
        [(0, "G4 D5", .5), (.7, "A4", .5), (1.4, "D5", .6), (2.1, "E5", .75)],
        [(0, "E5", .7), (.6, "D5", .5), (1.2, "B4", .5), (2.2, "A4 E5", .55)],
        [(0, "A5", .65), (.85, "E5", .5), (1.7, "D5", .55), (2.7, "G4 D5", .6)],
        [(0, "D4 A4", .5), (1.1, "D5", .55), (1.7, "E5", .6), (2.3, "D5", .5), (3.1, "A4", .55)],
    ]
    return [song(line, 6, seed=30 + i, wet=0.5, bright=.8) for i, line in enumerate(lines)]


# ---------- keluaran ----------

def save(name, x, kbps):
    path = OUT / f"{name.replace('_', '-')}.m4a"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", f"{kbps}k", "-map_metadata", "-1", "-movflags", "+faststart", str(path)],
        input=x.astype(np.float32).tobytes(), check=True,
    )
    return path.stat().st_size


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tapes = json.loads(TAPES.read_text("utf8")) if TAPES.exists() else {}
    names = [n.replace("-", "_") for n in sys.argv[1:]] or [*LOOPS, *SHOTS]
    for name in names:
        if name in LOOPS:
            make, length, lufs, kbps = LOOPS[name]
            y = at_level(np.asarray(make(length)), lufs, most=-9)
            edge = seconds(PAD)
            x, info = np.concatenate([y[-edge:], y, y[:edge]]), {"loop": length}
        else:
            make, lufs, kbps, slots = SHOTS[name]
            made = make()
            if slots:
                x = np.concatenate([np.pad(p, ((0, seconds(slots) - len(p)), (0, 0))) for p in (at_level(p, lufs, True, -8) for p in made)])
                info = {"slot": slots, "count": len(made)}
            else:
                x, info = at_level(made, lufs, True, -8), {"length": round(len(made) / SR, 2)}
        size = save(name, x, kbps)
        tapes[name.replace("_", "-")] = info
        print(f"{name:14} {len(x) / SR:5.1f} s  {loudness(x):6.1f} LUFS  terkeras {loudness(x, True):6.1f}  puncak {20 * np.log10(np.abs(x).max()):6.1f} dB  {size / 1024:5.0f} KB", flush=True)
    TAPES.parent.mkdir(parents=True, exist_ok=True)
    TAPES.write_text(json.dumps(dict(sorted(tapes.items())), indent=2) + "\n", "utf8")


if __name__ == "__main__":
    main()
