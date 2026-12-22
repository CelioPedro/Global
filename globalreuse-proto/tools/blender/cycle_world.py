# "Ciclo completo" — one continuous 3D world: 8 stations on a ring joined by a conveyor. The camera starts
# on the whole ring, dives into station 1, travels station to station and pulls back out at the end.
# The page scrubs the rendered frames with the scroll (js/components/cycle.js).
#   blender -b -P tools/blender/cycle_world.py -- --stills 0,40,76            (check single frames)
#   blender -b -P tools/blender/cycle_world.py -- --start 1 --end 322         (render, resumable)
import argparse
import json
import math
import os
import runpy
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import grscene as G  # noqa: E402
import webprep as W  # noqa: E402

G.BUMP_SCALE = 0.18  # 400 → 72: wear stays visible, no per-pixel sparkle

ap = argparse.ArgumentParser()
ap.add_argument("--w", type=int, default=1440)
ap.add_argument("--h", type=int, default=810)
ap.add_argument("--samples", type=int, default=40)
ap.add_argument("--out", default="render/cycle")
ap.add_argument("--stills", default="", help="comma list of frames, or 's1,s2,...' for the middle of a station hold")
ap.add_argument("--start", type=int, default=1)
ap.add_argument("--end", type=int, default=0)
ap.add_argument("--portrait", action="store_true", help="phone framing: station centred, text goes below")
ap.add_argument("--stride", type=int, default=1, help="render every n-th frame (files stay numbered 1, 2, 3…)")
ap.add_argument("--save", default="")
ap.add_argument("--export", default="", help="write a .glb for the real-time page instead of rendering")
OPT = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
WEB = bool(OPT.export)

RING = 9.0        # radius of the station centres
BELT = 7.0        # radius of the conveyor ring (behind the stations, seen from outside)
PLAT = 1.90       # platform radius
DIVE, HOLD, MOVE, OUTRO = 30, 10, 26, 30
N = 8
LINE = {}
TOTAL = DIVE + N * HOLD + (N - 1) * MOVE + OUTRO
R = G.rng(11)
pi = math.pi

G.reset()
scene = bpy.context.scene

# ── materials ────────────────────────────────────────────────────────────────
GREEN = (0.014, 0.335, 0.091)  # site accent #1f9d55 in linear
M = dict(
    floor=G.worn("CycFloor", (0.020, 0.0215, 0.023), rough=0.55, wear=0.35),
    plat=G.worn("CycPlat", (0.060, 0.063, 0.066), rough=0.6, wear=0.2),
    led=G.mat("CycLed", GREEN, emit=(0.02, 0.62, 0.15), emit_strength=2.4),
    green=G.worn("CycGreen", (0.016, 0.205, 0.070), rough=0.36, wear=0.35),
    white=G.worn("CycWhite", (0.62, 0.63, 0.63), rough=0.4, wear=0.12),
    grey=G.worn("CycGrey", (0.20, 0.21, 0.22), rough=0.5, metal=0.3, wear=0.25),
    dark=G.worn("CycDark", (0.028, 0.030, 0.033), rough=0.5, metal=0.2, wear=0.3),
    black=G.mat("CycBlack", (0.006, 0.006, 0.006), rough=0.7),
    rubber=G.worn("CycRubber", (0.030, 0.030, 0.032), rough=0.7, wear=0.3),
    steel=G.worn("CycSteel", (0.52, 0.53, 0.55), rough=0.3, metal=1.0, wear=0.2),
    alu=G.worn("CycAlu", (0.74, 0.75, 0.77), rough=0.45, metal=0.75, wear=0.15),
    copper=G.mat("CycCopper", (0.80, 0.36, 0.20), rough=0.3, metal=1.0),
    blue=G.worn("CycBlue", (0.020, 0.105, 0.33), rough=0.42, wear=0.3),
    orange=G.worn("CycOrange", (0.62, 0.17, 0.02), rough=0.45, wear=0.25),
    yellow=G.worn("CycYellow", (0.62, 0.43, 0.03), rough=0.45, wear=0.25),
    glass=G.mat("CycGlass", (0.010, 0.014, 0.018), rough=0.04, spec=0.8),
    wall=G.worn("CycWall", (0.30, 0.31, 0.32), rough=0.7, wear=0.15),
    molten=G.mat("CycMolten", (1.0, 0.25, 0.03), emit=(1.0, 0.24, 0.008), emit_strength=2.6),
    hot=G.mat("CycHot", (0.8, 0.12, 0.02), rough=0.5, emit=(1.0, 0.09, 0.003), emit_strength=0.8),
    scr=G.mat("CycScreen", (0.01, 0.03, 0.02), emit=(0.03, 0.5, 0.18), emit_strength=1.6),
    scrd=G.mat("CycScreenDim", (0.01, 0.02, 0.02), rough=0.2, emit=(0.02, 0.10, 0.07), emit_strength=0.8),
    lamp=G.mat("CycLamp", (1, 1, 1), emit=(1.0, 0.92, 0.8), emit_strength=8),
    red=G.mat("CycRed", (0.5, 0.02, 0.01), emit=(1.0, 0.05, 0.02), emit_strength=2),
)


# ── helpers ──────────────────────────────────────────────────────────────────
def B(dims, loc, m, parent, rot=(0, 0, 0), bevel=0.006):
    return G.box("b", dims, loc, M[m] if isinstance(m, str) else m, rot=rot, bevel=bevel, parent=parent)


def C(r, d, loc, m, parent, axis="z", segs=40, r2=None):
    rot = {"z": (0, 0, 0), "x": (0, pi / 2, 0), "y": (pi / 2, 0, 0)}[axis]
    return G.cyl("c", r, d, loc, M[m] if isinstance(m, str) else m, rot=rot, segs=segs, r2=r2, parent=parent)


def prism(profile, width, loc, m, parent, bevel=0.02):
    """Extrude an (x, z) outline along Y, centred on loc."""
    me = bpy.data.meshes.new("prism"); bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, -width / 2, z)) for x, z in profile])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, width, 0), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = G.link(bpy.data.objects.new("prism", me)); ob.location = loc; ob.parent = parent
    ob.data.materials.append(M[m])
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL"); mod.width = bevel; mod.segments = 3
    return ob


def mesh(verts, faces, m, parent, loc=(0, 0, 0), smooth=False):
    me = bpy.data.meshes.new("m"); me.from_pydata(verts, [], faces); me.validate(); me.update()
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = G.link(bpy.data.objects.new("m", me)); ob.location = loc; ob.parent = parent
    ob.data.materials.append(M[m] if isinstance(m, str) else m)
    return ob


def pipe(pts, r, m, parent):
    cu = bpy.data.curves.new("pipe", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = G.link(bpy.data.objects.new("pipe", cu)); ob.parent = parent; ob.data.materials.append(M[m])
    return ob


FONT = bpy.data.fonts.load("C:/Windows/Fonts/arialbd.ttf") if os.path.exists("C:/Windows/Fonts/arialbd.ttf") else None


def text(s, size, loc, m, parent, rot=(pi / 2, 0, 0)):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.002
    if FONT:
        cu.font = FONT
    ob = G.link(bpy.data.objects.new("t", cu)); ob.location = loc; ob.rotation_euler = rot; ob.parent = parent
    ob.data.materials.append(M[m])
    return ob


def chips(n, size, spot, m, parent, kind="cube"):
    """n small randomly turned pieces in a single mesh. spot() returns a position."""
    if WEB:
        n = max(1, int(n * 0.35))
    if kind == "cube":
        base = [Vector((x, y, z)) for x in (-1, 1) for y in (-1, 1) for z in (-0.45, 0.45)]
        tris = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    else:  # pellet
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1 if WEB else 2, radius=1.0)
        base = [v.co.copy() for v in bm.verts]; tris = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
    vs, fs = [], []
    for _ in range(n):
        o = len(vs)
        s = size * R.uniform(0.7, 1.25)
        mt = Matrix.Translation(spot()) @ Matrix.Rotation(R.uniform(0, 6.28), 4, "Z") @ Matrix.Rotation(R.uniform(-1, 1), 4, "X") @ Matrix.Scale(s, 4)
        vs += [mt @ v for v in base]
        fs += [tuple(i + o for i in f) for f in tris]
    return mesh(vs, fs, m, parent, smooth=kind != "cube")


def cone_spot(cx, cy, z0, r, h):
    """Points on the surface of a rounded heap."""
    def f():
        a, q = R.uniform(0, 2 * pi), math.sqrt(R.random())
        return Vector((cx + r * q * math.cos(a), cy + r * q * math.sin(a), z0 + h * (1 - q ** 1.3) + R.uniform(-0.01, 0.01)))
    return f


def heap(cx, cy, z0, r, h, m, parent, n, size, kind="ball"):
    vs, fs, K, S = [], [], 10, 40
    for k in range(K + 1):
        q = k / K
        for s in range(S):
            a = 2 * pi * s / S
            vs.append((cx + r * q * math.cos(a), cy + r * q * math.sin(a), z0 + h * (1 - q ** 1.3) - 0.012))
    for k in range(K):
        for s in range(S):
            fs.append((k * S + s, (k + 1) * S + s, (k + 1) * S + (s + 1) % S, k * S + (s + 1) % S))
    mesh(vs, fs, m, parent, smooth=True)
    chips(n, size, cone_spot(cx, cy, z0, r, h), m, parent, kind)


def prefab(script, parent, loc=(0, 0, 0), scale=1.0, rot=0.0):
    """Build one of the turntable scenes as a prop: its args/reset/stage/finish become no-ops."""
    g = G.group(script, loc=loc, rot_z=rot, parent=parent); g.scale = (scale,) * 3
    keep = (G.args, G.reset, G.stage, G.finish, G._pivot)
    G._pivot = g
    G.args = lambda **k: argparse.Namespace(seed=7, out="", frames=1)
    G.reset = lambda: g
    G.stage = G.finish = lambda *a, **k: None
    try:
        runpy.run_path(os.path.join(HERE, script))
    finally:
        G.args, G.reset, G.stage, G.finish, G._pivot = keep
    return g


def cartons(parent, loc, nx, ny, nz, dims=(0.38, 0.25, 0.22), rot=0.0, pallet=True, scale=1.0):
    g = G.group("cartons", loc=loc, rot_z=rot, parent=parent); g.scale = (scale,) * 3
    z = G.eur_pallet(g) if pallet else 0
    tape = G.mat("CycTape", (0.36, 0.27, 0.15), rough=0.3)
    for k in range(nz):
        for i in range(nx):
            for j in range(ny):
                x, y = (i - (nx - 1) / 2) * (dims[0] + 0.006), (j - (ny - 1) / 2) * (dims[1] + 0.006)
                zc = z + (k + 0.5) * (dims[2] + 0.003)
                W.place("cardboard_box_01", g, (x + R.uniform(-.004, .004), y + R.uniform(-.004, .004), zc - dims[2] / 2),
                        rot=R.choice((0, pi)) + R.uniform(-.012, .012), fit=dims)
    return g


def motor(parent, loc, m="blue", s=1.0, rot=0.0):
    """Finned electric motor, shaft along local X."""
    g = G.group("motor", loc=loc, rot_z=rot, parent=parent); g.scale = (s,) * 3
    C(0.15, 0.42, (0, 0, 0.2), m, g, "x")
    for k in range(22):
        a = k * 2 * pi / 22
        B((0.38, 0.008, 0.035), (0, 0.16 * math.cos(a), 0.2 + 0.16 * math.sin(a)), m, g, rot=(a - pi / 2, 0, 0), bevel=0)
    C(0.175, 0.05, (0.22, 0, 0.2), m, g, "x"); C(0.10, 0.04, (0.26, 0, 0.2), m, g, "x")
    C(0.165, 0.10, (-0.25, 0, 0.2), "dark", g, "x"); C(0.03, 0.18, (0.35, 0, 0.2), "steel", g, "x")
    B((0.16, 0.12, 0.09), (0.02, 0, 0.39), m, g, bevel=0.012)
    for x in (-0.13, 0.13):
        B((0.07, 0.34, 0.035), (x, 0, 0.018), m, g); B((0.05, 0.24, 0.08), (x, 0, 0.06), m, g)
    return g


def bake(root, skip=("Cardboard", "PalletWood")):
    """Merge a static subtree into one mesh per material (thousands of props → a handful of draw calls)."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    inv = root.matrix_world.inverted()
    by, dead = {}, []
    for ob in list(root.children_recursive):
        if ob.type not in ("MESH", "CURVE", "FONT") or ob.hide_render or ob.get("keep") or not ob.data.materials or (ob.data.materials[0].name in skip and not WEB):
            continue
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        me.transform(inv @ ob.matrix_world)
        by.setdefault(ob.data.materials[0], []).append(me); dead.append(ob)
    for ma, mes in by.items():
        bm = bmesh.new()
        for me in mes:
            bm.from_mesh(me); bpy.data.meshes.remove(me)
        out = bpy.data.meshes.new("baked"); bm.to_mesh(out); bm.free()
        out.materials.clear(); out.materials.append(ma)
        out.polygons.foreach_set("material_index", [0] * len(out.polygons))
        o = G.link(bpy.data.objects.new("baked-" + ma.name, out)); o.parent = root
    for ob in dead:
        bpy.data.objects.remove(ob, do_unlink=True)


# ── stations (local frame: -Y faces the camera, X runs along the ring, origin on the platform top) ─────────
def truck(S, loc, s=1.0, rot=0.0):
    t = G.group("truck", loc=loc, rot_z=rot, parent=S); t.scale = (s,) * 3
    B((4.6, 0.7, 0.16), (-0.1, 0, 0.62), "dark", t)                                  # chassis
    B((3.2, 1.7, 1.75), (-0.75, 0, 1.62), "white", t, bevel=0.03)                     # cargo box
    for z in (0.79, 2.46):
        for sy in (-1, 1):
            B((3.24, 0.05, 0.07), (-0.75, sy * 0.85, z), "grey", t)
    for k in range(9):
        B((0.02, 0.012, 1.55), (-2.15 + k * 0.35, -0.856, 1.62), "grey", t, bevel=0.003)
    B((3.0, 0.010, 0.22), (-0.75, -0.866, 1.02), "green", t, bevel=0)
    text("GLOBAL REUSE", 0.40, (-0.75, -0.872, 1.72), "green", t)
    # cab
    prism([(0.98, 0.55), (2.28, 0.55), (2.30, 1.25), (2.02, 2.10), (1.85, 2.18), (0.98, 2.18)], 1.62, (0, 0, 0), "white", t, bevel=0.06)
    prism([(1.28, 1.32), (2.20, 1.32), (1.97, 2.02), (1.28, 2.02)], 1.64, (0, 0, 0), "glass", t, bevel=0.03)
    prism([(2.245, 1.36), (2.285, 1.36), (2.065, 2.02), (2.025, 2.02)], 1.40, (0.012, 0, 0), "glass", t, bevel=0.005)
    B((0.14, 1.66, 0.26), (2.26, 0, 0.52), "dark", t, bevel=0.03)
    B((0.03, 1.1, 0.30), (2.30, 0, 0.95), "black", t, bevel=0.01)
    for sy in (-1, 1):
        B((0.04, 0.26, 0.12), (2.33, sy * 0.60, 0.56), "lamp", t, bevel=0.01)
        B((0.06, 0.10, 0.34), (2.12, sy * 0.93, 1.62), "dark", t, bevel=0.02)
        B((0.5, 0.16, 0.05), (1.62, sy * 0.80, 0.50), "dark", t)
        B((0.04, 0.14, 0.08), (-2.36, sy * 0.60, 0.62), "red", t, bevel=0)
        B((1.2, 0.03, 0.30), (0.15, sy * 0.72, 0.50), "grey", t)
    for x in (1.62, -1.25, -1.78):
        for sy in (-1, 1):
            y = sy * 0.70
            C(0.36, 0.24, (x, y, 0.36), "rubber", t, "y", 48)
            for q in (0.30, 0.345):
                C(q, 0.252, (x, y, 0.36), "rubber", t, "y", 48)
            C(0.21, 0.256, (x, y, 0.36), "steel", t, "y"); C(0.13, 0.27, (x, y, 0.36), "dark", t, "y")
            for k in range(8):
                a = k * pi / 4
                C(0.017, 0.275, (x + 0.165 * math.cos(a), y, 0.36 + 0.165 * math.sin(a)), "dark", t, "y", 8)
    return t


def st_coleta(S):
    # factory front with loading dock, saw-tooth roof and stacks; truck in front, lots waiting beside it
    T, S = S, G.group("factory", parent=S); S.scale = (1, 1, 1.12)
    B((3.0, 0.9, 1.25), (0, 0.85, 0.625), "wall", S, bevel=0.01)
    for k in range(4):
        prism([(-0.37, 0), (0.37, 0), (0.37, 0.10), (-0.37, 0.42)], 0.9, (-1.12 + k * 0.745, 0.85, 1.25), "blue", S, bevel=0.008)
    for k in range(18):
        B((0.012, 0.012, 1.22), (-1.45 + k * 0.17, 0.395, 0.62), "grey", S, bevel=0)
    for x in (-0.95, 0.0):
        B((0.66, 0.05, 0.78), (x, 0.385, 0.42), "dark", S)
        for k in range(8):
            B((0.58, 0.02, 0.075), (x, 0.352, 0.10 + k * 0.088), "grey", S, bevel=0.004)
        B((0.5, 0.10, 0.03), (x, 0.33, 0.90), "lamp", S)
    for x in (0.65, 1.0, 1.32):
        B((0.24, 0.03, 0.34), (x, 0.388, 0.80), "glass", S); B((0.27, 0.02, 0.02), (x, 0.38, 0.62), "white", S)
    for x in (0.75, 1.15):
        C(0.10, 1.15, (x, 1.05, 2.0), "wall", S, r2=0.08)
        for z in (2.2, 2.42):
            C(0.092, 0.07, (x, 1.05, z), "red" if z > 2.4 else "white", S)
    S = T
    truck(S, (0.12, -0.50, 0), 0.58)
    cartons(S, (1.25, -1.0, 0), 3, 3, 3, rot=0.35, scale=0.42)
    prefab("compressor_turntable.py", S, (-1.05, -1.18, 0), 0.50, -0.3)


def st_central(S):
    # sorting line: conveyor through a scanning tunnel, screen, storage behind
    for sy in (-1, 1):
        B((3.1, 0.05, 0.14), (0, -0.35 + sy * 0.36, 0.62), "grey", S)
        B((3.1, 0.012, 0.02), (0, -0.35 + sy * 0.388, 0.64), "led", S, bevel=0)
    for k in range(38):
        C(0.032, 0.68, (-1.5 + k * 0.081, -0.35, 0.655), "steel", S, "y", 20)
    for x in (-1.35, -0.45, 0.45, 1.35):
        for sy in (-1, 1):
            B((0.06, 0.05, 0.56), (x, -0.35 + sy * 0.33, 0.28), "dark", S); B((0.12, 0.10, 0.02), (x, -0.35 + sy * 0.33, 0.01), "dark", S)
        B((0.04, 0.62, 0.04), (x, -0.35, 0.22), "dark", S)
    for sy in (-1, 1):
        B((0.80, 0.14, 0.95), (0.05, -0.35 + sy * 0.47, 1.08), "white", S, bevel=0.03)
    B((0.80, 1.08, 0.22), (0.05, -0.35, 1.62), "white", S, bevel=0.04)
    B((0.82, 0.60, 0.015), (0.05, -0.35, 1.50), "led", S, bevel=0)
    for sx in (-1, 1):
        B((0.02, 0.025, 0.74), (0.05 + sx * 0.405, -0.655, 1.12), "led", S, bevel=0)
        B((0.02, 0.60, 0.025), (0.05 + sx * 0.405, -0.35, 1.49), "led", S, bevel=0)
    B((0.44, 0.02, 0.28), (0.05, -0.895, 1.20), "black", S); B((0.40, 0.01, 0.24), (0.05, -0.907, 1.20), "scrd", S, bevel=0)
    for k in range(5):
        B((0.04, 0.006, 0.04 + 0.03 * ((k * 3) % 5)), (-0.08 + k * 0.065, -0.914, 1.12 + 0.015 * ((k * 3) % 5)), "scr", S, bevel=0)
    text("GLOBAL REUSE", 0.085, (0.05, -0.897, 1.63), "green", S)
    for sy in (-1, 1):  # beacon
        C(0.03, 0.09, (0.05 + sy * 0.3, -0.35, 1.78), "led", S)
    # lots moving through the scanner (animated: see apply)
    ln = LINE["g"] = G.group("LineGoods", loc=(0, -0.35, 0.69), parent=S)
    tape = G.mat("CycTape", (0.36, 0.27, 0.15), rough=0.3)
    for x, w, h in ((-1.28, .34, .24), (0.72, .42, .34)):
        B((w, .36, h), (x, 0, h / 2), G.cardboard(), ln); B((.05, .362, h + .002), (x, 0, h / 2), tape, ln, bevel=0)
    motor(ln, (-0.70, 0, 0), "blue", 0.85)
    B((.46, .40, .10), (0.12, 0, .05), "dark", ln); B((.46, .40, .10), (0.12, 0, .155), "grey", ln)
    # racking behind
    rack(S, (0, 0.95, 0), 3, 2, 0.60)


def st_avaliacao(S):
    prefab("it_lot_turntable.py", S, (-0.66, -0.22, 0), 1.48, 0.28)
    # test bench
    g = G.group("bench", loc=(0.80, 0.35, 0), rot_z=-0.28, parent=S); g.scale = (1.15,) * 3
    B((1.35, 0.65, 0.05), (0, 0, 0.72), "grey", g, bevel=0.01); B((1.37, 0.67, 0.012), (0, 0, 0.749), "green", g, bevel=0.003)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B((0.05, 0.05, 0.70), (sx * 0.62, sy * 0.28, 0.35), "dark", g)
        B((0.04, 0.04, 0.85), (sx * 0.62, 0.29, 1.15), "dark", g)
    B((1.28, 0.20, 0.03), (0, 0.22, 1.32), "dark", g); B((1.15, 0.05, 0.018), (0, 0.13, 1.30), "lamp", g, bevel=0)
    B((1.2, 0.55, 0.03), (0, 0, 0.22), "dark", g)
    B((0.62, 0.04, 0.40), (0.22, 0.19, 1.04), "black", g, bevel=0.01); B((0.58, 0.01, 0.36), (0.22, 0.165, 1.04), "scrd", g, bevel=0)
    vs = [(0.22 - 0.25 + k * 0.0125, 0.157, 1.04 + 0.09 * math.sin(k * 0.55) * math.exp(-((k - 20) / 14) ** 2)) for k in range(41)]
    pipe(vs, 0.005, "scr", g)
    B((0.26, 0.24, 0.19), (-0.42, 0.14, 0.85), "dark", g, bevel=0.012); B((0.13, 0.01, 0.10), (-0.46, 0.016, 0.87), "scr", g, bevel=0)
    for k in range(3):
        C(0.014, 0.025, (-0.34, 0.012, 0.82 + k * 0.04), "steel", g, "y", 16)
    motor(g, (-0.10, -0.14, 0.757), "blue", 0.75, 0.35)
    pipe([(-0.40, 0.02, 0.80), (-0.32, -0.12, 0.77), (-0.15, -0.10, 1.02)], 0.007, "orange", g)
    for k in range(3):
        B((0.26, 0.18, 0.012), (0.42, -0.14, 0.766 + k * 0.02), G.mat("CycPcb", (0.01, 0.11, 0.04), rough=0.4), g, rot=(0, 0, 0.2 * k), bevel=0.001)
        for q in range(6):
            B((0.035, 0.03, 0.014), (0.33 + (q % 3) * 0.08, -0.19 + (q // 3) * 0.09, 0.778 + k * 0.02), "black", g, rot=(0, 0, 0.2 * k), bevel=0.001)
    motor(S, (0.55, -0.95, 0), "blue", 1.1, -0.35); motor(S, (1.18, -0.72, 0), "green", 0.8, -0.1)


def rack(S, loc, bays, levels, s=1.0, rot=0.0):
    """Pallet racking: blue uprights, orange beams, loaded with cartons and equipment."""
    g = G.group("rack", loc=loc, rot_z=rot, parent=S); g.scale = (s,) * 3
    W, H, D = 1.5, 1.05, 0.85
    for b in range(bays + 1):
        x = (b - bays / 2) * W
        for sy in (-1, 1):
            B((0.08, 0.07, levels * H + 0.75), (x, sy * D / 2, (levels * H + 0.75) / 2), "blue", g)
            B((0.14, 0.12, 0.012), (x, sy * D / 2, 0.006), "blue", g, bevel=0)
        for k in range(levels * 2):
            B((0.03, D * 1.12, 0.03), (x, 0, 0.35 + k * H / 2), "blue", g, rot=(0.55 * (1 if k % 2 else -1), 0, 0))
    for b in range(bays):
        x = (b - (bays - 1) / 2) * W
        for l in range(levels + 1):
            z = l * H
            if l:
                for sy in (-1, 1):
                    B((W - 0.08, 0.05, 0.11), (x, sy * D / 2, z), "orange", g)
                z += 0.06
            kind = (b * 2 + l * 3) % 4
            if kind == 1 and l < levels:
                zz = z
                pg = G.group("p", loc=(x, 0, zz), parent=g); zz = G.eur_pallet(pg)
                motor(pg, (-0.28, 0, zz), "blue", 1.1, 1.35); motor(pg, (0.28, 0, zz), "green", 1.1, 1.75)
            else:
                cartons(g, (x, 0, z), 3, 3, 2 if kind else 3, rot=R.uniform(-.02, .02))
    return g


def st_mercado(S):
    rack(S, (0, 0.55, 0), 2, 2, 0.80)
    cartons(S, (-0.75, -0.80, 0), 3, 3, 3, rot=0.18, scale=0.80)
    prefab("compressor_turntable.py", S, (0.62, -0.78, 0), 0.92, -0.22)
    for x, y, z, rz, s in ((-0.60, -1.085, 0.50, 0.18, "LOTE 042"), (0.534, -1.165, 0.085, -0.22, "VENDIDO")):
        B((0.40, 0.012, 0.15), (x, y, z), "white", S, rot=(0, 0, rz), bevel=0.004)
        text(s, 0.072, (x + 0.011 * math.sin(rz), y - 0.011, z), "green", S, rot=(pi / 2, 0, rz))


def st_desmontagem(S):
    g = G.group("shredder", loc=(-0.25, 0.45, 0), parent=S)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B((0.10, 0.10, 0.85), (sx * 0.55, sy * 0.36, 0.425), "dark", g); B((0.2, 0.2, 0.02), (sx * 0.55, sy * 0.36, 0.01), "dark", g)
    B((1.35, 0.90, 0.12), (0, 0, 0.88), "dark", g)
    B((1.20, 0.80, 0.50), (0, 0, 1.19), "green", g, bevel=0.015)
    for k in range(7):
        C(0.022, 0.82, (-0.5 + k * 0.166, 0, 1.40), "steel", g, "y", 12)
    for sx in (-1, 1):
        C(0.17, 0.10, (sx * 0.64, -0.16, 1.18), "steel", g, "x"); C(0.17, 0.10, (sx * 0.64, 0.18, 1.18), "steel", g, "x")
        C(0.06, 0.16, (sx * 0.66, -0.16, 1.18), "dark", g, "x"); C(0.06, 0.16, (sx * 0.66, 0.18, 1.18), "dark", g, "x")
    motor(g, (-1.0, 0.0, 0.95), "blue", 0.9, 0.0)
    B((0.55, 0.45, 0.05), (-1.0, 0, 0.93), "dark", g)
    # hopper: open truncated pyramid with thickness
    a, b_, h0, h1 = 0.42, 0.80, 1.44, 2.05
    q = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    v = q(a, a * .7, h0) + q(b_, b_ * .72, h1) + q(a - .02, a * .7 - .02, h0) + q(b_ - .03, b_ * .72 - .03, h1)
    f = [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(8 + (i + 1) % 4, 8 + i, 12 + i, 12 + (i + 1) % 4) for i in range(4)] + [(4 + i, 4 + (i + 1) % 4, 12 + (i + 1) % 4, 12 + i) for i in range(4)]
    mesh(v, f, "grey", g)
    for sy in (-1, 1):
        B((2 * b_ + .05, 0.05, 0.05), (0, sy * b_ * .72, h1), "yellow", g)
    for sx in (-1, 1):
        B((0.05, 2 * b_ * .72, 0.05), (sx * b_, 0, h1), "yellow", g)
    for k in range(16):  # scrap going in
        B((R.uniform(.25, .6), R.uniform(.05, .25), R.uniform(.02, .07)), (R.uniform(-.40, .40), R.uniform(-.28, .28), 1.92 + R.uniform(0, .17)), R.choice(["alu", "steel", "dark", "grey", "blue"]), g, rot=(R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, 6)))
    # discharge chute
    prism([(-0.30, 0.80), (0.30, 0.80), (0.22, 0.55), (-0.22, 0.55)], 0.5, (0, -0.15, 0), "dark", g, bevel=0.01)
    B((0.50, 0.95, 0.03), (0, -0.45, 0.60), "steel", g, rot=(0.28, 0, 0))
    # control box
    B((0.34, 0.20, 0.60), (1.15, 0.42, 1.0), "dark", S, bevel=0.012); B((0.08, 0.08, 0.72), (1.15, 0.42, 0.36), "dark", S)
    B((0.20, 0.01, 0.13), (1.15, 0.315, 1.14), "scr", S, bevel=0); C(0.03, 0.04, (1.08, 0.305, 0.92), "red", S, "y"); C(0.03, 0.04, (1.2, 0.305, 0.92), "led", S, "y")
    # sorted material bins
    for x, m, fill, lab in ((-1.02, "blue", "blue", "PLÁSTICO"), (0.0, "green", "alu", "ALUMÍNIO"), (1.02, "grey", "copper", "COBRE")):
        sbin(S, (x, -0.82, 0), m, fill, lab)


def sbin(S, loc, m, fill, label):
    g = G.group("bin", loc=loc, parent=S)
    W, D, H = 0.86, 0.66, 0.50
    B((W, D, 0.04), (0, 0, 0.12), m, g)
    for sx in (-1, 1):
        B((0.03, D, H), (sx * W / 2, 0, 0.12 + H / 2), m, g); B((0.06, D + .05, 0.05), (sx * W / 2, 0, 0.12 + H), m, g)
        B((0.10, D, 0.10), (sx * 0.28, 0, 0.05), "dark", g)
    for sy in (-1, 1):
        B((W, 0.03, H), (0, sy * D / 2, 0.12 + H / 2), m, g); B((W + .05, 0.06, 0.05), (0, sy * D / 2, 0.12 + H), m, g)
        for x in (-0.36, 0.36):
            B((0.05, 0.03, H), (x, sy * (D / 2 + .02), 0.12 + H / 2), m, g)
    B((0.52, 0.01, 0.15), (0, -D / 2 - 0.024, 0.40), "white", g, bevel=0.003)
    text(label, 0.082, (0, -D / 2 - 0.033, 0.40), "black", g)

    def s():
        x, y = R.uniform(-.40, .40), R.uniform(-.30, .30)
        return Vector((x, y, 0.56 + 0.17 * max(0, 1 - (x / .42) ** 2) * max(0, 1 - (y / .32) ** 2) + R.uniform(-.02, .02)))
    B((W - .05, D - .05, 0.04), (0, 0, 0.52), "dark", g, bevel=0)
    chips(950, 0.024, s, fill, g)


def st_reciclagem(S):
    # silos
    for x, h in ((-1.05, 1.55), (-0.35, 1.75)):
        g = G.group("silo", loc=(x, 0.82, 0), parent=S)
        C(0.31, h - 0.55, (0, 0, 0.70 + (h - 0.55) / 2), "steel", g, segs=56)
        C(0.06, 0.30, (0, 0, 0.55), "steel", g, r2=0.31, segs=56); C(0.31, 0.16, (0, 0, h + 0.23), "steel", g, r2=0.06, segs=56)
        for z in (0.72, 0.70 + (h - .55) / 2, h + 0.14):
            C(0.318, 0.025, (0, 0, z), "grey", g, segs=56)
        for k in range(4):
            a = pi / 4 + k * pi / 2
            B((0.045, 0.045, 0.75), (0.28 * math.cos(a), 0.28 * math.sin(a), 0.375), "dark", g)
        for sx in (-1, 1):
            B((0.015, 0.015, h), (sx * 0.07, -0.35, h / 2 + 0.2), "yellow", g, bevel=0)
        for k in range(int(h / 0.12)):
            B((0.14, 0.015, 0.015), (0, -0.35, 0.3 + k * 0.12), "yellow", g, bevel=0)
    pipe([(-1.05, .82, 1.88), (-1.0, .82, 2.15), (-.45, .82, 2.15), (-.35, .82, 2.05)], 0.04, "alu", S)
    pipe([(-0.35, .82, 2.05), (0.15, .82, 2.30), (0.72, .70, 2.20), (0.80, .55, 1.75)], 0.055, "alu", S)
    # tilting furnace in a frame, pouring into ingot moulds
    for sx in (-1, 1):
        prism([(-0.30, 0), (0.30, 0), (0.09, 1.28), (-0.09, 1.28)], 0.09, (0, 0, 0), "green", holder(S, (0.62 + sx * 0.56, 0.35, 0), pi / 2), bevel=0.01)
        C(0.11, 0.16, (0.62 + sx * 0.56, 0.35, 1.18), "steel", S, "x")
    f = G.group("furnace", loc=(0.62, 0.35, 1.18), parent=S); f.rotation_euler = (0.80, 0, 0)
    C(0.43, 0.78, (0, 0, -0.08), "dark", f, segs=56); C(0.45, 0.06, (0, 0, 0.30), "steel", f, segs=56); C(0.45, 0.06, (0, 0, -0.40), "steel", f, segs=56); C(0.45, 0.06, (0, 0, -0.06), "grey", f, segs=56)
    C(0.35, 0.012, (0, 0, 0.333), "molten", f, segs=48)
    for k in range(28):
        a = k * 2 * pi / 28
        B((0.085, 0.07, 0.06), (0.395 * math.cos(a), 0.395 * math.sin(a), 0.35), "hot" if k % 28 in (20, 21, 22) else "grey", f, rot=(0, 0, a), bevel=0.008)
    B((0.16, 0.24, 0.05), (0, -0.46, 0.335), "grey", f); B((0.09, 0.25, 0.02), (0, -0.46, 0.365), "molten", f, bevel=0)
    pipe([(0.62, -0.40, 1.00), (0.62, -0.50, 0.93), (0.62, -0.545, 0.72), (0.62, -0.55, 0.30)], 0.026, "molten", S)
    # mould line
    B((2.7, 0.50, 0.10), (0.02, -0.58, 0.13), "dark", S);
    for x in (-1.2, -.4, .4, 1.2):
        B((0.10, 0.44, 0.09), (x, -0.58, 0.04), "dark", S)
    for k in range(8):
        x = 1.24 - k * 0.31
        B((0.27, 0.44, 0.11), (x, -0.58, 0.225), "grey", S, bevel=0.015)
        B((0.19, 0.36, 0.015), (x, -0.58, 0.279), "molten" if k in (2,) else "hot" if k in (1, 3, 4) else "alu", S, bevel=0)
    ingots(S, (-0.85, -1.15, 0), 3, 0.62); ingots(S, (0.75, -1.18, 0), 2, 0.62)


def holder(S, loc, rz):
    return G.group("h", loc=loc, rot_z=rz, parent=S)


def ingots(S, loc, layers, s=1.0, rot=0.1):
    g = G.group("ingots", loc=loc, rot_z=rot, parent=S); g.scale = (s,) * 3
    z = G.eur_pallet(g)
    for k in range(layers):
        for i in range(6 if k % 2 else 4):
            h = holder(g, (0, 0, z + k * 0.125), 0 if k % 2 == 0 else pi / 2)
            n, L = (6, 0.74) if k % 2 else (4, 1.10)
            y = (i - (n - 1) / 2) * 0.185
            ob = prism([(-0.085, 0), (0.085, 0), (0.062, 0.118), (-0.062, 0.118)], L, (0, 0, 0), "alu", holder(h, (0, y, 0), pi / 2), bevel=0.010)
    return g


def st_insumos(S):
    heap(-0.72, 0.42, 0, 0.86, 0.86, "blue", S, 5200, 0.021, "ball")
    heap(0.28, 0.98, 0, 0.60, 0.56, "grey", S, 2200, 0.021, "ball")
    ingots(S, (-0.55, -0.92, 0), 4, 0.95, 0.12)
    # steel sheet coil, lying on a cradle
    g = G.group("coil", loc=(0.98, 0.15, 0), rot_z=-0.45, parent=S)
    annulus(g, (0, 0, 0.60), 0.22, 0.52, 0.62, "steel")
    for k in range(15):
        annulus(g, (0, 0, 0.60), 0.225 + k * 0.02, 0.232 + k * 0.02, 0.632, "alu")
    for sx in (-1, 1):
        B((0.10, 0.05, 1.045), (0, sx * 0.17, 0.60), "dark", g, bevel=0); B((0.16, 0.72, 0.10), (sx * 0.30, 0, 0.05), "dark", g)
    # copper rod coils
    for k in range(2):
        cu = holder(S, (0.72, -1.02, 0.0), 0)
        coil(cu, 0.30 - 0.0 * k, 9, 0.016, k * 0.27)


def annulus(parent, loc, r0, r1, w, m):
    S_, vs, fs = 72, [], []
    for s in range(S_):
        a = 2 * pi * s / S_
        for r, y in ((r0, -w / 2), (r1, -w / 2), (r1, w / 2), (r0, w / 2)):
            vs.append((r * math.cos(a), y, r * math.sin(a)))
    for s in range(S_):
        n = (s + 1) % S_
        for k in range(4):
            fs.append((s * 4 + k, n * 4 + k, n * 4 + (k + 1) % 4, s * 4 + (k + 1) % 4))
    ob = mesh(vs, fs, m, parent, loc)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    return ob


def coil(parent, r, turns, wire, z0):
    cu = bpy.data.curves.new("coil", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = wire; cu.bevel_resolution = 2
    for layer in range(4):
        sp = cu.splines.new("POLY"); n = turns * 40; sp.points.add(n - 1)
        for i, p in enumerate(sp.points):
            a = i / 40 * 2 * pi; rr = r + layer * wire * 1.9 + R.uniform(-.003, .003)
            p.co = (rr * math.cos(a), rr * math.sin(a), z0 + wire + i / n * turns * wire * 1.75, 1)
    ob = G.link(bpy.data.objects.new("coil", cu)); ob.parent = parent; ob.data.materials.append(M["copper"])


ARM = {}


def st_industria(S):
    # robot cell: arm loading new product on a pallet, CNC machine behind
    g = G.group("cnc", loc=(0.55, 0.85, 0), parent=S)
    B((1.9, 0.85, 1.45), (0, 0, 0.78), "white", g, bevel=0.04); B((1.94, 0.88, 0.12), (0, 0, 0.06), "dark", g)
    B((0.92, 0.03, 0.82), (-0.30, -0.425, 0.92), "dark", g, bevel=0.02); B((0.82, 0.02, 0.70), (-0.30, -0.442, 0.94), "glass", g, bevel=0.03)
    B((0.03, 0.05, 0.40), (0.10, -0.46, 0.90), "steel", g); B((1.9, 0.01, 0.05), (0, -0.43, 1.40), "green", g, bevel=0)
    B((0.40, 0.06, 0.60), (0.62, -0.45, 1.02), "dark", g, bevel=0.015); B((0.30, 0.01, 0.20), (0.62, -0.485, 1.16), "scr", g, bevel=0)
    for k in range(12):
        B((0.018, 0.012, 0.018), (0.52 + (k % 4) * 0.065, -0.485, 0.84 + (k // 4) * 0.055), "grey", g, bevel=0.002)
    for k, m in enumerate(("led", "yellow", "orange")):
        C(0.035, 0.06, (0.80, 0, 1.70 - k * 0.062), m, g)
    cartons(S, (0.85, -0.68, 0), 2, 2, 2, dims=(0.5, 0.36, 0.28), rot=-0.12, scale=0.95)
    for k in range(2):
        motor(S, (-0.20 + k * 0.02, -1.22 + k * 0.0, 0.0), "green", 0.9, 0.1) if k == 0 else None
    # arm (animated): base yaw + small pitch
    C(0.26, 0.10, (-0.72, -0.15, 0.05), "dark", S, segs=48); C(0.20, 0.16, (-0.72, -0.15, 0.17), "grey", S, segs=48)
    a0 = G.group("ArmYaw", loc=(-0.72, -0.15, 0.25), parent=S)
    C(0.21, 0.22, (0, 0, 0.11), "green", a0, segs=48); B((0.30, 0.30, 0.22), (0, 0, 0.28), "green", a0, bevel=0.05)
    a1 = G.group("ArmUp", loc=(0.0, 0, 0.34), parent=a0)
    C(0.14, 0.36, (0, 0, 0), "dark", a1, "y")
    prism([(-0.11, 0), (0.11, 0), (0.075, 0.82), (-0.075, 0.82)], 0.20, (0, 0, 0), "green", a1, bevel=0.035)
    a2 = G.group("ArmFore", loc=(0, 0, 0.82), parent=a1)
    C(0.11, 0.30, (0, 0, 0), "dark", a2, "y")
    prism([(-0.16, -0.10), (0.10, -0.10), (0.72, -0.055), (0.72, 0.055), (0.10, 0.10), (-0.16, 0.10)], 0.17, (0, 0, 0), "green", a2, bevel=0.03)
    C(0.055, 0.20, (0.80, 0, 0), "steel", a2, "x")
    a3 = G.group("ArmWrist", loc=(0.92, 0, 0), parent=a2)
    C(0.065, 0.16, (0, 0, 0), "dark", a3, "y"); C(0.045, 0.16, (0, 0, -0.09), "steel", a3)
    B((0.34, 0.24, 0.035), (0, 0, -0.18), "dark", a3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            C(0.03, 0.04, (sx * 0.12, sy * 0.08, -0.215), "rubber", a3, r2=0.018, segs=20)
    B((0.46, 0.34, 0.26), (0, 0, -0.365), G.cardboard(), a3)
    B((0.05, 0.342, 0.262), (0, 0, -0.365), G.mat("CycTape", (0.36, 0.27, 0.15), rough=0.3), a3, bevel=0)
    pipe([(0, 0.10, 0.2), (-0.22, 0.12, 0.6), (-0.15, 0.12, 0.95), (0.05, 0.1, 0.98)], 0.018, "black", a1)
    ARM.update(yaw=a0, up=a1, fore=a2, wrist=a3)


# ── Poly Haven props (CC0) around each station: real scanned/modelled detail next to the built machines
def dress_coleta(S):
    W.place("hand_truck", S, (1.50, -0.30, 0), rot=-1.9)
    W.place("Barrel_02", S, (-1.45, -0.35, 0), rot=0.4); W.place("Barrel_02", S, (-1.50, 0.15, 0), rot=1.3)


def dress_central(S):
    for k in range(3):
        W.place("plastic_crate_02", S, (-1.38, -0.95, k * 0.0), rot=0.2 + k * 0.0) if k == 0 else None
    W.place("plastic_crate_02", S, (-1.30, -1.20, 0), rot=0.1)
    W.place("industrial_storage_cart", S, (1.45, 0.25, 0), rot=-1.45, scale=0.8)


def dress_avaliacao(S):
    W.place("metal_tool_chest", S, (1.55, 0.25, 0), rot=-1.6)
    W.place("circuit_board", S, (0.62, -0.05, 0.94), rot=0.3)


def dress_mercado(S):
    W.place("portable_generator", S, (1.45, 0.20, 0), rot=-1.3)
    W.place("hand_truck", S, (-1.55, 0.05, 0), rot=1.1)


def dress_desmontagem(S):
    W.place("old_tyre", S, (1.45, 0.55, 0), rot=0.3)
    W.place("rusted_wheel_rim_01", S, (1.55, -0.20, 0), rot=0.8)
    W.place("barrel_03", S, (-1.55, 0.55, 0), rot=0.2)


def dress_reciclagem(S):
    W.place("propane_tank", S, (-1.55, -0.40, 0), rot=0.5)
    W.place("barrel_03", S, (1.55, 0.25, 0), rot=1.2); W.place("Barrel_02", S, (1.45, -0.30, 0), rot=0.3)


def dress_insumos(S):
    W.place("plastic_crate_02", S, (1.45, 0.75, 0), rot=-0.3)
    W.place("hand_truck", S, (-1.55, -0.20, 0), rot=2.2)


def dress_industria(S):
    W.place("metal_tool_chest", S, (-1.55, 0.55, 0), rot=1.4)
    W.place("power_box_01", S, (1.62, 0.55, 0.9), rot=-1.57)


DRESS = [dress_coleta, dress_central, dress_avaliacao, dress_mercado, dress_desmontagem, dress_reciclagem, dress_insumos, dress_industria]
STATIONS = [st_coleta, st_central, st_avaliacao, st_mercado, st_desmontagem, st_reciclagem, st_insumos, st_industria]
theta = lambda i: -pi / 2 + i * 2 * pi / N

roots = []
for i, build in enumerate(STATIONS):
    t = theta(i)
    root = G.group(f"Station{i + 1}", loc=(RING * math.cos(t), RING * math.sin(t), 0.12), rot_z=t + pi / 2 - 0.36, parent=None)  # turned a little: three-quarter view
    build(root)
    DRESS[i](root)
    roots.append(root)
    C(PLAT, 0.10, (0, 0, -0.05), "plat", root, segs=128); C(PLAT + 0.035, 0.022, (0, 0, -0.045), "led", root, segs=128); C(PLAT - 0.06, 0.05, (0, 0, -0.095), "black", root, segs=128)
if WEB:
    W.lighten()
for i, root in enumerate(roots):
    if i == 7:  # keep the arm rig alive: bake each joint on its own
        arm_objs = [ARM[k] for k in ("wrist", "fore", "up", "yaw")]
        par = {}
        for a in arm_objs:
            par[a] = (a.parent, a.matrix_local.copy()); w = a.matrix_world.copy(); a.parent = None; a.matrix_world = w
        bpy.context.view_layer.update()
        for a in arm_objs:
            bake(a)
        bake(root)
        for a in reversed(arm_objs):
            a.parent = par[a][0]; a.matrix_parent_inverse = Matrix.Identity(4); a.matrix_local = par[a][1]
    elif i == 1:
        w = LINE["g"].matrix_local.copy(); LINE["g"].parent = None
        bake(root)
        LINE["g"].parent = root; LINE["g"].matrix_parent_inverse = Matrix.Identity(4); LINE["g"].matrix_local = w
        LINE["x"] = LINE["g"].location.x
    else:
        bake(root)

# ── conveyor ring, goods and centre piece ────────────────────────────────────
ring = G.group("Ring", parent=None)


def band(r0, r1, z0, z1, m, S_=256):
    vs, fs = [], []
    for s in range(S_):
        a = 2 * pi * s / S_
        for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1)):
            vs.append((r * math.cos(a), r * math.sin(a), z))
    for s in range(S_):
        n = (s + 1) % S_
        for k in range(4):
            fs.append((s * 4 + (k + 1) % 4, n * 4 + (k + 1) % 4, n * 4 + k, s * 4 + k))
    return mesh(vs, fs, m, ring)


BH = 0.62
band(BELT - 0.36, BELT + 0.36, BH - 0.03, BH, "rubber")
for r in (BELT - 0.40, BELT + 0.40):
    band(r - 0.03, r + 0.03, BH - 0.14, BH + 0.05, "grey"); band(r - 0.034, r + 0.034, BH + 0.005, BH + 0.022, "led")
for k in range(48):
    a = 2 * pi * k / 48
    for r in (BELT - .34, BELT + .34):
        ob = B((0.06, 0.06, BH - .12), (r * math.cos(a), r * math.sin(a), (BH - .12) / 2), "dark", ring)
        ob.rotation_euler[2] = a
bake(ring)
goods = G.group("Goods", parent=None)
K = 40
for k in range(K):
    a = 2 * pi * k / K
    g = G.group("good", loc=(BELT * math.cos(a), BELT * math.sin(a), BH), rot_z=a + pi / 2 + R.uniform(-.1, .1), parent=goods)
    kind = k % 5
    if kind in (0, 3):
        d = (R.uniform(.34, .5), R.uniform(.28, .38), R.uniform(.22, .36)); B(d, (0, 0, d[2] / 2), G.cardboard(), g)
        B((0.05, d[1] + .002, d[2] + .002), (0, 0, d[2] / 2), G.mat("CycTape", (0.36, 0.27, 0.15), rough=0.3), g, bevel=0)
    elif kind == 1:
        motor(g, (0, 0, 0), "blue", 0.85, R.uniform(-.2, .2))
    elif kind == 2:
        for sx in (-1, 1):
            B((.02, .36, .22), (sx * .25, 0, .11), "green", g)
        for sy in (-1, 1):
            B((.5, .02, .22), (0, sy * .18, .11), "green", g)
        B((.48, .34, .02), (0, 0, .12), "dark", g, bevel=0)
        chips(160, .026, lambda: Vector((R.uniform(-.22, .22), R.uniform(-.15, .15), R.uniform(.15, .21))), R.choice(["alu", "copper"]), g)
    else:
        B((.44, .40, .10), (0, 0, .05), "dark", g); B((.44, .40, .10), (0, 0, .155), "grey", g); B((.40, .01, .05), (0, -.2, .155), "black", g, bevel=0); B((.02, .012, .02), (.16, -.205, .155), "led", g, bevel=0)
bake(goods)

# centre: three chasing arrows on a low plinth
hub = G.group("Hub", parent=None)
C(3.0, 0.10, (0, 0, 0.05), "plat", hub, segs=128); C(3.03, 0.02, (0, 0, 0.06), "led", hub, segs=128)
arrows = G.group("Arrows", loc=(0, 0, 0.45), parent=hub)
for k in range(3):
    vs, fs, n = [], [], 40
    span = 2 * pi / 3 * 0.62
    for s in range(n + 1):
        a = k * 2 * pi / 3 + s / n * span
        for r, z in ((1.35, 0), (1.95, 0), (1.95, .42), (1.35, .42)):
            vs.append((r * math.cos(a), r * math.sin(a), z))
    for s in range(n):
        for q in range(4):
            fs.append((s * 4 + q, s * 4 + (q + 1) % 4, (s + 1) * 4 + (q + 1) % 4, (s + 1) * 4 + q))
    fs.append((3, 2, 1, 0))
    o = len(vs); a = k * 2 * pi / 3 + span; a2 = a + 0.42  # arrow head
    for r, an in ((1.02, a), (2.28, a), (1.65, a2)):
        vs += [(r * math.cos(an), r * math.sin(an), -.02), (r * math.cos(an), r * math.sin(an), .44)]
    fs += [(o, o + 4, o + 2), (o + 1, o + 3, o + 5), (o, o + 2, o + 3, o + 1), (o + 2, o + 4, o + 5, o + 3), (o + 4, o, o + 1, o + 5)]
    ob = mesh(vs, fs, "green", arrows)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    md = ob.modifiers.new("b", "BEVEL"); md.width = .03; md.segments = 3

mesh([(45 * math.cos(2 * pi * k / 96), 45 * math.sin(2 * pi * k / 96), 0) for k in range(96)], [tuple(range(96))], "floor", None)


# ── camera path, lights and motion ───────────────────────────────────────────
def smooth(x):
    x = max(0.0, min(1.0, x)); return x * x * x * (x * (6 * x - 15) + 10)


def lerp(a, b, t):
    return a + (b - a) * t


DRIFT = math.radians(7)


def pose(f):
    """f = 0 … TOTAL-1 → (station angle, wide 0..1, lift 0..1)"""
    step = 2 * pi / N
    if f < DIVE:
        u = smooth(f / DIVE); return theta(0) - DRIFT / 2 - (1 - u) * 0.9, 1 - u, 0
    f2 = f - DIVE
    for i in range(N):
        if f2 < HOLD:
            return theta(i) - DRIFT / 2 + DRIFT * f2 / HOLD, 0, 0
        f2 -= HOLD
        if i < N - 1:
            if f2 < MOVE:
                # constant drift speed at both ends so holds and moves join without a stop
                x = f2 / MOVE; d = step - DRIFT; v = DRIFT / HOLD * MOVE / d
                u = v * x + (1 - v) * smooth(x)
                return theta(i) + DRIFT / 2 + d * u, 0, math.sin(pi * x) ** 2
            f2 -= MOVE
    u = smooth((f2 + 1) / OUTRO)
    return theta(N - 1) + DRIFT / 2 + u * 0.9, u, 0


cam = G.link(bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))); scene.camera = cam
tgt = G.link(bpy.data.objects.new("Tgt", None))
c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.clip_end = 120

rig = G.link(bpy.data.objects.new("Rig", None))  # lights travel with the camera


def area(name, loc, look, energy, size, color=(1, 1, 1), parent=rig):
    d = bpy.data.lights.new(name, "AREA"); d.energy = energy; d.size = size; d.color = color
    o = G.link(bpy.data.objects.new(name, d)); o.parent = parent; o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return d


# rig frame: +X points from the world centre to the station, +Y along the travel direction
F = (RING, 0, 0.8)
LIGHTS = [(area("Key", (RING + 3.6, -3.6, 4.6), F, 1, 2.4, (1.0, 0.96, 0.90)), 520, 0.6),
          (area("Fill", (RING + 4.6, 3.8, 2.4), F, 1, 3.0, (0.86, 0.93, 1.0)), 130, 0.3),
          (area("Top", (RING, 0, 5.4), F, 1, 3.0), 260, 0.8),
          (area("Rim", (RING - 4.2, 2.4, 4.4), F, 1, 2.2, (0.90, 0.96, 1.0)), 520, 0.6)]
WIDE = area("Wide", (0, 0, 15), (0, 0, 0), 1, 17, parent=None)

arm_rest = {k: ARM[k].matrix_local.copy() for k in ARM}


def apply(f):
    ang, wide, lift = pose(f)
    ca, sa = math.cos(ang), math.sin(ang)
    rad = lerp(RING + 9.2 + lift * 1.6, 23.5, wide); z = lerp(3.0 + lift * 1.1, 19.0, wide)
    cam.location = (rad * ca, rad * sa, z)
    tr = lerp(RING - 0.35, 0.0, wide); tgt.location = (tr * ca, tr * sa, lerp(0.86, 0.0, wide))
    cam.data.lens = lerp(48, 34.5, wide)
    cam.data.shift_x = lerp(-0.135, -0.10, wide); cam.data.shift_y = lerp(0.0, -0.025, wide)
    if OPT.portrait:
        cam.data.sensor_fit = "HORIZONTAL"; cam.data.lens = lerp(74, 41, wide); cam.data.shift_x = 0; cam.data.shift_y = lerp(-0.04, -0.02, wide)
    cam.data.dof.aperture_fstop = lerp(0.9, 8, wide)
    rig.rotation_euler = (0, 0, ang)
    for d, e, w in LIGHTS:
        d.energy = e * lerp(1, w, wide)
    WIDE.energy = lerp(420, 6500, wide)
    goods.rotation_euler = (0, 0, f / TOTAL * 2 * pi * 1.5)
    arrows.rotation_euler = (0, 0, f / TOTAL * 2 * pi * 1.2)
    u = (f - DIVE) / (HOLD + MOVE)  # station units: 1 = arriving at the scanner
    LINE["g"].location.x = LINE["x"] + max(-.05, min(.55, (u - 1) * 0.55))
    p = f / 46 * 2 * pi
    ARM["yaw"].rotation_euler = (0, 0, 0.05 + 0.42 * math.sin(p))
    up, fore = 0.30 + 0.07 * math.sin(p * 2), 0.28 + 0.10 * math.sin(p * 2 + 1)
    ARM["up"].rotation_euler = (0, up, 0); ARM["fore"].rotation_euler = (0, fore, 0); ARM["wrist"].rotation_euler = (0, -up - fore, 0)


world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]; bg.inputs["Strength"].default_value = 1.0
# studio dome seen only by reflections and bounce light (the camera sees black): keeps metals from going black
WN, WL = world.node_tree.nodes, world.node_tree.links
tc = WN.new("ShaderNodeTexCoord"); sep = WN.new("ShaderNodeSeparateXYZ"); ramp = WN.new("ShaderNodeValToRGB")
e = ramp.color_ramp.elements
e[0].position = 0.0; e[0].color = (0.010, 0.011, 0.012, 1); e[1].position = 1.0; e[1].color = (0.10, 0.11, 0.12, 1)
for pos, v in ((0.16, 0.03), (0.30, 0.62), (0.46, 0.62), (0.60, 0.07)):
    k = e.new(pos); k.color = (v, v * 1.02, v * 1.05, 1)
lp = WN.new("ShaderNodeLightPath"); mx = WN.new("ShaderNodeMix"); mx.data_type = "RGBA"
WL.new(tc.outputs["Generated"], sep.inputs[0]); WL.new(sep.outputs["Z"], ramp.inputs["Fac"]); WL.new(lp.outputs["Is Camera Ray"], mx.inputs["Factor"])
mul = WN.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.inputs["Factor"].default_value = 0.62; mul.inputs[7].default_value = (0, 0, 0, 1)
WL.new(ramp.outputs["Color"], mul.inputs[6]); WL.new(mul.outputs[2], mx.inputs[6]); mx.inputs[7].default_value = (0.0015, 0.0017, 0.0018, 1)
WL.new(mx.outputs[2], bg.inputs["Color"])
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
r = scene.render
r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in {e.identifier for e in r.bl_rna.properties["engine"].enum_items} else "BLENDER_EEVEE"
for k, v in (("taa_render_samples", OPT.samples), ("use_raytracing", True), ("use_shadows", True)):
    if hasattr(scene.eevee, k):
        setattr(scene.eevee, k, v)
r.resolution_x, r.resolution_y, r.resolution_percentage = OPT.w, OPT.h, 100
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
r.use_persistent_data = True
# clean frames compress far better than noisy ones: full-res ray tracing, denoised, no fireflies
ev = scene.eevee
rt = ev.ray_tracing_options
for k, v in (("resolution_scale", "1"), ("use_denoise", True), ("denoise_spatial", True), ("denoise_temporal", True), ("denoise_bilateral", True), ("trace_max_roughness", 0.6)):
    try:
        setattr(rt, k, v)
    except (TypeError, AttributeError):
        pass
for k, v in (("shadow_ray_count", 3), ("shadow_step_count", 8), ("shadow_resolution_scale", 1.0), ("clamp_surface_indirect", 8.0), ("fast_gi_resolution", "1")):
    try:
        setattr(ev, k, v)
    except (TypeError, AttributeError):
        pass
r.filter_size = 1.2

out = os.path.abspath(OPT.out); os.makedirs(os.path.join(out, "frames"), exist_ok=True)
hold_mid = [DIVE + i * (HOLD + MOVE) + HOLD // 2 for i in range(N)]
json.dump(dict(total=TOTAL, dive=DIVE, hold=HOLD, move=MOVE, outro=OUTRO, stations=hold_mid), open(os.path.join(out, "timeline.json"), "w"))
print("OBJECTS", len(bpy.data.objects), "FRAMES", TOTAL, flush=True)
if WEB:
    apply(0)
    W.export(os.path.abspath(OPT.export))
    json.dump(dict(total=TOTAL, dive=DIVE, hold=HOLD, move=MOVE, outro=OUTRO, n=N, ring=RING, belt=BELT, drift=DRIFT,
                   stations=hold_mid, line_x=LINE["x"]), open(os.path.splitext(os.path.abspath(OPT.export))[0] + ".json", "w"))
    sys.exit(0)
if OPT.save:
    apply(0); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OPT.save))

if OPT.stills:
    for s in OPT.stills.split(","):
        f = hold_mid[int(s[1:]) - 1] if s.startswith("s") else int(s)
        apply(f); r.filepath = os.path.join(out, f"still-{s}.png"); bpy.ops.render.render(write_still=True)
else:
    for f in range(OPT.start - 1, min(OPT.end or TOTAL, TOTAL), OPT.stride):
        p = os.path.join(out, "frames", f"{f // OPT.stride + 1:04d}.png")
        if os.path.exists(p) and os.path.getsize(p) > 0:
            continue  # resumable
        apply(f); r.filepath = p; bpy.ops.render.render(write_still=True)
print("RENDER_DONE", out, flush=True)
