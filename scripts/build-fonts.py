"""Memotong font bebas (lisensi OFL) menjadi huruf yang dipakai web ini saja, ke src/fonts.

Jalankan lagi kalau ada huruf Jepang baru di folder src.
Pakai:   pip install fonttools brotli
         python scripts/build-fonts.py
"""
import re
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
CACHE, OUT = ROOT / "node_modules/.cache/fonts", ROOT / "src/fonts"
SOURCE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
FONTS = {
    "shippori-mincho": "shipporimincho/ShipporiMincho-SemiBold.ttf",
    "zen-kaku-gothic-new": "zenkakugothicnew/ZenKakuGothicNew-Medium.ttf",
    "zen-kaku-gothic-new-tebal": "zenkakugothicnew/ZenKakuGothicNew-Bold.ttf",
}


def fetch(path):
    file = CACHE / path.replace("/", "-").replace("%5B", "-").replace("%5D", "")
    if not file.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(SOURCE + path, file)
    return file


source = "".join(f.read_text("utf-8") for f in (ROOT / "src").rglob("*.ts*"))
japanese = set(re.findall(r"[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]", source))
letters = {chr(c) for c in [*range(0x20, 0x7F), *range(0xA0, 0x100)]} | set("ı–—‘’“”…•−→") | japanese

OUT.mkdir(exist_ok=True)
for name, path in FONTS.items():
    font = TTFont(fetch(path))
    options = subset.Options(flavor="woff2", layout_features=["kern", "liga", "tnum", "palt"], name_IDs=["*"])
    cutter = subset.Subsetter(options)
    cutter.populate(text="".join(letters))
    cutter.subset(font)
    # Tanda derajat di Zen Kaku Gothic selebar huruf Jepang, sehingga "7°C" tampak berspasi. Lebarnya disamakan dengan gambarnya.
    if name != "shippori-mincho":
        left = font["hmtx"]["degree"][1]
        font["hmtx"]["degree"] = (font["glyf"]["degree"].xMax + left, left)
    file = OUT / f"{name}.woff2"
    subset.save_font(font, str(file), options)
    (OUT / f"{path.split('/')[0]}-OFL.txt").write_bytes(fetch(path.split("/")[0] + "/OFL.txt").read_bytes())
    print(f"{file.name}: {file.stat().st_size // 1024} KB, {len(font.getGlyphOrder())} huruf")
