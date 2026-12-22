# Lighter copies of the fonts and photos the page loads (originals are kept; tools/adapt.ts points to these).
#   python tools/optimize_assets.py
# • fonts: TTF/OTF -> WOFF2 (same glyphs, Brotli-compressed)
# • photos: JPG -> WebP (hero and categories at their size, template photos capped at 1600 px wide)
import glob
import os
import re

from fontTools.ttLib import TTFont
from PIL import Image

FONTS = ["Fractul-Regular.ttf", "Fractul-SemiBold.ttf", "ABCMonumentGrotesk-Regular.otf", "ABCMonumentGrotesk-Medium.otf",
         "FKGroteskMonoTrial-Regular.otf"]
total_in = total_out = 0
for f in FONTS:
    src = f"assets/fonts/{f}"
    dst = os.path.splitext(src)[0] + ".woff2"
    font = TTFont(src)
    font.flavor = "woff2"
    font.save(dst)
    total_in += os.path.getsize(src); total_out += os.path.getsize(dst)
print(f"fonts {total_in // 1024} KB -> {total_out // 1024} KB")


def webp(src, max_w=None, q=80):
    dst = os.path.splitext(src)[0] + ".webp"
    im = Image.open(src).convert("RGB")
    if max_w and im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=q, method=6)
    return os.path.getsize(src), os.path.getsize(dst)


groups = {
    "hero": (sorted(glob.glob("assets/gr/hero-*.jpg")), None, 82),
    "categorias": (sorted(glob.glob("assets/gr/cat-*.jpg")), None, 82),
    # only the template photos the page actually uses
    "fotos do template": (sorted({m for m in re.findall(r"assets/img/[\w-]+\.jpg", open("template.html", encoding="utf-8").read())}), 1600, 78),
}
for name, (files, max_w, q) in groups.items():
    a = b = 0
    for f in files:
        x, y = webp(f, max_w, q); a += x; b += y
    print(f"{name}: {len(files)} arquivos, {a // 1024} KB -> {b // 1024} KB")
