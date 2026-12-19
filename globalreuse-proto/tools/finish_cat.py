# Finishes an AI category still for the "Materiais que compramos" section.
# The slot is drawn with mix-blend-mode: multiply over the page grey, so the backdrop must be pure white.
# 1. Fit a smooth surface to the backdrop (studio light falloff / vignette) and divide it out (flat field).
# 2. Push the now-even backdrop to 255, keep the objects, feather the borders to white.
# Usage: python tools/finish_cat.py <source image> <cat-name>   ->  assets/gr/<cat-name>.jpg
import sys
import numpy as np
from PIL import Image, ImageFilter


def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


src, name = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
a = np.asarray(im, float)
h, w = a.shape[:2]

# backdrop sample: bright, flat pixels on a 128x128 grid
small = im.resize((128, 128), Image.BILINEAR)
L = np.asarray(small.convert("L"), float)
edges = np.asarray(small.convert("L").filter(ImageFilter.FIND_EDGES), float)
grow = np.asarray(Image.fromarray(((L < 175) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9)), float) > 0
mask = (L > 175) & (edges < 6) & ~grow
yy, xx = np.mgrid[0:128, 0:128] / 127.0
terms = lambda x, y: np.stack([x**i * y**j for i in range(4) for j in range(4 - i)], -1)
coef, *_ = np.linalg.lstsq(terms(xx[mask], yy[mask]), L[mask], rcond=None)
Y, X = np.mgrid[0:h, 0:w]
surf = terms(X / (w - 1), Y / (h - 1)) @ coef
a = a * (252 / np.clip(surf, 120, 255))[..., None]

lum = a.mean(2, keepdims=True)
a = a + (255 - a) * ss(222, 246, lum)
y = np.arange(h)[:, None] / h
x = np.arange(w)[None, :] / w
d = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))[..., None]
a = a + (255 - a) * (1 - ss(0.0, 0.08, d))
out = f"assets/gr/{name}.jpg"
Image.fromarray(np.clip(a, 0, 255).round().astype("uint8")).save(out, quality=95)
bg = a.mean(2)[np.asarray(Image.fromarray(mask.astype("uint8") * 255).resize((w, h))) > 0]
print(out, f"{w}x{h}", "backdrop min", int(bg.min()), "p1", int(np.percentile(bg, 1)), "samples", int(mask.sum()))
