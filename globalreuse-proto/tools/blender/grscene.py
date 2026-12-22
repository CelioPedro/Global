# Shared building blocks for the Global Reuse turntable scenes (Blender 4.2+ / 5.x, background mode).
# A scene script does:  import grscene as G; A = G.args(); G.reset(); ...build under G.pivot()...; G.finish(A)
import argparse
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

_pivot = None


def args(**defaults):
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", type=int, default=270)
    ap.add_argument("--res", type=int, default=1440)
    ap.add_argument("--engine", default="eevee")
    ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--bg", default="black")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--out", default=defaults.get("out", "render/scene"))
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--angle", type=float, default=0.0, help="preview: turntable angle in degrees")
    ap.add_argument("--save", default="")
    return ap.parse_args(argv)


def reset():
    global _pivot
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _pivot = link(bpy.data.objects.new("Turntable", None))
    return _pivot


def pivot():
    return _pivot


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ── materials ────────────────────────────────────────────────────────────────
def _principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def inp(bsdf, *names):
    for n in names:
        if n in bsdf.inputs:
            return bsdf.inputs[n]
    return None


_mats = {}


def mat(name, rgb, rough=0.5, metal=0.0, alpha=1.0, emit=None, emit_strength=0.0, spec=None):
    if name in _mats:
        return _mats[name]
    m, N, L, b = _principled(name)
    b.inputs["Base Color"].default_value = (*rgb, 1)
    inp(b, "Roughness").default_value = rough
    inp(b, "Metallic").default_value = metal
    if spec is not None and inp(b, "Specular IOR Level", "Specular"):
        inp(b, "Specular IOR Level", "Specular").default_value = spec
    if emit:
        inp(b, "Emission Color", "Emission").default_value = (*emit, 1)
        inp(b, "Emission Strength").default_value = emit_strength
    if alpha < 1:
        inp(b, "Alpha").default_value = alpha
        if hasattr(m, "surface_render_method"):
            m.surface_render_method = "BLENDED"
        elif hasattr(m, "blend_method"):
            m.blend_method = "BLEND"
    _mats[name] = m
    return m


def cardboard():
    if "Cardboard" in _mats:
        return _mats["Cardboard"]
    m, N, L, b = _principled("Cardboard")
    info = N.new("ShaderNodeObjectInfo")
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.26, 0.15, 0.065, 1)
    ramp.color_ramp.elements[1].color = (0.40, 0.25, 0.11, 1)
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 6
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs["Factor"].default_value = 0.12
    L.new(info.outputs["Random"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], mix.inputs[6]); L.new(noise.outputs["Color"], mix.inputs[7])
    L.new(mix.outputs[2], b.inputs["Base Color"])
    inp(b, "Roughness").default_value = 0.85
    _bump(N, L, b, 180, 0.08)
    _mats["Cardboard"] = m
    return m


def wood():
    if "PalletWood" in _mats:
        return _mats["PalletWood"]
    m, N, L, b = _principled("PalletWood")
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2, 30, 2)
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 3; noise.inputs["Detail"].default_value = 8
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.13, 0.075, 0.035, 1)
    ramp.color_ramp.elements[1].color = (0.34, 0.22, 0.11, 1)
    L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs["Vector"], noise.inputs["Vector"])
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    inp(b, "Roughness").default_value = 0.8
    _mats["PalletWood"] = m
    return m


def worn(name, rgb, rough=0.5, metal=0.0, wear=0.25):
    """Colour with a light grime/scuff variation (keeps flat plastics and paint from looking CG-clean)."""
    if name in _mats:
        return _mats[name]
    m, N, L, b = _principled(name)
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 14; noise.inputs["Detail"].default_value = 6
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = tuple(c * (1 - wear) for c in rgb) + (1,)
    ramp.color_ramp.elements[1].color = (*rgb, 1)
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    inp(b, "Roughness").default_value = rough
    inp(b, "Metallic").default_value = metal
    _bump(N, L, b, 400, 0.03)
    _mats[name] = m
    return m


# scenes seen from far away can coarsen the micro bump: a grain finer than a pixel shimmers from frame to frame
BUMP_SCALE = 1.0


def _bump(N, L, b, scale, strength):
    scale *= BUMP_SCALE
    fine = N.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = scale
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = strength
    L.new(fine.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs["Normal"], b.inputs["Normal"])


# ── geometry ─────────────────────────────────────────────────────────────────
def box(name, dims, loc, material, rot=(0, 0, 0), bevel=0.003, parent="pivot"):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(dims), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc; ob.rotation_euler = rot
    ob.data.materials.append(material)
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL"); mod.width = bevel; mod.segments = 3; mod.limit_method = "NONE"
    ob.parent = _pivot if parent == "pivot" else parent
    return ob


def cyl(name, r, depth, loc, material, rot=(0, 0, 0), segs=32, r2=None, parent="pivot", smooth=True):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    if smooth:
        for f in bm.faces:
            f.smooth = len(f.verts) == 4
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc; ob.rotation_euler = rot
    ob.data.materials.append(material)
    ob.parent = _pivot if parent == "pivot" else parent
    return ob


def group(name, loc=(0, 0, 0), rot_z=0.0, parent="pivot"):
    e = link(bpy.data.objects.new(name, None))
    e.location = loc; e.rotation_euler[2] = rot_z
    e.parent = _pivot if parent == "pivot" else parent
    return e


def eur_pallet(parent, top_only_center=(0, 0)):
    """1.2 x 0.8 x 0.144 m EUR pallet built from boards; returns the deck height."""
    W = wood()
    for i, y in enumerate([-0.35, -0.175, 0, 0.175, 0.35]):
        box(f"deck{i}", (1.2, 0.1 if i in (0, 2, 4) else 0.08, 0.022), (0, y, 0.133), W, parent=parent)
    for i, x in enumerate([-0.525, 0, 0.525]):
        box(f"stringer{i}", (0.1, 0.8, 0.022), (x, 0, 0.111), W, parent=parent)
        for j, y in enumerate([-0.34, 0, 0.34]):
            box(f"block{i}{j}", (0.1 if i != 1 else 0.145, 0.12, 0.078), (x, y, 0.061), W, parent=parent)
        box(f"runner{i}", (0.1 if i != 1 else 0.145, 0.8, 0.022), (x, 0, 0.011), W, parent=parent)
    return 0.144


# ── stage: camera, lights, world, turntable, render ──────────────────────────
def stage(A, target=(0, 0, 0.58), cam_loc=(3.0, -3.9, 2.1), lens=85, light_scale=1.0):
    scene = bpy.context.scene
    tgt = link(bpy.data.objects.new("Target", None)); tgt.location = target

    def aim(ob):
        c = ob.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"

    cam = link(bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")))
    cam.location = cam_loc; cam.data.lens = lens; aim(cam); scene.camera = cam
    for name, loc, energy, size in [("Key", (-2.6, -2.8, 3.2), 260, 2.5), ("Fill", (3.4, -1.2, 1.6), 70, 2.0),
                                    ("Top", (0, 0, 4.0), 200, 3.0), ("Rim", (0.6, 3.2, 2.6), 220, 2.0)]:
        d = bpy.data.lights.new(name, "AREA"); d.energy = energy * light_scale; d.size = size
        ob = link(bpy.data.objects.new(name, d)); ob.location = loc; aim(ob)

    world = bpy.data.worlds.new("World"); scene.world = world; world.use_nodes = True
    bgc = (0.0, 0.0, 0.0) if A.bg == "black" else (0.96, 0.96, 0.96)
    bgn = world.node_tree.nodes["Background"]
    bgn.inputs["Color"].default_value = (*bgc, 1)
    bgn.inputs["Strength"].default_value = 0.0 if A.bg == "black" else 1.0
    if A.bg != "black":
        fl = box("Floor", (20, 20, 0.001), (0, 0, -0.0005), mat("Floor", bgc, 1.0, spec=0.0), bevel=0, parent=None)
        if hasattr(fl, "is_shadow_catcher"):
            fl.is_shadow_catcher = True
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass


def center_on_pivot():
    """Shift the pivot's children so the turntable spins around the real footprint centre (x, y)."""
    bpy.context.view_layer.update()
    xs, ys = [], []
    for ob in _pivot.children_recursive:
        if ob.type in ("MESH", "CURVE"):
            for c in ob.bound_box:
                w = ob.matrix_world @ Vector(c)
                xs.append(w.x); ys.append(w.y)
    if not xs:
        return
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    for ch in _pivot.children:
        ch.location.x -= cx
        ch.location.y -= cy


def finish(A, center=True):
    scene = bpy.context.scene
    p = _pivot
    if center:
        center_on_pivot()
    p.rotation_euler = (0, 0, 0); p.keyframe_insert("rotation_euler", index=2, frame=1)
    p.rotation_euler = (0, 0, math.tau); p.keyframe_insert("rotation_euler", index=2, frame=A.frames + 1)
    ad = p.animation_data
    if ad and ad.action:
        fcs = getattr(ad.action, "fcurves", None)
        if fcs is None:
            fcs = [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
        for fc in fcs:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
    scene.frame_start, scene.frame_end = 1, A.frames
    scene.render.fps = 30

    r = scene.render
    engines = {e.identifier for e in r.bl_rna.properties["engine"].enum_items}
    if A.engine == "cycles":
        r.engine = "CYCLES"; scene.cycles.samples = A.samples; scene.cycles.use_denoising = True; scene.cycles.device = "CPU"
    else:
        r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
        ev = scene.eevee
        for attr, val in (("taa_render_samples", A.samples), ("use_raytracing", True), ("use_shadows", True)):
            if hasattr(ev, attr):
                setattr(ev, attr, val)
    r.resolution_x = r.resolution_y = A.res
    r.resolution_percentage = 100
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"

    out = os.path.abspath(A.out)
    os.makedirs(out, exist_ok=True)
    if A.save:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save))
    if A.preview:
        frame = 1 + round((A.angle % 360) / 360 * A.frames)
        scene.frame_set(frame)
        r.filepath = os.path.join(out, f"preview-{int(A.angle)}.png")
        bpy.ops.render.render(write_still=True)
    else:
        r.filepath = os.path.join(out, "frames", "")
        bpy.ops.render.render(animation=True)
    print("RENDER_DONE", out, r.engine)


def rng(seed):
    return random.Random(seed)
