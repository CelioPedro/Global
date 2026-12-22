# Encode the rendered cycle frames (render/cycle*, not committed) into the videos the page plays.
#   python tools/encode_cycle.py
# For each set (desktop 16:9, phone 4:5) it writes a forward and a reversed H.264 file, with a keyframe on
# every stop (overview and each station), so the page can jump to a stop or switch direction instantly.
import glob
import json
import os
import shutil
import subprocess

FF = os.path.expanduser("~/.claude/skills/reanimate/scripts/node_modules/ffmpeg-static/ffmpeg.exe")
OUT = "assets/gr/cycle"
SETS = [("render/cycle2", "d", 27), ("render/cycle2-m", "m", 27)]

T = json.load(open("render/cycle2/timeline.json"))
stops = [0] + T["stations"] + [T["total"] - 1]


def encode(files, frames_keys, dst, crf):
    lst = dst + ".txt"
    with open(lst, "w", encoding="utf-8") as f:
        for p in files:
            f.write(f"file '{os.path.abspath(p).replace(os.sep, '/')}'\nduration {1 / 30:.6f}\n")  # backslash escapes in concat lists
    expr = "+".join(f"eq(n,{k})" for k in sorted(set(frames_keys)))
    subprocess.run([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-r", "30",
                    "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-pix_fmt", "yuv420p",
                    "-profile:v", "high", "-tune", "animation", "-g", "30", "-bf", "2",
                    "-force_key_frames", f"expr:{expr}", "-movflags", "+faststart", "-an", dst], check=True)
    os.remove(lst)
    return os.path.getsize(dst)


os.makedirs(OUT, exist_ok=True)
for src, name, crf in SETS:
    files = sorted(glob.glob(src + "/frames/*.png"))
    if len(files) != T["total"]:
        print("skip", src, len(files), "frames")
        continue
    a = encode(files, stops, f"{OUT}/{name}.mp4", crf)
    b = encode(files[::-1], [T["total"] - 1 - k for k in stops], f"{OUT}/{name}-rev.mp4", crf)
    subprocess.run([FF, "-v", "error", "-y", "-i", files[0], "-q:v", "3", f"{OUT}/{name}-poster.jpg"], check=True)
    print(name, round(a / 1e6, 2), "MB forward,", round(b / 1e6, 2), "MB reverse")
json.dump(dict(T, stops=stops, fps=30), open(f"{OUT}/timeline.json", "w"))
# the old frame-by-frame WebP sequences are replaced by the videos
for d in ("d", "m"):
    shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
