"""Build M0 test layers from the approved reference painting.

Not production art. The reference (with animals, 1670x941) is scaled to the
2560x1440 visible area, centred on the shared 2816x1584 canvas, and edge-extended
into the overscan. It is then written as 10 full-canvas RGBA layers:

  L01  the whole picture, opaque
  L02-L10  horizontal bands of the same picture, transparent elsewhere

Stacked, the layers reproduce the picture exactly, while the GPU still pays for
10 full-canvas textures and 10 full-screen draws, like the real layered scene.

Usage: python3 tools/make_test_layers.py <reference.png> <out_dir>
"""
import sys
from pathlib import Path

import cv2
import numpy as np

REF_W, REF_H = 2816, 1584
VIS_W, VIS_H = 2560, 1440
NAMES = ["L01_base", "L02_band", "L03_band", "L04_band", "L05_band",
         "L06_band", "L07_band", "L08_band", "L09_band", "L10_band"]

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

img = cv2.imread(str(src), cv2.IMREAD_COLOR)
if img is None:
    sys.exit(f"cannot read {src}")
h, w = img.shape[:2]
# cover-fit the reference onto the visible area, then crop to exactly 2560x1440
s = max(VIS_W / w, VIS_H / h)
img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_LANCZOS4)
y0 = (img.shape[0] - VIS_H) // 2
x0 = (img.shape[1] - VIS_W) // 2
img = img[y0:y0 + VIS_H, x0:x0 + VIS_W]
# extend into the overscan by replicating the edges
px, py = (REF_W - VIS_W) // 2, (REF_H - VIS_H) // 2
img = cv2.copyMakeBorder(img, py, py, px, px, cv2.BORDER_REPLICATE)
assert img.shape[:2] == (REF_H, REF_W), img.shape

bgra = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
params = [cv2.IMWRITE_WEBP_QUALITY, 85]
cv2.imwrite(str(out / f"{NAMES[0]}.webp"), bgra, params)

bands = np.linspace(0, REF_H, len(NAMES))  # 9 bands for L02..L10
for i, name in enumerate(NAMES[1:]):
    layer = bgra.copy()
    a, b = int(bands[i]), int(bands[i + 1])
    layer[:a, :, 3] = 0
    layer[b:, :, 3] = 0
    cv2.imwrite(str(out / f"{name}.webp"), layer, params)

for p in sorted(out.glob("*.webp")):
    print(p.name, p.stat().st_size // 1024, "KB")

thumb = cv2.resize(img[py:py + VIS_H, px:px + VIS_W], (640, 360), interpolation=cv2.INTER_AREA)
cv2.imwrite(str(out.parent / "thumbnail.jpg"), thumb, [cv2.IMWRITE_JPEG_QUALITY, 85])
