"""M1 test art from the approved reference (NOT production art).

Writes into scenes/shire-valley/assets/test/:
  terrain.webp       the reference on the 2816x1584 canvas, sky made transparent
  window_mask.webp   rough emissive mask for the cottage windows (white = glows at night)

The sky is cut by flood-filling from the top edge over pixels close in colour to the
painted sky. Good enough to test a procedural sky behind the mountains; the real
cut comes in M5.

Usage: python3 tools/make_m1_test_art.py <reference.png> <out_dir>
"""
import sys
from pathlib import Path

import cv2
import numpy as np

REF_W, REF_H, VIS_W, VIS_H = 2816, 1584, 2560, 1440
src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

ref = cv2.imread(str(src), cv2.IMREAD_COLOR)
h, w = ref.shape[:2]

# --- sky mask at reference resolution (cheaper and cleaner), then scaled up ---
lab = cv2.cvtColor(cv2.GaussianBlur(ref, (5, 5), 0), cv2.COLOR_BGR2LAB).astype(np.int16)
mask = np.zeros((h + 2, w + 2), np.uint8)
flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)
seeds = [(x, 2) for x in range(0, w, 15)]
for x, y in seeds:
    L, A, B = lab[y, x]
    # sky: bright, slightly blue (B channel below neutral); skip seeds on trees
    if L > 170 and B < 128 and mask[y + 1, x + 1] == 0:
        cv2.floodFill(lab.astype(np.uint8), mask, (x, y), 0, (9, 4, 5), (9, 4, 5), flags)
sky = mask[1:-1, 1:-1]
# the sky darkens toward the horizon, so a fixed colour range stops short.
# Continue each column downward while the colour stays close to the running sky
# colour of that column (adaptive), and stop at the first clear edge (a ridge).
labf = lab.astype(np.float32)
for x in range(w):
    col = np.nonzero(sky[:, x])[0]
    if col.size == 0:
        continue
    y = col.max()
    c = labf[max(0, y - 3):y + 1, x].mean(axis=0)
    while y + 1 < h:
        px = labf[y + 1, x]
        if np.abs(px - c).max() > 7:
            break
        y += 1
        sky[y, x] = 255
        c = 0.85 * c + 0.15 * px
sky = cv2.morphologyEx(sky, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))   # drop single-pixel spikes
sky = cv2.morphologyEx(sky, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
# the terrain is one connected piece: any other non-sky island is leftover painted sky
n, lbl, st, _ = cv2.connectedComponentsWithStats(255 - sky, connectivity=8)
if n > 2:
    keep = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    sky[(lbl != keep) & (lbl != 0)] = 255
alpha = 255 - sky
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)          # soft 1 px edge

# --- rough window mask: the cottage windows are small dark rectangles ---
win = np.zeros((h, w), np.uint8)
for (x0, y0, x1, y1) in [(193, 597, 206, 625), (255, 592, 270, 622), (402, 593, 417, 627), (460, 597, 473, 627)]:
    cv2.rectangle(win, (x0, y0), (x1, y1), 255, -1)
win = cv2.GaussianBlur(win, (5, 5), 0)


def to_canvas(img, interp):
    s = max(VIS_W / w, VIS_H / h)
    r = cv2.resize(img, (round(w * s), round(h * s)), interpolation=interp)
    y0, x0 = (r.shape[0] - VIS_H) // 2, (r.shape[1] - VIS_W) // 2
    r = r[y0:y0 + VIS_H, x0:x0 + VIS_W]
    px, py = (REF_W - VIS_W) // 2, (REF_H - VIS_H) // 2
    return cv2.copyMakeBorder(r, py, py, px, px, cv2.BORDER_REPLICATE)


rgb = to_canvas(ref, cv2.INTER_LANCZOS4)
a = to_canvas(alpha, cv2.INTER_LINEAR)
bgra = cv2.cvtColor(rgb, cv2.COLOR_BGR2BGRA)
bgra[:, :, 3] = a
cv2.imwrite(str(out / "terrain.webp"), bgra, [cv2.IMWRITE_WEBP_QUALITY, 85])
wm = to_canvas(win, cv2.INTER_LINEAR)
cv2.imwrite(str(out / "window_mask.webp"), cv2.cvtColor(wm, cv2.COLOR_GRAY2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 90])

# preview for checking the cut: sky shown magenta
prev = ref.copy()
prev[sky > 0] = (255, 0, 255)
cv2.imwrite(str(Path("/tmp/sky_cut_preview.jpg")), cv2.resize(prev, (835, 470)), [cv2.IMWRITE_JPEG_QUALITY, 85])
print("sky fraction %.1f%%" % (100 * (sky > 0).mean()))
for p in sorted(out.glob("*.webp")):
    print(p.name, p.stat().st_size // 1024, "KB")
