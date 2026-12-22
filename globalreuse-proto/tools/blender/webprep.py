# Helpers that turn the cycle scene into a real-time web scene (glTF for js/components/cycle3d.js).
# Poly Haven props (CC0, assets-src/polyhaven, fetched by tools/fetch_polyhaven.py) are imported once and
# placed as linked copies, so the file stores each mesh once and the page can draw them instanced.
import math
import os

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PH = os.path.join(ROOT, "assets-src", "polyhaven", "models")
_lib = {}
BUDGET = {"cardboard_box_01": 260, "plastic_crate_02": 2500, "circuit_board": 1500}  # triangles per prop


def _import(name):
    """Import a Poly Haven glTF once; returns (mesh objects, their offsets) normalised to sit on z=0, centred in x/y."""
    if name in _lib:
        return _lib[name]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, name, f"{name}.gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    meshes = [o for o in new if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    off = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    # scanned props are dense; seen from a few metres away a fraction of the triangles looks the same
    budget = BUDGET.get(name, 3000) / max(1, len(meshes))
    dg = bpy.context.evaluated_depsgraph_get()
    for o in meshes:
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if tris > budget:
            m = o.modifiers.new("dec", "DECIMATE"); m.ratio = budget / tris; m.use_collapse_triangulate = True
            bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
            o.data = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
            o.modifiers.clear()
    parts = [(o.data, o.matrix_world.copy()) for o in meshes]
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    _lib[name] = (parts, off, hi - lo)
    return _lib[name]


def size(name):
    return _import(name)[2].copy()


def place(name, parent, loc=(0, 0, 0), rot=0.0, scale=1.0, fit=None, link_fn=None):
    """Put a linked copy of a Poly Haven prop under `parent`. fit=(x, y, z) scales it to that size."""
    from mathutils import Matrix
    parts, off, dims = _import(name)
    sc = Vector((scale,) * 3) if fit is None else Vector((fit[0] / dims.x, fit[1] / dims.y, fit[2] / dims.z))
    g = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(g)
    g.parent = parent; g.location = loc; g.rotation_euler[2] = rot; g.scale = sc
    g["keep"] = 1
    for me, mw in parts:
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        o.parent = g; o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_basis = Matrix.Translation(-off) @ mw
        o["keep"] = 1
    return g


def lighten():
    """Fewer polygons for the web: one bevel segment."""
    for o in bpy.data.objects:
        for m in o.modifiers:
            if m.type == "BEVEL":
                m.segments = 1


def box_uvs(ob, tile=1.0):
    """Cube-projected UVs in metres (world scale), for the tiling detail maps the page adds per material."""
    if ob.type != "MESH" or ob.get("keep") or ob.data.uv_layers:
        return
    s = ob.matrix_world.to_scale()
    bm = bmesh.new(); bm.from_mesh(ob.data)
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = (co[a] * s[a] / tile, co[b] * s[b] / tile)
    bm.to_mesh(ob.data); bm.free()


def flatten_materials():
    """glTF keeps only plain values: procedural colour/roughness ramps become their average, bump is dropped.
    The page adds photographic detail maps per material instead (js/components/cycle3d.js)."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(tuple(_lib)):
            continue
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not b:
            continue
        for name in ("Base Color", "Roughness", "Normal"):
            s = b.inputs.get(name)
            if not s or not s.is_linked:
                continue
            src = s.links[0].from_node
            ramp = src if src.type == "VALTORGB" else next((n for n in m.node_tree.nodes if n.type == "VALTORGB"), None)
            m.node_tree.links.remove(s.links[0])
            if name == "Base Color" and ramp:
                els = ramp.color_ramp.elements
                s.default_value = tuple(sum(e.color[i] for e in els) / len(els) for i in range(3)) + (1,)
            elif name == "Base Color" and m.name == "Cardboard":
                s.default_value = (0.33, 0.20, 0.09, 1)
            elif name == "Base Color" and m.name == "PalletWood":
                s.default_value = (0.24, 0.15, 0.07, 1)
            elif name == "Roughness":
                s.default_value = 0.7


def export(path):
    flatten_materials()
    for o in bpy.data.objects:
        if o.type == "MESH":
            box_uvs(o)
    bpy.context.view_layer.update()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_apply=True, export_yup=True,
        export_cameras=False, export_lights=False, export_animations=False,
        export_materials="EXPORT", export_image_format="AUTO", export_extras=False,
        export_normals=True, export_texcoords=True, export_tangents=False)
    tris = sum(len(o.data.loop_triangles) if o.type == "MESH" else 0 for o in bpy.data.objects)
    print("EXPORTED", path, "objects", sum(o.type == "MESH" for o in bpy.data.objects), flush=True)
