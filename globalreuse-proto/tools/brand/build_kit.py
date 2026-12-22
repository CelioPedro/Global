# Global Reuse logo — final artwork (direction C "O em ciclo") → assets/brand/final
#   python tools/brand/build_kit.py
# The O of GLOBAL is three arcs chasing each other (the cycle); alone, that O is the symbol.
# Everything is outlines (no live text). Colours: ink #0B0B0B, green #1F9D55 (site accent), white.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_logo as L  # noqa: E402  (fonts + text outlining; also rebuilds the concept files)

OUT = "assets/brand/final"
os.makedirs(OUT, exist_ok=True)
INK, GREEN, WHITE = "#0B0B0B", "#1F9D55", "#FFFFFF"
TAG = "GERENCIAMENTO DE RESÍDUOS"


def pol(cx, cy, r, deg):
    a = math.radians(deg)
    return cx + r * math.cos(a), cy - r * math.sin(a)


def loop(cx, cy, R, t, gap, rot=90.0):
    """Three arcs, clockwise; each head is a chevron (depth 0.55 t), each tail the matching notch. True arcs."""
    r, mid = R - t, R - t / 2
    d = math.degrees(t * 0.55 / mid)
    out = []
    for k in range(3):
        s = rot + k * 120 + gap / 2              # head (clockwise travel = decreasing angle)
        e = s + 120 - gap                        # tail
        o_e, o_s = pol(cx, cy, R, e), pol(cx, cy, R, s)
        i_s, i_e = pol(cx, cy, r, s), pol(cx, cy, r, e)
        tip, notch = pol(cx, cy, mid, s - d), pol(cx, cy, mid, e - d)
        f = lambda p: f"{p[0]:.2f} {p[1]:.2f}"  # noqa: E731
        out.append(f"M{f(o_e)} A{R:.2f} {R:.2f} 0 0 1 {f(o_s)} L{f(tip)} L{f(i_s)} "
                   f"A{r:.2f} {r:.2f} 0 0 0 {f(i_e)} L{f(notch)} Z")
    return " ".join(out)


def svg(name, w, h, body, title="Global Reuse"):
    with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}">'
                 f'<title>{title}</title>{body}</svg>\n')


# ── symbol (approved proportions) and the small-size cut (heavier, wider gaps for 16–32 px)
SYMBOL = loop(128, 128, 104, 34, 16)
SMALL = loop(128, 128, 110, 46, 24)
svg("gr-symbol", 256, 256, f'<path fill="{GREEN}" d="{SYMBOL}"/>', "Global Reuse — símbolo")
svg("gr-symbol-black", 256, 256, f'<path fill="{INK}" d="{SYMBOL}"/>', "Global Reuse — símbolo")
svg("gr-symbol-small", 256, 256, f'<path fill="{GREEN}" d="{SMALL}"/>', "Global Reuse — símbolo (tamanho pequeno)")


# ── wordmark: GLOBAL REUSE in Fractul SemiBold outlines, the O replaced by the loop
def wordmark(x=0.0, base=150.0, size=150):
    s, idx, tr = "GLOBAL REUSE", 2, 0.01
    cap = L.cap_height(L.FRACTUL, size)
    letters, ww = L.text_path(L.FRACTUL, s, size, x=x, baseline=base, tracking=tr, skip=(idx,))
    pre = L.advance(L.FRACTUL, s[:idx], size, tracking=tr) + tr * size
    o_w = L.advance(L.FRACTUL, "O", size)
    R = cap / 2 * 1.04
    o = loop(x + pre + o_w / 2, base - cap / 2, R, R * 0.44, 20)
    return letters, o, ww, cap


def tagline(x, base, width, size=28):
    tr = (width - L.advance(L.MONO, TAG, size)) / (size * (len(TAG) - 1))
    return L.text_path(L.MONO, TAG, size, x=x, baseline=base, tracking=tr)[0]


def paint(letters, o, tag, ink, green):
    parts = [f'<path fill="{ink}" d="{letters}"/>', f'<path fill="{green}" d="{o}"/>']
    if tag:
        parts.append(f'<path fill="{ink}" d="{tag}"/>')
    return "".join(parts)


letters, o, ww, cap = wordmark()
tag = tagline(2, 214, ww)
W = ww + 4
# horizontal = the primary logo (wordmark + tagline); wordmark only for tight spaces
for name, ink, green in (("gr-horizontal", INK, GREEN), ("gr-horizontal-dark", WHITE, GREEN), ("gr-horizontal-black", INK, INK), ("gr-horizontal-white", WHITE, WHITE)):
    svg(name, W, 256, paint(letters, o, tag, ink, green))
top = 150 - cap
for name, ink, green in (("gr-wordmark", INK, GREEN), ("gr-wordmark-dark", WHITE, GREEN)):
    svg(name, W, cap + 4, f'<g transform="translate(0 {-top + 2:.2f})">{paint(letters, o, None, ink, green)}</g>')

# stacked: symbol centred above the wordmark + tagline
sym_h = 300
k = sym_h / 256
sx = (W - sym_h) / 2
stack = (f'<g transform="translate({sx:.2f} 0) scale({k:.4f})"><path fill="{GREEN}" d="{SYMBOL}"/></g>'
         f'<g transform="translate(0 {sym_h + 70 - top:.2f})">{paint(letters, o, tag, INK, GREEN)}</g>')
svg("gr-stacked", W, sym_h + 70 + 214 - top + 10, stack)
stack_dark = stack.replace(f'fill="{INK}"', f'fill="{WHITE}"')
svg("gr-stacked-dark", W, sym_h + 70 + 214 - top + 10, stack_dark)

# web snippets for the site (currentColor letters, green loop) — read by tools/adapt.ts
open(f"{OUT}/site-wordmark.svg", "w", encoding="utf-8").write(
    f'<svg class="gr-wordmark" viewBox="0 {top - 2:.2f} {W:.2f} {cap + 4:.2f}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Global Reuse">'
    f'<path fill="currentColor" d="{letters}"/><path fill="var(--red)" d="{o}"/></svg>')
open(f"{OUT}/site-symbol.svg", "w", encoding="utf-8").write(
    f'<svg class="gr-monogram" viewBox="0 0 256 256" width="30" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Global Reuse">'
    f'<path fill="var(--red)" d="{SYMBOL}"/></svg>')
# the footer's big animated logo keeps one span per letter; the O becomes this loop (1em box)
open(f"{OUT}/site-o.svg", "w", encoding="utf-8").write(
    f'<svg class="gr-logo__o" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill="var(--red)" d="{loop(128, 128, 128, 128 * 0.44, 20)}"/></svg>')
# intro (js/components/preloader.js): one path per letter and per arc, so each can be animated on its own
def intro_svg():
    s, idx, tr, size, base = "GLOBAL REUSE", 2, 0.01, 150, 150
    cap = L.cap_height(L.FRACTUL, size)
    paths = []
    for i, ch in enumerate(s):
        if ch == " " or i == idx:
            continue
        d, _ = L.text_path(L.FRACTUL, s, size, x=0, baseline=base, tracking=tr, skip=set(range(len(s))) - {i})
        paths.append(f'<path class="gi-l" style="--i:{len(paths)}" d="{d}"/>')
    pre = L.advance(L.FRACTUL, s[:idx], size, tracking=tr) + tr * size
    o_w = L.advance(L.FRACTUL, "O", size)
    cx, cy, R = pre + o_w / 2, base - cap / 2, cap / 2 * 1.04
    arcs = loop(cx, cy, R, R * 0.44, 20).split(" M")
    arcs = [a if a.startswith("M") else "M" + a for a in arcs]
    loop_g = "".join(f'<path class="gi-a" style="--i:{k}" d="{a}"/>' for k, a in enumerate(arcs))
    tag = tagline(2, 214, ww)
    return (f'<svg class="gr-intro__logo" viewBox="0 {top - 2:.2f} {W:.2f} {214 - top + 12:.2f}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Global Reuse">'
            f'<g class="gi-letters">{"".join(paths)}</g>'
            f'<g class="gi-loop" style="transform-origin:{cx:.2f}px {cy:.2f}px">{loop_g}</g>'
            f'<path class="gi-tag" d="{tag}"/></svg>')


open(f"{OUT}/site-intro.svg", "w", encoding="utf-8").write(intro_svg())
print("ok", sorted(os.listdir(OUT)))
