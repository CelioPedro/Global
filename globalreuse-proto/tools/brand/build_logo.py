# Global Reuse logo concepts → assets/brand/concepts/*.svg (all letters converted to outlines).
#   python tools/brand/build_logo.py
# Canvas: symbols 256×256; lockups keep height 256. Black only at this stage (colour comes after a direction is chosen).
import math
import os

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

OUT = "assets/brand/concepts"
os.makedirs(OUT, exist_ok=True)
FRACTUL = TTFont("assets/fonts/Fractul-SemiBold.ttf")
MONO = TTFont("assets/fonts/or3nQ6H-1_WfwkMZI_qYFrcdmg.woff2")  # Geist Mono (OFL), latin subset with accents


def text_path(font, s, size, x=0.0, baseline=0.0, tracking=0.0, skip=()):
    """Outline a string. Returns (path d, advance width). Characters at indexes in `skip` leave their space empty."""
    gs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
    k = size / upm
    hmtx = font["hmtx"]
    d, pen_x = [], x
    for i, ch in enumerate(s):
        g = cmap[ord(ch)]
        if i not in skip:
            sp = SVGPathPen(gs)
            gs[g].draw(TransformPen(sp, (k, 0, 0, -k, pen_x, baseline)))
            d.append(sp.getCommands())
        pen_x += hmtx[g][0] * k + (tracking * size if i < len(s) - 1 else 0)
    return " ".join(d), pen_x - x


def advance(font, s, size, tracking=0.0):
    return text_path(font, s, size, tracking=tracking)[1]


def cap_height(font, size):
    os2 = font["OS/2"]
    return os2.sCapHeight * size / font["head"].unitsPerEm


def svg(name, w, h, body):
    open(f"{OUT}/{name}.svg", "w", encoding="utf-8").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}">{body}</svg>\n')


def P(pts):
    return "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + " Z"


def pol(cx, cy, r, deg):  # math angle (counter-clockwise, y up) → SVG point
    a = math.radians(deg)
    return cx + r * math.cos(a), cy - r * math.sin(a)


def arc_band(cx, cy, r0, r1, a0, a1):
    """Ring segment from angle a0 to a1 (degrees, counter-clockwise, y up), flat radial ends."""
    large = 1 if (a1 - a0) % 360 > 180 else 0
    p0, p1 = pol(cx, cy, r1, a0), pol(cx, cy, r1, a1)
    q1, q0 = pol(cx, cy, r0, a1), pol(cx, cy, r0, a0)
    return (f"M{p0[0]:.2f} {p0[1]:.2f} A{r1} {r1} 0 {large} 0 {p1[0]:.2f} {p1[1]:.2f} "
            f"L{q1[0]:.2f} {q1[1]:.2f} A{r0} {r0} 0 {large} 1 {q0[0]:.2f} {q0[1]:.2f} Z")


# ── A · Loop G: one heavy ring; its crossbar turns into an arrow pointing back into the circle ──────────────
def seg(cx, cy, R, t, s, e, head=False, notch=False):
    """Ring piece from angle s to e (travel towards e). head: chevron tip at e; notch: matching cut at s."""
    r, mid = R - t, R - t / 2
    d = math.degrees((t * 0.55) / mid)
    n = max(16, int(abs(e - s) / 2))
    pts = [pol(cx, cy, R, s + (e - s) * i / n) for i in range(n + 1)]
    if head:
        pts.append(pol(cx, cy, mid, e + d))
    pts += [pol(cx, cy, r, e - (e - s) * i / n) for i in range(n + 1)]
    if notch:
        pts.append(pol(cx, cy, mid, s + d))
    return P(pts)


def arrow_bar(cx, cy, R, t, x_end):
    """The G's crossbar: from the ring's right edge to x_end, ending in the same chevron as the cycle arcs (depth 0.55 t)."""
    y0, y1, my = cy - t, cy + 2, cy - t / 2      # +2 overlaps the ring end: no seam
    return P([(cx + R, y0), (x_end, y0), (x_end - t * 0.55, my), (x_end, y1), (cx + R, y1)])


def concept_a():
    cx, cy, R, r = 128, 128, 104, 64
    t = R - r                                   # stroke 40
    # ring opens at the upper right and ends level with the centre; the top terminal gets the arcs' notch
    ring = seg(cx, cy, R, t, 46, 360, notch=True)
    return f'<path d="{ring}"/><path d="{arrow_bar(cx, cy, R, t, cx - 4)}"/>'


# ── B · Bevel tile: the site's chamfered corner as a container; a square G cut out of it ──────────────────
def concept_b():
    c = 60
    tile = P([(c, 0), (256, 0), (256, 256), (0, 256), (0, c)])
    s, a, b = 30, 54, 202                       # stroke, outer box
    g = P([(a + 18, a), (b - 16, a), (b, a + 16), (b, a + s), (a + s, a + s), (a + s, b - s), (b - s, b - s),
           (b - s, 120 + s), (128, 120 + s), (128, 120), (b, 120), (b, b), (a, b), (a, a + 18)])
    return f'<path fill-rule="evenodd" d="{tile} {g}"/>'


# ── C · Return O: the O of GLOBAL is a loop with an arrowhead; the O alone is the symbol ───────────────────
def o_loop(cx, cy, R, t, gap=16, rot=90):
    """An O made of three arcs chasing each other clockwise: each head is a chevron, each tail a matching notch."""
    r, mid = R - t, R - t / 2
    d = math.degrees((t * 0.55) / mid)           # chevron depth, in degrees along the ring
    out = []
    for k in range(3):
        s = rot + k * 120 + gap / 2              # head side (clockwise = decreasing angle)
        e = s + 120 - gap                        # tail side
        n = 36
        pts = [pol(cx, cy, R, e - (e - s) * i / n) for i in range(n + 1)]          # outer edge, tail → head
        pts.append(pol(cx, cy, mid, s - d))                                         # chevron tip
        pts += [pol(cx, cy, r, s + (e - s) * i / n) for i in range(n + 1)]         # inner edge, head → tail
        pts.append(pol(cx, cy, mid, e - d))                                         # notch
        out.append(f'<path d="{P(pts)}"/>')
    return "".join(out)


def concept_c_symbol():
    return o_loop(128, 128, 104, 34)


# ── lockups ─────────────────────────────────────────────────────────────────────────────────────────────────
TAG = "GERENCIAMENTO DE RESÍDUOS"


def lockup(symbol_body, name):
    """Symbol 256 high, then wordmark + mono tagline set to the wordmark's width."""
    size = 132
    wx = 256 + 64
    word, ww = text_path(FRACTUL, "Global Reuse", size, x=wx, baseline=150, tracking=-0.01)
    tw = advance(MONO, TAG, 10, tracking=0.0)
    ts = 10 * ww / tw * 0.98
    # letter-spaced mono: solve the size that fills the width with generous tracking
    tsize = 30
    tr = (ww - advance(MONO, TAG, tsize)) / (tsize * (len(TAG) - 1))
    tag, _ = text_path(MONO, TAG, tsize, x=wx + 2, baseline=212, tracking=tr)
    svg(name, wx + ww + 8, 256, f'<g>{symbol_body}</g><path d="{word}"/><path d="{tag}"/>')


def lockup_c():
    size = 150
    cap = cap_height(FRACTUL, size)
    base = 150
    s = "GLOBAL REUSE"
    # measure the O slot, draw the rest of the word with the O left blank
    pre = advance(FRACTUL, "GL", size, tracking=0.01)
    o_w = advance(FRACTUL, "O", size)
    word, ww = text_path(FRACTUL, s, size, x=0, baseline=base, tracking=0.01, skip=(2,))
    R = cap / 2 * 1.04
    t = R * 0.44
    loop = o_loop(pre + o_w / 2, base - cap / 2, R, t, gap=20)
    tsize = 28
    tr = (ww - advance(MONO, TAG, tsize)) / (tsize * (len(TAG) - 1))
    tag, _ = text_path(MONO, TAG, tsize, x=2, baseline=214, tracking=tr)
    svg("c-lockup", ww + 4, 256, f'<path d="{word}"/>{loop}<path d="{tag}"/>')


# ── A + B ─────────────────────────────────────────────────────────────────────────────────────────────────
TILE = P([(60, 0), (256, 0), (256, 256), (0, 256), (0, 60)])


def square_loop_g():
    """Squared G (site grid) with the A idea: its crossbar is an arrow pointing back in; chamfered like the site's blocks."""
    return P([(24, 64), (64, 24), (192, 24), (232, 64), (64, 64), (64, 192), (192, 192), (192, 152), (148, 152),
              (148, 166), (102, 132), (148, 98), (148, 112), (232, 112), (232, 232), (24, 232)])


def scaled(body, k, fill):
    off = 128 * (1 - k)
    return f'<g transform="translate({off:.2f} {off:.2f}) scale({k})" fill="{fill}">{body}</g>'


def ab1():  # chamfered tile + round loop G knocked out
    return f'<path d="{TILE}"/>' + scaled(concept_a(), 0.70, "#fff")


def ab2():  # chamfered tile + squared loop G knocked out
    return f'<path d="{TILE}"/>' + scaled(f'<path d="{square_loop_g()}"/>', 0.66, "#fff")


def ab3():  # the squared loop G on its own
    return f'<path d="{square_loop_g()}"/>'


for n, fn in (("ab1", ab1), ("ab2", ab2), ("ab3", ab3)):
    svg(f"{n}-symbol", 256, 256, fn())
    lockup(fn(), f"{n}-lockup")


# ── A + C ─────────────────────────────────────────────────────────────────────────────────────────────────
def ac_symbol():
    """The A loop G, its ring cut into three chasing pieces like the C 'O' (travel: top terminal → round → arrow in)."""
    cx, cy, R, r = 128, 128, 104, 64
    t, g = R - r, 22
    cuts = [46, 46 + 105, 46 + 210, 360]          # three pieces of the 314° ring
    parts = []
    for k in range(3):
        s, e = cuts[k] + (g / 2 if k else 0), cuts[k + 1] - (g / 2 if k < 2 else 0)
        parts.append(f'<path d="{seg(cx, cy, R, t, s, e, head=k < 2, notch=True)}"/>')
    return "".join(parts) + f'<path d="{arrow_bar(cx, cy, R, t, cx - 4)}"/>'


def lockup_word(symbol_body, name, upper):
    """Symbol + wordmark whose o/O is the three-arc loop (C) + mono tagline."""
    wx = 256 + 64
    if upper:
        size, s, idx, tr = 118, "GLOBAL REUSE", 2, 0.01
        h = cap_height(FRACTUL, size)
    else:
        size, s, idx, tr = 132, "Global Reuse", 2, -0.01
        h = FRACTUL["OS/2"].sxHeight * size / FRACTUL["head"].unitsPerEm
    base = 150
    word, ww = text_path(FRACTUL, s, size, x=wx, baseline=base, tracking=tr, skip=(idx,))
    pre = advance(FRACTUL, s[:idx], size, tracking=tr) + tr * size
    o_w = advance(FRACTUL, s[idx], size)
    R = h / 2 * 1.06
    loop = o_loop(wx + pre + o_w / 2, base - h / 2, R, R * 0.46, gap=22)
    tsize = 30
    trk = (ww - advance(MONO, TAG, tsize)) / (tsize * (len(TAG) - 1))
    tag, _ = text_path(MONO, TAG, tsize, x=wx + 2, baseline=212, tracking=trk)
    svg(name, wx + ww + 8, 256, f'<g>{symbol_body}</g><path d="{word}"/>{loop}<path d="{tag}"/>')


svg("ac3-symbol", 256, 256, ac_symbol())
lockup_word(concept_a(), "ac1-lockup", upper=True)    # A symbol + GLOBAL REUSE with the cycle O
lockup_word(concept_a(), "ac2-lockup", upper=False)   # A symbol + Global Reuse with a cycle o
lockup(ac_symbol(), "ac3-lockup")                     # segmented loop G + plain wordmark


svg("a-symbol", 256, 256, concept_a())
svg("b-symbol", 256, 256, concept_b())
svg("c-symbol", 256, 256, concept_c_symbol())
lockup(concept_a(), "a-lockup")
lockup(concept_b(), "b-lockup")
lockup_c()
print("ok", sorted(os.listdir(OUT)))
