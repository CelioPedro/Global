# Download the CC0 Poly Haven sources used by the cycle scene into assets-src/polyhaven (not committed).
#   python tools/fetch_polyhaven.py
import json
import os
import urllib.request

OUT = "assets-src/polyhaven"
MODELS = ["cardboard_box_01", "plastic_crate_02", "Barrel_02", "barrel_03", "portable_generator", "hand_truck",
          "metal_tool_chest", "steel_frame_shelves_01", "power_box_01", "old_tyre", "rusted_wheel_rim_01",
          "propane_tank", "circuit_board", "industrial_storage_cart", "mounted_fluorescent_lights"]
TEXTURES = ["hangar_concrete_floor", "painted_metal_shutter", "rusty_painted_metal", "metal_plate", "corrugated_iron_02"]
HDRIS = ["machine_shop_02", "studio_small_09"]
MAPS = ["Diffuse", "nor_gl", "Rough", "arm", "AO", "Metal", "Displacement"]
UA = {"User-Agent": "proto-builder"}


def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0:
        return 0
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(dst, "wb") as f:
        data = r.read(); f.write(data)
    return len(data)


def info(asset):
    with urllib.request.urlopen(urllib.request.Request(f"https://api.polyhaven.com/files/{asset}", headers=UA), timeout=60) as r:
        return json.load(r)


total = 0
for m in MODELS:
    g = info(m)["gltf"]["1k"]["gltf"]
    total += get(g["url"], f"{OUT}/models/{m}/{m}.gltf")
    for rel, f in g.get("include", {}).items():
        total += get(f["url"], f"{OUT}/models/{m}/{rel}")
    print("model", m)
for t in TEXTURES:
    d = info(t)
    for k in MAPS:
        if k in d and "1k" in d[k] and "jpg" in d[k]["1k"]:
            total += get(d[k]["1k"]["jpg"]["url"], f"{OUT}/textures/{t}/{k}.jpg")
    print("texture", t)
for h in HDRIS:
    total += get(info(h)["hdri"]["1k"]["hdr"]["url"], f"{OUT}/hdri/{h}.hdr")
    print("hdri", h)
print(round(total / 1e6, 1), "MB downloaded")
