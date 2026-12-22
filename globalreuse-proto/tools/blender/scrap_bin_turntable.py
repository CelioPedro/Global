# Metal scrap — worn steel bin with forklift pockets, filled with a mound of steel profiles, tubes,
# plates, aluminium extrusions and copper wire coils. 360° turntable (same format as the other scenes).
#   blender -b -P tools/blender/scrap_bin_turntable.py -- --preview --angle 0 --res 1080
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grscene as G  # noqa: E402

A = G.args(out="render/scrap")
R = G.rng(A.seed)
G.reset()


def rust(name, paint, rust_amt=0.45):
    """Painted steel with rust patches (noise-driven ramp: rust → paint)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N["Principled BSDF"]
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 5; noise.inputs["Detail"].default_value = 12
    ramp = N.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position = rust_amt - 0.06; e[0].color = (0.16, 0.055, 0.02, 1)
    e[1].position = rust_amt + 0.04; e[1].color = (*paint, 1)
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    rr = N.new("ShaderNodeMapRange")  # rust is rough, paint less so
    rr.inputs["From Min"].default_value = rust_amt - 0.06; rr.inputs["From Max"].default_value = rust_amt + 0.04
    rr.inputs["To Min"].default_value = 0.9; rr.inputs["To Max"].default_value = 0.55
    L.new(noise.outputs["Fac"], rr.inputs["Value"]); L.new(rr.outputs["Result"], G.inp(b, "Roughness"))
    G.inp(b, "Metallic").default_value = 0.35
    fine = N.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = 120
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.15
    L.new(fine.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


BIN = rust("BinSteel", (0.055, 0.06, 0.065), 0.42)
STEEL = rust("ScrapSteel", (0.22, 0.22, 0.23), 0.35)
BLACK_STEEL = rust("BlackSteel", (0.05, 0.05, 0.05), 0.4)
ALU = G.worn("Aluminium", (0.62, 0.63, 0.65), rough=0.3, metal=1.0, wear=0.2)
COPPER = G.mat("Copper", (0.80, 0.36, 0.20), rough=0.32, metal=1.0)
COPPER_DULL = G.worn("CopperDull", (0.55, 0.24, 0.13), rough=0.45, metal=1.0, wear=0.3)
DARK = G.mat("Dark", (0.01, 0.01, 0.01), rough=0.7)

# ═════ the bin ═══════════════════════════════════════════════════════════════
binG = G.group("Bin")
BW, BD, BH, T, Z0 = 1.0, 0.8, 0.5, 0.02, 0.1
for sx in (-1, 1):  # forklift pockets (rectangular tubes) as the base
    G.box("pocket", (BW, 0.16, 0.1), (0, sx * 0.24, 0.05), BIN, bevel=0.004, parent=binG)
    G.box("pocketHole", (BW + 0.002, 0.12, 0.06), (0, sx * 0.24, 0.05), DARK, bevel=0, parent=binG)
G.box("binFloor", (BW, BD, T), (0, 0, Z0 + T / 2), BIN, parent=binG)
for sx in (-1, 1):
    G.box("binEnd", (T, BD, BH), (sx * (BW - T) / 2, 0, Z0 + BH / 2), BIN, parent=binG)
    G.box("lug", (0.03, 0.1, 0.08), (sx * (BW / 2 + 0.015), 0, Z0 + BH - 0.06), BIN, parent=binG)
for sy in (-1, 1):
    G.box("binSide", (BW, T, BH), (0, sy * (BD - T) / 2, Z0 + BH / 2), BIN, parent=binG)
    for k in (0.17, 0.34):  # stiffening ribs
        G.box("rib", (BW - 0.04, 0.025, 0.03), (0, sy * (BD / 2 + 0.012), Z0 + k), BIN, parent=binG)
# top lip
for sx in (-1, 1):
    G.box("lipE", (0.05, BD + 0.06, 0.025), (sx * (BW / 2 + 0.005), 0, Z0 + BH), BIN, parent=binG)
for sy in (-1, 1):
    G.box("lipS", (BW + 0.06, 0.05, 0.025), (0, sy * (BD / 2 + 0.005), Z0 + BH), BIN, parent=binG)

# ═════ the scrap mound ═══════════════════════════════════════════════════════
pile = G.group("Pile", parent=binG)
RIM = Z0 + BH


def spot(spread=1.0):
    x = R.uniform(-0.12, 0.12) * spread
    y = R.uniform(-0.24, 0.24) * spread
    mound = max(0.0, 1 - (x / 0.5) ** 2 - (y / 0.4) ** 2)
    return x, y, RIM - 0.10 + mound * 0.16 + R.uniform(-0.03, 0.03)


def rot():
    # long pieces lie roughly along the bin's length so they stay inside the walls; one end may lift over the rim
    return (R.uniform(-0.35, 0.35), R.uniform(-0.22, 0.22), R.choice([0.0, math.pi]) + R.uniform(-0.3, 0.3))


def angle_profile(length, leg, t, material):
    g = G.group("angle", loc=spot(), parent=pile); g.rotation_euler = rot()
    G.box("legA", (length, leg, t), (0, leg / 2, 0), material, bevel=0.002, parent=g)
    G.box("legB", (length, t, leg), (0, 0, leg / 2), material, bevel=0.002, parent=g)


def i_beam(length, h, w, t, material):
    g = G.group("ibeam", loc=spot(0.8), parent=pile); g.rotation_euler = rot()
    G.box("web", (length, t, h), (0, 0, 0), material, bevel=0.002, parent=g)
    for s in (-1, 1):
        G.box("flange", (length, w, t), (0, 0, s * (h - t) / 2), material, bevel=0.002, parent=g)


def tube(length, r, material, square=False):
    g = G.group("tube", loc=spot(), parent=pile); g.rotation_euler = rot()
    if square:
        G.box("sq", (length, 2 * r, 2 * r), (0, 0, 0), material, bevel=0.003, parent=g)
        G.box("sqIn", (length + 0.004, 1.6 * r, 1.6 * r), (0, 0, 0), DARK, bevel=0, parent=g)
    else:
        G.cyl("pipe", r, length, (0, 0, 0), material, rot=(0, math.pi / 2, 0), parent=g)
        G.cyl("pipeIn", r * 0.8, length + 0.004, (0, 0, 0), DARK, rot=(0, math.pi / 2, 0), parent=g)


def plate(w, d, t, material):
    g = G.group("plate", loc=spot(), parent=pile); g.rotation_euler = rot()
    G.box("plate", (w, d, t), (0, 0, 0), material, bevel=0.002, parent=g)


def coil(r, turns, wire, material):
    x, y, z = spot(0.9)
    cu = bpy.data.curves.new("coil", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = wire; cu.bevel_resolution = 2
    sp = cu.splines.new("POLY"); n = int(turns * 48); sp.points.add(n - 1)
    for i, p in enumerate(sp.points):
        a = i / 48 * math.tau
        rr = r + R.uniform(-0.004, 0.004)
        p.co = (rr * math.cos(a), rr * math.sin(a), i / n * turns * wire * 2.2, 1)
    ob = G.link(bpy.data.objects.new("coil", cu)); ob.data.materials.append(material)
    ob.parent = pile; ob.location = (x, y, z + 0.04); ob.rotation_euler = (R.uniform(-0.6, 0.6), R.uniform(-0.6, 0.6), R.uniform(0, 6))


for _ in range(7):
    angle_profile(R.uniform(0.5, 0.85), R.uniform(0.05, 0.08), 0.006, R.choice([STEEL, BLACK_STEEL]))
for _ in range(3):
    i_beam(R.uniform(0.55, 0.85), 0.12, 0.07, 0.008, BLACK_STEEL)
for _ in range(6):
    tube(R.uniform(0.45, 0.85), R.uniform(0.02, 0.04), R.choice([STEEL, ALU]), square=R.random() < 0.4)
for _ in range(5):
    plate(R.uniform(0.25, 0.5), R.uniform(0.15, 0.35), 0.008, R.choice([STEEL, BLACK_STEEL, ALU]))
for _ in range(5):
    tube(R.uniform(0.4, 0.75), 0.015, ALU, square=True)
for k in range(4):
    coil(R.uniform(0.08, 0.13), R.uniform(5, 9), 0.0045, COPPER if k % 2 == 0 else COPPER_DULL)

G.stage(A, target=(0, 0, 0.42), cam_loc=(3.0, -3.9, 2.25), lens=105, light_scale=1.1)
G.finish(A)
