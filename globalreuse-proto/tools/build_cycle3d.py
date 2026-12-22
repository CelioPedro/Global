# Build everything the real-time "Ciclo completo" section loads (assets/gr/cycle3d) and vendor three.js.
#   python tools/build_cycle3d.py            (add --no-blender to reuse render/web/cycle.glb)
# Needs: Blender 5.x, tools/node_modules (bun add three @gltf-transform/cli), Poly Haven sources
# (python tools/fetch_polyhaven.py).
import json
import os
import shutil
import subprocess
import sys

from PIL import Image, ImageOps

BLENDER = r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
GT = os.path.join("tools", "node_modules", ".bin", "gltf-transform" + (".exe" if os.name == "nt" and os.path.exists("tools/node_modules/.bin/gltf-transform.exe") else ""))
OUT = "assets/gr/cycle3d"
TEX = "assets-src/polyhaven/textures"
os.makedirs(OUT, exist_ok=True)

if "--no-blender" not in sys.argv:
    subprocess.run([BLENDER, "-b", "-P", "tools/blender/cycle_world.py", "--", "--export", "render/web/cycle.glb"], check=True)
    # small environment map for reflections (512×256 is plenty for blurred industrial light)
    hdr = os.path.abspath("assets-src/polyhaven/hdri/machine_shop_02.hdr").replace("\\", "/")
    dst = os.path.abspath(f"{OUT}/env.hdr").replace("\\", "/")
    subprocess.run([BLENDER, "-b", "--python-expr",
                    f"import bpy; i=bpy.data.images.load('{hdr}'); i.scale(512,256); i.filepath_raw='{dst}'; i.file_format='HDR'; i.save()"], check=True)

subprocess.run(" ".join([f'"{GT}"', "optimize", "render/web/cycle.glb", f"{OUT}/cycle.glb", "--flatten false", "--join false",
                         "--palette false", "--simplify false", "--texture-compress webp", "--texture-size 512",
                         "--compress meshopt"]), shell=True, check=True)
shutil.copy("render/web/cycle.json", f"{OUT}/cycle.json")


# tiling detail maps (512 px WebP). "detail" = the photo's light/dark variation around 1.0, so the page can
# multiply it with any paint colour without changing the colour itself.
def detail(src, dst, lo=0.80):
    g = ImageOps.grayscale(Image.open(src)).resize((512, 512), Image.LANCZOS)
    g = ImageOps.autocontrast(g, cutoff=1)
    g = g.point(lambda v: int(255 * (lo + (1 - lo) * v / 255)))
    g.convert("RGB").save(dst, "WEBP", quality=82)


def copy(src, dst, q=82):
    Image.open(src).convert("RGB").resize((512, 512), Image.LANCZOS).save(dst, "WEBP", quality=q)


SETS = {"floor": "hangar_concrete_floor", "plate": "metal_plate", "paint": "rusty_painted_metal", "wall": "corrugated_iron_02", "rust": "rusty_painted_metal"}
for k, name in SETS.items():
    d = f"{TEX}/{name}"
    copy(f"{d}/nor_gl.jpg", f"{OUT}/{k}-nor.webp", 88)
    copy(f"{d}/Rough.jpg", f"{OUT}/{k}-rough.webp")
    if k in ("floor", "rust"):
        copy(f"{d}/Diffuse.jpg", f"{OUT}/{k}-col.webp")
    else:
        detail(f"{d}/Diffuse.jpg", f"{OUT}/{k}-detail.webp", 0.72 if k == "paint" else 0.82)

# three.js: only the files the section imports, same folder layout as the package
SRC = "tools/node_modules/three"
FILES = ["build/three.module.js", "build/three.core.js", "examples/jsm/loaders/GLTFLoader.js", "examples/jsm/loaders/HDRLoader.js",
         "examples/jsm/utils/BufferGeometryUtils.js", "examples/jsm/utils/SkeletonUtils.js", "examples/jsm/libs/meshopt_decoder.module.js",
         "examples/jsm/postprocessing/EffectComposer.js", "examples/jsm/postprocessing/RenderPass.js", "examples/jsm/postprocessing/ShaderPass.js",
         "examples/jsm/postprocessing/MaskPass.js", "examples/jsm/postprocessing/Pass.js", "examples/jsm/postprocessing/UnrealBloomPass.js",
         "examples/jsm/postprocessing/OutputPass.js", "examples/jsm/shaders/CopyShader.js", "examples/jsm/shaders/LuminosityHighPassShader.js",
         "examples/jsm/shaders/OutputShader.js", "LICENSE"]
for f in FILES:
    dst = os.path.join("js/vendor/three", f)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy(os.path.join(SRC, f), dst)

total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print("cycle3d", round(total / 1e6, 2), "MB:", ", ".join(f"{f} {os.path.getsize(os.path.join(OUT, f)) // 1024}K" for f in sorted(os.listdir(OUT))))
print("three", round(sum(os.path.getsize(os.path.join('js/vendor/three', f)) for f in FILES) / 1e6, 2), "MB (uncompressed)")
