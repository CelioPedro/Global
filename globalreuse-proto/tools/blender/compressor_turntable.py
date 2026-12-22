# Used industrial air compressor on a EUR pallet — horizontal receiver tank, twin-cylinder pump with
# cooling fins, electric motor, belt guard, pressure switch and gauge. 360° turntable.
#   blender -b -P tools/blender/compressor_turntable.py -- --preview --angle 0 --res 1080
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grscene as G  # noqa: E402

A = G.args(out="render/compressor")
R = G.rng(A.seed)
G.reset()

TANK = G.worn("TankPaint", (0.05, 0.085, 0.12), rough=0.45, metal=0.3, wear=0.45)
PUMP = G.worn("PumpCast", (0.09, 0.095, 0.1), rough=0.55, metal=0.6, wear=0.35)
MOTOR = G.worn("MotorPaint", (0.03, 0.12, 0.07), rough=0.45, metal=0.3, wear=0.4)
GUARD = G.worn("GuardPaint", (0.55, 0.42, 0.04), rough=0.5, metal=0.2, wear=0.35)
STEEL = G.worn("Steel", (0.45, 0.46, 0.47), rough=0.35, metal=1.0, wear=0.2)
BRASS = G.mat("Brass", (0.65, 0.45, 0.15), rough=0.3, metal=1.0)
DARK = G.mat("Dark", (0.01, 0.01, 0.01), rough=0.6)
GAUGE = G.mat("GaugeFace", (0.85, 0.85, 0.82), rough=0.3)
GLASS = G.mat("GaugeGlass", (0.9, 0.95, 1.0), rough=0.02, alpha=0.15)
COPPER = G.mat("CopperPipe", (0.72, 0.36, 0.2), rough=0.3, metal=1.0)

pal = G.group("PalletLot")
deck = G.eur_pallet(pal)


def ellipsoid(name, r, sx, loc, material, parent):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=r)
    bmesh.ops.scale(bm, vec=Vector((sx, 1, 1)), verts=bm.verts)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me); bm.free()
    ob = G.link(bpy.data.objects.new(name, me)); ob.location = loc; ob.data.materials.append(material); ob.parent = parent
    return ob


# ═════ receiver tank (axis along X) ══════════════════════════════════════════
TR, TL = 0.21, 0.78
tz = deck + 0.07 + TR
tank = G.group("Tank", loc=(0, 0.02, 0), parent=pal)
G.cyl("tankBody", TR, TL, (0, 0, tz), TANK, rot=(0, math.pi / 2, 0), segs=48, parent=tank)
for s in (-1, 1):
    ellipsoid("tankHead", TR, 0.42, (s * TL / 2, 0, tz), TANK, tank)
    for sy in (-1, 1):  # welded feet
        G.box("foot", (0.05, 0.05, 0.08), (s * 0.27, sy * 0.13, deck + 0.04), TANK, parent=tank)
        G.box("footPad", (0.09, 0.07, 0.008), (s * 0.27, sy * 0.13, deck + 0.004), TANK, parent=tank)
G.cyl("weldSeam", TR + 0.002, 0.008, (-0.12, 0, tz), STEEL, rot=(0, math.pi / 2, 0), segs=48, parent=tank)
G.cyl("drain", 0.012, 0.05, (0.05, 0, tz - TR - 0.02), BRASS, parent=tank)
G.cyl("nameplate", 0.0, 0.0, (0, 0, 0), DARK, parent=tank).hide_render = True

# mounting plate on top of the tank
TOP = tz + TR
G.box("plate", (0.62, 0.36, 0.012), (0.02, 0, TOP + 0.006), TANK, parent=tank)
for s in (-1, 1):
    G.box("saddle", (0.05, 0.3, 0.05), (s * 0.24, 0, TOP - 0.015), TANK, parent=tank)

# ═════ twin-cylinder pump with fins ══════════════════════════════════════════
pump = G.group("Pump", loc=(0.12, -0.02, TOP + 0.012), parent=tank)
G.box("crankcase", (0.2, 0.16, 0.13), (0, 0, 0.065), PUMP, bevel=0.01, parent=pump)
for k, (x, tilt) in enumerate([(-0.055, -0.35), (0.055, 0.35)]):  # V-twin
    cyl = G.group(f"cyl{k}", loc=(x, 0, 0.12), parent=pump); cyl.rotation_euler = (0, tilt, 0)
    G.cyl("barrel", 0.045, 0.14, (0, 0, 0.07), PUMP, parent=cyl)
    for f in range(9):
        G.cyl("fin", 0.068, 0.006, (0, 0, 0.012 + f * 0.014), PUMP, segs=32, parent=cyl)
    G.box("head", (0.11, 0.11, 0.035), (0, 0, 0.155), PUMP, bevel=0.006, parent=cyl)
    for f in range(4):
        G.box("headFin", (0.12, 0.006, 0.03), (0, -0.04 + f * 0.027, 0.185), PUMP, bevel=0, parent=cyl)
G.cyl("flywheel", 0.11, 0.03, (0, 0.1, 0.09), STEEL, rot=(math.pi / 2, 0, 0), segs=48, parent=pump)
for k in range(6):
    a = k * math.tau / 6
    G.box("spoke", (0.012, 0.034, 0.18), (0, 0.1, 0.09), PUMP, rot=(0, a, 0), bevel=0, parent=pump)
G.box("airFilter", (0.07, 0.07, 0.05), (0.0, -0.06, 0.25), DARK, bevel=0.01, parent=pump)

# ═════ electric motor (axis along Y), belt guard ═════════════════════════════
motor = G.group("Motor", loc=(-0.2, -0.0, TOP + 0.012), parent=tank)
G.cyl("motorBody", 0.085, 0.26, (0, 0, 0.1), MOTOR, rot=(math.pi / 2, 0, 0), segs=40, parent=motor)
for f in range(14):  # cooling ribs
    a = f * math.tau / 14
    G.box("rib", (0.006, 0.24, 0.012), (0.088 * math.cos(a), 0, 0.1 + 0.088 * math.sin(a)), MOTOR,
          rot=(0, -a, 0), bevel=0, parent=motor)
G.cyl("fanCover", 0.08, 0.05, (0, -0.15, 0.1), MOTOR, rot=(math.pi / 2, 0, 0), segs=40, parent=motor)
for k in range(5):
    G.cyl("fanSlot", 0.065 - k * 0.012, 0.004, (0, -0.177, 0.1), DARK if k % 2 == 0 else MOTOR,
          rot=(math.pi / 2, 0, 0), segs=32, parent=motor)
G.box("termBox", (0.07, 0.08, 0.05), (0, 0.02, 0.2), MOTOR, bevel=0.006, parent=motor)
G.box("motorFeet", (0.16, 0.2, 0.02), (0, 0, 0.01), MOTOR, parent=motor)
G.cyl("pulley", 0.04, 0.03, (0, 0.15, 0.1), STEEL, rot=(math.pi / 2, 0, 0), parent=motor)
# belt guard spanning motor pulley → flywheel, with a grille
guard = G.group("Guard", loc=(-0.04, 0.165, TOP + 0.10), parent=tank)
G.box("guardShell", (0.42, 0.05, 0.2), (0, 0, 0), GUARD, bevel=0.03, parent=guard)
for k in range(10):
    G.box("grille", (0.025, 0.003, 0.14), (-0.16 + k * 0.035, 0.027, 0), DARK, bevel=0, parent=guard)

# ═════ pressure switch, gauge, safety valve, outlet pipe ═════════════════════
G.box("pswitch", (0.08, 0.06, 0.1), (-0.2, -0.14, TOP + 0.06), DARK, bevel=0.008, parent=tank)
gz = TOP + 0.13
G.cyl("gaugeBody", 0.035, 0.025, (-0.2, -0.17, gz), STEEL, rot=(math.pi / 2, 0, 0), parent=tank)
G.cyl("gaugeFace", 0.03, 0.002, (-0.2, -0.183, gz), GAUGE, rot=(math.pi / 2, 0, 0), parent=tank)
G.box("needle", (0.002, 0.001, 0.024), (-0.2, -0.185, gz + 0.005), DARK, rot=(0, 0.7, 0), bevel=0, parent=tank)
G.cyl("valve", 0.012, 0.06, (0.3, 0.1, TOP + 0.03), BRASS, parent=tank)
G.cyl("valveRing", 0.018, 0.01, (0.3, 0.1, TOP + 0.06), BRASS, parent=tank)
cu = bpy.data.curves.new("outlet", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.008; cu.bevel_resolution = 3
sp = cu.splines.new("BEZIER"); pts = [(0.17, -0.06, TOP + 0.3), (0.3, -0.1, TOP + 0.22), (0.33, -0.12, TOP + 0.02)]
sp.bezier_points.add(len(pts) - 1)
for bp, p in zip(sp.bezier_points, pts):
    bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
ob = G.link(bpy.data.objects.new("outlet", cu)); ob.data.materials.append(COPPER); ob.parent = tank

G.stage(A, target=(0, 0, 0.5), cam_loc=(3.0, -3.9, 2.1), lens=100, light_scale=1.1)
G.finish(A)
