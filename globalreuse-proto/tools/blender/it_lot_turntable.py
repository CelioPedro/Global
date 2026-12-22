# IT / ITAD lot — server rack on casters next to a EUR pallet with stacked laptops, two monitors
# and a crate of hard drives. 360° turntable in the same format as pallet_turntable.py.
#   blender -b -P tools/blender/it_lot_turntable.py -- --preview --angle 0 --res 1080
#   blender -b -P tools/blender/it_lot_turntable.py -- --frames 270 --res 1440
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grscene as G  # noqa: E402

A = G.args(out="render/it-lot")
R = G.rng(A.seed)
G.reset()

# ── materials
RACK = G.worn("RackPowderCoat", (0.05, 0.052, 0.056), rough=0.5, wear=0.35)
CHASSIS = G.worn("ServerChassis", (0.03, 0.032, 0.035), rough=0.45, metal=0.5, wear=0.3)
FACE = G.mat("Faceplate", (0.06, 0.065, 0.07), rough=0.4, metal=0.4)
BAY = G.mat("DriveBay", (0.14, 0.145, 0.15), rough=0.35, metal=0.6)
SILVER = G.mat("Silver", (0.62, 0.63, 0.64), rough=0.3, metal=1.0)
PORT = G.mat("Port", (0.004, 0.004, 0.004), rough=0.6)
LED_G = G.mat("LedGreen", (0.02, 0.2, 0.05), emit=(0.1, 1.0, 0.25), emit_strength=6)
LED_B = G.mat("LedBlue", (0.02, 0.05, 0.2), emit=(0.15, 0.4, 1.0), emit_strength=5)
LED_A = G.mat("LedAmber", (0.2, 0.1, 0.0), emit=(1.0, 0.55, 0.05), emit_strength=4)
CABLE_B = G.mat("CableBlue", (0.02, 0.12, 0.45), rough=0.45)
CABLE_Y = G.mat("CableYellow", (0.6, 0.45, 0.02), rough=0.45)
LAPTOP_D = G.worn("LaptopDark", (0.035, 0.036, 0.04), rough=0.4, metal=0.3, wear=0.3)
LAPTOP_S = G.worn("LaptopSilver", (0.42, 0.43, 0.45), rough=0.32, metal=0.85, wear=0.15)
SCREEN = G.mat("Screen", (0.004, 0.004, 0.006), rough=0.05, spec=0.7)
BEZEL = G.worn("MonitorPlastic", (0.02, 0.02, 0.022), rough=0.5, wear=0.3)
CRATE = G.worn("CratePlastic", (0.16, 0.165, 0.17), rough=0.65, wear=0.3)
HDD = G.mat("HddAlu", (0.55, 0.56, 0.57), rough=0.35, metal=1.0)
PCB = G.mat("Pcb", (0.01, 0.09, 0.03), rough=0.45)
RUBBER = G.mat("Rubber", (0.01, 0.01, 0.01), rough=0.8)
U = 0.0445

# ═════ one EUR pallet carries the whole lot ═════════════════════════════════
pal = G.group("PalletLot")
deck = G.eur_pallet(pal)

# ═════ 12U server cabinet, back-left (front faces -Y) ════════════════════════
rack = G.group("Rack", loc=(-0.29, 0.14, deck), rot_z=math.radians(-3), parent=pal)
z0, RH = 0.0, 0.66
G.box("rackBottom", (0.6, 0.5, 0.04), (0, 0, z0 + 0.02), RACK, parent=rack)
G.box("rackTop", (0.6, 0.5, 0.04), (0, 0, z0 + RH - 0.02), RACK, parent=rack)
for sx in (-1, 1):
    G.box("rackSide", (0.02, 0.5, RH), (sx * 0.29, 0, z0 + RH / 2), RACK, parent=rack)
G.box("rackBack", (0.56, 0.02, RH), (0, 0.24, z0 + RH / 2), RACK, parent=rack)
# perforated rear door: frame, hex-ish slot grid, handle and hinges
G.box("doorFrame", (0.52, 0.006, RH - 0.06), (0, 0.253, z0 + RH / 2), RACK, parent=rack)
for r in range(16):
    for c in range(11):
        x = -0.2 + c * 0.04 + (0.02 if r % 2 else 0)
        if abs(x) <= 0.215:
            G.box("perf", (0.026, 0.003, 0.018), (x, 0.2565, z0 + 0.07 + r * 0.033), PORT, bevel=0, parent=rack)
G.box("handle", (0.018, 0.02, 0.12), (0.225, 0.265, z0 + RH / 2), SILVER, bevel=0.004, parent=rack)
for zz in (0.12, RH - 0.12):
    G.box("hinge", (0.012, 0.016, 0.05), (-0.255, 0.26, z0 + zz), SILVER, bevel=0.002, parent=rack)
# side vents and top fan outlets
for sx in (-1, 1):
    for k in range(9):
        G.box("sideVent", (0.003, 0.3, 0.008), (sx * 0.3015, 0, z0 + RH - 0.12 - k * 0.018), PORT, bevel=0, parent=rack)
for fx in (-0.13, 0.13):
    G.cyl("fanRing", 0.075, 0.004, (fx, 0.0, z0 + RH + 0.001), PORT, parent=rack)
    G.cyl("fanHub", 0.025, 0.006, (fx, 0.0, z0 + RH + 0.002), CHASSIS, parent=rack)
    for k in range(4):
        G.box("fanGrill", (0.15, 0.004, 0.004), (fx, 0, z0 + RH + 0.005), SILVER, rot=(0, 0, k * math.pi / 4), bevel=0, parent=rack)
for sx in (-1, 1):
    G.box("rail", (0.03, 0.02, RH - 0.08), (sx * 0.235, -0.22, z0 + RH / 2), RACK, parent=rack)
    for k in range(int((RH - 0.1) / U)):  # rail holes as tiny dark notches
        G.box("hole", (0.008, 0.003, 0.008), (sx * 0.235, -0.2315, z0 + 0.06 + k * U), PORT, bevel=0, parent=rack)

FRONT = -0.218  # y of the device faceplates


def device(kind, units, z):
    h = units * U - 0.003
    zc = z + h / 2
    G.box(f"{kind}Chassis", (0.44, 0.42, h), (0, FRONT + 0.21, zc), CHASSIS, parent=rack)
    G.box(f"{kind}Face", (0.44, 0.004, h), (0, FRONT - 0.002, zc), FACE, parent=rack)
    for sx in (-1, 1):  # rack ears
        G.box("ear", (0.022, 0.004, h), (sx * 0.231, FRONT - 0.003, zc), SILVER if kind == "server" else FACE, parent=rack)
    yF = FRONT - 0.0045
    if kind == "server":
        cols, rows = (8, 1) if units == 1 else (12, 2) if units == 2 else (6, 3)
        bw, bh = 0.36 / cols - 0.003, h / rows - 0.006
        for r in range(rows):
            for c in range(cols):
                x = -0.18 + (c + 0.5) * 0.36 / cols
                zz = z + 0.003 + (r + 0.5) * h / rows
                G.box("bay", (bw, 0.004, bh), (x - 0.03, yF, zz), BAY, bevel=0.0008, parent=rack)
                G.box("led", (0.003, 0.003, 0.003), (x - 0.03 + bw / 2 - 0.004, yF - 0.002, zz + bh / 2 - 0.004),
                      LED_G if R.random() > 0.08 else LED_A, bevel=0, parent=rack)
        G.box("power", (0.006, 0.003, 0.006), (0.19, yF, zc), LED_B, bevel=0, parent=rack)
    elif kind in ("switch", "patch"):
        for c in range(24):
            for r in range(2 if kind == "switch" else 1):
                x = -0.17 + c * 0.0135
                zz = zc + (0.009 * (1 if r else -1) if kind == "switch" else 0)
                G.box("port", (0.011, 0.004, 0.008), (x, yF, zz), PORT, bevel=0, parent=rack)
                if kind == "switch" and R.random() > 0.35:
                    G.box("pled", (0.003, 0.003, 0.002), (x + 0.003, yF - 0.002, zz + 0.006), LED_G, bevel=0, parent=rack)
    elif kind == "ups":
        G.box("display", (0.06, 0.003, 0.03), (0.12, yF, zc + 0.01), LED_B, bevel=0, parent=rack)
        for k in range(14):
            G.box("vent", (0.012, 0.003, h * 0.6), (-0.19 + k * 0.018, yF, zc), PORT, bevel=0, parent=rack)
    return z + units * U


z = z0 + 0.05
cable_ports = []
for kind, units in [("ups", 2), ("server", 2), ("server", 1), ("server", 2), ("blank", 1), ("patch", 1), ("switch", 1), ("blank", 1)]:
    if kind == "switch":
        cable_ports.append(z + U / 2)
    z = device(kind, units, z)


def cable(name, pts, material, radius=0.0028):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = 3
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = G.link(bpy.data.objects.new(name, cu)); ob.data.materials.append(material); ob.parent = rack
    return ob


# patch cables from the switch looping down to the right-hand cable manager
for k, zc in enumerate(cable_ports * 8):
    x = -0.15 + k * 0.035
    drop = 0.05 + R.uniform(0.0, 0.07)
    cable(f"cable{k}", [(x, FRONT - 0.008, zc), (x + 0.02, FRONT - 0.05, zc - drop), (0.205, FRONT - 0.03, zc - drop - 0.05),
                        (0.215, FRONT + 0.01, zc - drop - 0.25)], CABLE_B if k % 3 else CABLE_Y)

# two monitors, back-right, one behind the other as packed for transport
for i, (x, y, rz) in enumerate([(0.30, 0.13, -0.10), (0.33, 0.30, 0.06)]):
    m = G.group(f"monitor{i}", loc=(x, y, deck), rot_z=rz, parent=pal)
    G.box("base", (0.24, 0.19, 0.014), (0, 0.02, 0.007), BEZEL, parent=m)
    G.box("neck", (0.06, 0.03, 0.2), (0, 0.05, 0.11), BEZEL, parent=m)
    G.box("panel", (0.56, 0.035, 0.34), (0, 0.025, 0.36), BEZEL, bevel=0.006, parent=m)
    G.box("screen", (0.535, 0.002, 0.305), (0, 0.0065, 0.365), SCREEN, bevel=0, parent=m)
    G.box("logoStrip", (0.56, 0.002, 0.022), (0, 0.0066, 0.2035), BEZEL, bevel=0, parent=m)

# stack of used laptops, front-left
lz = deck
for i in range(8):
    col = LAPTOP_S if i % 3 == 1 else LAPTOP_D
    g = G.group(f"laptop{i}", loc=(-0.33 + R.uniform(-0.015, 0.015), -0.27 + R.uniform(-0.012, 0.012), lz),
                rot_z=R.uniform(-0.09, 0.09), parent=pal)
    G.box("lapBase", (0.33, 0.235, 0.013), (0, 0, 0.0065), col, bevel=0.004, parent=g)
    G.box("lapSeam", (0.326, 0.231, 0.0015), (0, 0, 0.0138), PORT, bevel=0, parent=g)
    G.box("lapLid", (0.33, 0.235, 0.007), (0, 0, 0.018), col, bevel=0.003, parent=g)
    G.box("lapHinge", (0.24, 0.012, 0.012), (0, 0.112, 0.013), PORT, bevel=0.002, parent=g)
    lz += 0.0215

# open plastic crate full of 3.5" hard drives, front-right
crate = G.group("HddCrate", loc=(0.31, -0.23, deck), rot_z=math.radians(5), parent=pal)
CW, CD, CH, T = 0.40, 0.30, 0.20, 0.012
G.box("crateFloor", (CW, CD, T), (0, 0, T / 2), CRATE, parent=crate)
for sx in (-1, 1):
    G.box("crateEnd", (T, CD, CH), (sx * (CW - T) / 2, 0, CH / 2), CRATE, parent=crate)
    G.box("crateHandle", (0.004, 0.11, 0.035), (sx * (CW / 2 + 0.0005), 0, CH - 0.045), PORT, bevel=0.003, parent=crate)
for sy in (-1, 1):
    G.box("crateSide", (CW, T, CH), (0, sy * (CD - T) / 2, CH / 2), CRATE, parent=crate)
    for rz in (0.06, 0.13):
        G.box("crateRib", (CW - 0.03, 0.006, 0.01), (0, sy * (CD / 2 + 0.002), rz), CRATE, parent=crate)
for c in range(3):
    for r in range(10):
        x = -0.12 + c * 0.12
        y = -0.122 + r * 0.027
        tilt = R.uniform(-0.07, 0.07)
        d = G.group("hdd", loc=(x, y, T), parent=crate)
        d.rotation_euler = (tilt, 0, R.uniform(-0.02, 0.02))
        G.box("hddBody", (0.1016, 0.019, 0.147), (0, 0, 0.0735), HDD, bevel=0.002, parent=d)
        G.box("hddPcb", (0.095, 0.004, 0.13), (0, 0.0115, 0.07), PCB, bevel=0, parent=d)

G.stage(A, target=(0.0, 0, 0.40), cam_loc=(3.0, -3.9, 2.1), lens=112, light_scale=1.15)
G.finish(A)
