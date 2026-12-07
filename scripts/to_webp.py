"""Convert the referenced portrait PNGs to WebP (run with ComfyUI's python, which has PIL).

Usage:
  <comfy_python> -I scripts/to_webp.py

Only converts the 18 variants actually referenced by the built-in personas
(deepseek / grok / gpt x {base, _happy, _serious, _talk, _talk_happy, _talk_serious}).
Writes public/portraits/<name>.webp next to the .png files.
"""
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PORTRAITS = os.path.join(HERE, "..", "public", "portraits")

IDS = ["deepseek", "grok", "gpt"]
VARIANTS = ["", "_happy", "_serious", "_talk", "_talk_happy", "_talk_serious"]

def main():
    total_png = 0
    total_webp = 0
    n = 0
    for pid in IDS:
        for v in VARIANTS:
            name = f"{pid}{v}"
            src = os.path.join(PORTRAITS, name + ".png")
            dst = os.path.join(PORTRAITS, name + ".webp")
            if not os.path.exists(src):
                print(f"MISSING: {src}", file=sys.stderr)
                continue
            im = Image.open(src).convert("RGB")
            im.save(dst, "WEBP", quality=82, method=6)
            sp = os.path.getsize(src)
            sw = os.path.getsize(dst)
            total_png += sp
            total_webp += sw
            n += 1
            print(f"{name}.png {sp//1024}KB -> {name}.webp {sw//1024}KB")
    print(f"\n{n} files: {total_png//1024}KB PNG -> {total_webp//1024}KB WebP")

if __name__ == "__main__":
    main()
