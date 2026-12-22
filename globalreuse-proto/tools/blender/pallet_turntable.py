# Procedural "estoque parado" pallet — 360° turntable, same format as the Registix keyframe video
# (1440x1440, 30 fps, 270 frames, black background, seamless loop).
#
# Run (Blender in background, no UI):
#   blender -b -P tools/blender/pallet_turntable.py -- --preview            -> render/pallet/preview.png (frame 1)
#   blender -b -P tools/blender/pallet_turntable.py -- --frames 270         -> render/pallet/frames/0001.png …
# Options: --engine eevee|cycles  --samples N  --res 1440  --bg black|light  --seed 7  --out render/pallet
#          --layers 4  --wrap 1|0  --save scene.blend
# Encode afterwards with ffmpeg (see tools/blender/README.md).
import argparse
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--frames", type=int, default=270)
ap.add_argument("--res", type=int, default=1440)
ap.add_argument("--engine", default="eevee")
ap.add_argument("--samples", type=int, default=64)
ap.add_argument("--bg", default="black")
ap.add_argument("--seed", type=int, default=7)
ap.add_argument("--layers", type=int, default=4)
ap.add_argument("--wrap", type=int, default=1)
ap.add_argument("--out", default="render/pallet")
ap.add_argument("--preview", action="store_true")
ap.add_argument("--save", default="")
A = ap.parse_args(argv)
rnd = random.Random(A.seed)

# ── clean scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection


def link(ob):
    col.objects.link(ob)
    return ob


# ── materials
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def inp(bsdf, *names):
    for n in names:
        if n in bsdf.inputs:
            return bsdf.inputs[n]
    return None


def cardboard():
    m, N, L, b = principled("Cardboard")
    info = N.new("ShaderNodeObjectInfo")
    ramp = N.new("ShaderNodeValToRGB")  # per-box colour variation
    ramp.color_ramp.elements[0].color = (0.26, 0.15, 0.065, 1)
    ramp.color_ramp.elements[1].color = (0.40, 0.25, 0.11, 1)
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 6
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs["Factor"].default_value = 0.12
    L.new(info.outputs["Random"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], mix.inputs[6]); L.new(noise.outputs["Color"], mix.inputs[7])
    L.new(mix.outputs[2], b.inputs["Base Color"])
    inp(b, "Roughness").default_value = 0.85
    fine = N.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = 180
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.08
    L.new(fine.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def wood():
    m, N, L, b = principled("PalletWood")
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2, 30, 2)  # grain along the board
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 3; noise.inputs["Detail"].default_value = 8
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.13, 0.075, 0.035, 1)
    ramp.color_ramp.elements[1].color = (0.34, 0.22, 0.11, 1)
    L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs["Vector"], noise.inputs["Vector"])
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    inp(b, "Roughness").default_value = 0.8
    return m


def plain(name, rgb, rough, alpha=1.0):
    m, N, L, b = principled(name)
    b.inputs["Base Color"].default_value = (*rgb, 1)
    inp(b, "Roughness").default_value = rough
    if alpha < 1:
        inp(b, "Alpha").default_value = alpha
        if hasattr(m, "surface_render_method"):
            m.surface_render_method = "BLENDED"
        elif hasattr(m, "blend_method"):
            m.blend_method = "BLEND"
    return m


M_BOX, M_WOOD = cardboard(), wood()
M_TAPE = plain("Tape", (0.33, 0.20, 0.08), 0.3)
M_LABEL = plain("Label", (0.92, 0.92, 0.90), 0.6)
M_WRAP = plain("StretchFilm", (0.95, 0.97, 1.0), 0.05, alpha=0.07)


# ── geometry helpers
def box(name, dims, loc, mat, rot_z=0.0, bevel=0.004, parent=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(dims), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc; ob.rotation_euler[2] = rot_z
    ob.data.materials.append(mat)
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL"); mod.width = bevel; mod.segments = 3
        mod.limit_method = "NONE"
    if parent:
        ob.parent = parent
    return ob


pivot = link(bpy.data.objects.new("Turntable", None))

# ── EUR pallet 1.2 x 0.8 x 0.144
PX, PY, H_TOP = 1.2, 0.8, 0.144
for i, y in enumerate([-0.35, -0.175, 0, 0.175, 0.35]):  # top deck boards
    box(f"deck{i}", (PX, 0.1 if i in (0, 2, 4) else 0.08, 0.022), (0, y, H_TOP - 0.011), M_WOOD, parent=pivot)
for i, x in enumerate([-0.525, 0, 0.525]):  # blocks + stringer boards
    box(f"stringer{i}", (0.1, PY, 0.022), (x, 0, 0.122 - 0.011 - 0.0), M_WOOD, parent=pivot)
    for j, y in enumerate([-0.34, 0, 0.34]):
        box(f"block{i}{j}", (0.1 if i != 1 else 0.145, 0.12, 0.078), (x, y, 0.022 + 0.039), M_WOOD, parent=pivot)
    box(f"runner{i}", (0.1 if i != 1 else 0.145, PY, 0.022), (x, 0, 0.011), M_WOOD, parent=pivot)

# ── stack of cartons, 3 x 3 per layer
BW, BD, BH = 0.395, 0.262, 0.255
z = H_TOP
for layer in range(A.layers):
    for ix in range(3):
        for iy in range(3):
            dims = (BW - rnd.uniform(0, 0.012), BD - rnd.uniform(0, 0.01), BH - rnd.uniform(0, 0.008))
            loc = ((ix - 1) * 0.4 + rnd.uniform(-0.006, 0.006), (iy - 1) * 0.267 + rnd.uniform(-0.006, 0.006), z + dims[2] / 2)
            b = box(f"box{layer}{ix}{iy}", dims, loc, M_BOX, rot_z=rnd.uniform(-0.015, 0.015), parent=pivot)
            # packing tape over the top seam, running down the short sides
            if layer == A.layers - 1:
                box(f"tape{ix}{iy}", (dims[0] * 1.002, 0.05, 0.0015), (loc[0], loc[1], loc[2] + dims[2] / 2 + 0.0008), M_TAPE, bevel=0, parent=pivot)
            # shipping label on outward faces of perimeter boxes
            if (iy in (0, 2)) and rnd.random() < 0.45:
                side = -1 if iy == 0 else 1
                box(f"label{layer}{ix}{iy}", (0.10, 0.0015, 0.07),
                    (loc[0] + rnd.uniform(-0.1, 0.1), loc[1] + side * (dims[1] / 2 + 0.0009), loc[2] + rnd.uniform(-0.05, 0.05)),
                    M_LABEL, bevel=0, parent=pivot)
    z += BH

# ── stretch film around the stack (slightly wrinkled)
if A.wrap:
    hw = z - H_TOP
    w = box("wrap", (1.215, 0.815, hw + 0.01), (0, 0, H_TOP + hw / 2), M_WRAP, bevel=0.01, parent=pivot)
    sub = w.modifiers.new("sub", "SUBSURF"); sub.subdivision_type = "SIMPLE"; sub.levels = sub.render_levels = 4
    tex = bpy.data.textures.new("wrinkle", "CLOUDS"); tex.noise_scale = 0.08
    disp = w.modifiers.new("disp", "DISPLACE"); disp.texture = tex; disp.strength = 0.006; disp.mid_level = 0.5

# ── turntable animation: 0 → 360° linear, keys at 1 and frames+1 so frame N+1 == frame 1 (seamless loop)
pivot.rotation_euler = (0, 0, 0); pivot.keyframe_insert("rotation_euler", index=2, frame=1)
pivot.rotation_euler = (0, 0, math.tau); pivot.keyframe_insert("rotation_euler", index=2, frame=A.frames + 1)
ad = pivot.animation_data
if ad and ad.action:
    fcurves = getattr(ad.action, "fcurves", None)
    if fcurves is None:  # Blender 5 layered actions
        fcurves = [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
scene.frame_start, scene.frame_end = 1, A.frames
scene.render.fps = 30

# ── camera + lights
target = link(bpy.data.objects.new("Target", None)); target.location = (0, 0, 0.58)


def aim(ob):
    c = ob.constraints.new("TRACK_TO"); c.target = target; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"


cam = link(bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")))
cam.location = (3.0, -3.9, 2.1); cam.data.lens = 85; aim(cam); scene.camera = cam


def area(name, loc, energy, size):
    d = bpy.data.lights.new(name, "AREA"); d.energy = energy; d.size = size
    ob = link(bpy.data.objects.new(name, d)); ob.location = loc; aim(ob); return ob


area("Key", (-2.6, -2.8, 3.2), 260, 2.5)
area("Fill", (3.4, -1.2, 1.6), 70, 2.0)
area("Top", (0, 0, 4.0), 200, 3.0)
area("Rim", (0.6, 3.2, 2.6), 220, 2.0)

world = bpy.data.worlds.new("World"); scene.world = world; world.use_nodes = True
bgc = (0.0, 0.0, 0.0) if A.bg == "black" else (0.96, 0.96, 0.96)
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*bgc, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0 if A.bg == "black" else 1.0

# on the light backdrop a floor gives the contact shadow; on black it would only show up as a grey plane
if A.bg != "black":
    m_floor = plain("Floor", bgc, 1.0)
    sp = inp(m_floor.node_tree.nodes["Principled BSDF"], "Specular IOR Level", "Specular")
    if sp:
        sp.default_value = 0.0
    floor = box("Floor", (20, 20, 0.001), (0, 0, -0.0005), m_floor, bevel=0)
    if hasattr(floor, "is_shadow_catcher"):
        floor.is_shadow_catcher = True
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass

# ── render settings
r = scene.render
engines = {e.identifier for e in r.bl_rna.properties["engine"].enum_items}
if A.engine == "cycles":
    r.engine = "CYCLES"; scene.cycles.samples = A.samples; scene.cycles.use_denoising = True; scene.cycles.device = "CPU"
else:
    r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
    ev = scene.eevee
    if hasattr(ev, "taa_render_samples"):
        ev.taa_render_samples = A.samples
    if hasattr(ev, "use_raytracing"):
        ev.use_raytracing = True
    if hasattr(ev, "use_shadows"):
        ev.use_shadows = True
r.resolution_x = r.resolution_y = A.res
r.resolution_percentage = 100
r.film_transparent = False
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"

out = os.path.abspath(A.out)
os.makedirs(out, exist_ok=True)
if A.save:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save))
if A.preview:
    scene.frame_set(1)
    r.filepath = os.path.join(out, "preview.png")
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = os.path.join(out, "frames", "")
    bpy.ops.render.render(animation=True)
print("RENDER_DONE", out, r.engine)
