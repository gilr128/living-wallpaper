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

# ---------------------------------------------------------------------------------------------
# M2 test art: snow stages, and the oak canopy + foreground grass as separate sway layers.
# Still test art: production masks and tree sprites are painted in M5.
# ---------------------------------------------------------------------------------------------
hsv = cv2.cvtColor(ref, cv2.COLOR_BGR2HSV).astype(np.float32)
H_, S_, V_ = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255          # hue in degrees
green = ((H_ > 40) & (H_ < 150) & (S_ > 0.22)).astype(np.float32)        # grass, trees, forest
roof = np.zeros((h, w), np.float32)
cv2.fillPoly(roof, [np.array([(40, 590), (115, 545), (205, 425), (370, 445), (530, 575), (530, 582), (40, 594)], np.int32)], 1.0)
roof *= (S_ < 0.25).astype(np.float32)                                      # slate is grey; walls are warm
rock = ((S_ < 0.18) & (V_ > 0.55)).astype(np.float32) * 0.6                  # pale rock tops take some snow
oak = np.zeros((h, w), np.float32)
cv2.ellipse(oak, (1010, 470), (350, 140), 0, 0, 360, 1.0, -1)
oak = cv2.GaussianBlur(oak, (0, 0), 12)

rng = np.random.default_rng(3)
noise = sum(cv2.resize(rng.random((h // k + 1, w // k + 1)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * a
            for k, a in ((64, 0.5), (16, 0.3), (4, 0.2)))
noise = (noise - noise.min()) / (noise.max() - noise.min())
ground = np.clip(np.maximum(np.maximum(green, roof), rock), 0, 1) * (1 - oak) * (alpha / 255.0)
ground = cv2.GaussianBlur(ground, (0, 0), 1.2)
value = ground * (0.55 + 0.45 * noise)
light_a = np.clip((value - 0.74) / 0.1, 0, 1) * 0.85   # dusting: only the most exposed patches, never opaque
full_a = np.clip((value - 0.2) / 0.15, 0, 1)          # full cover

lum = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY).astype(np.float32)
snow_rgb = np.dstack([0.78 * c + 0.22 * lum for c in (250, 246, 242)])  # BGR: white with a hint of painted shading
for name, a in (("snow_light", light_a), ("snow_full", full_a)):
    img = np.dstack([snow_rgb, a * 255]).clip(0, 255).astype(np.uint8)
    rgb_c = to_canvas(np.ascontiguousarray(img[..., :3]), cv2.INTER_LINEAR)
    a_c = to_canvas(np.ascontiguousarray(img[..., 3]), cv2.INTER_LINEAR)
    cv2.imwrite(str(out / f"{name}.webp"), np.dstack([rgb_c, a_c]), [cv2.IMWRITE_WEBP_QUALITY, 80])

# sway layers: same pixels as the terrain, so a few pixels of motion read as leaves and grass moving
oak_a = cv2.GaussianBlur(np.where(oak > 0.5, 1.0, 0.0).astype(np.float32), (0, 0), 8) * (alpha / 255.0)
grass_band = np.clip((np.arange(h)[:, None] - 760) / 40, 0, 1).astype(np.float32) * np.ones((1, w), np.float32)
grass_a = cv2.GaussianBlur(green * grass_band, (0, 0), 1.5) * (alpha / 255.0)
# cropped to their content, so the sway shader only runs over the pixels that move;
# the crop offset (canvas px) is written into scene.json as the layer's x, y
import json
scene_path = out.parent.parent / "scene.json"
scene = json.loads(scene_path.read_text()) if scene_path.exists() else None
for name, a in (("oak_sway", oak_a), ("grass_sway", grass_a)):
    a_c = to_canvas((a * 255).clip(0, 255).astype(np.uint8), cv2.INTER_LINEAR)
    ys, xs = np.nonzero(a_c > 2)
    pad = 12
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
    x1, y1 = min(REF_W, xs.max() + pad + 1), min(REF_H, ys.max() + pad + 1)
    img = cv2.cvtColor(rgb, cv2.COLOR_BGR2BGRA)
    img[:, :, 3] = a_c
    cv2.imwrite(str(out / f"{name}.webp"), img[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 85])
    print(f"{name}: offset ({x0}, {y0}) size {x1 - x0}x{y1 - y0}")
    if scene:
        for layer in scene["layers"]:
            if layer["file"].endswith(f"{name}.webp"):
                layer["x"], layer["y"] = int(x0), int(y0)
if scene:
    scene_path.write_text(json.dumps(scene, indent=2) + "\n")

prev = ref.copy().astype(np.float32)
prev = prev * (1 - full_a[..., None]) + np.array([255, 120, 0], np.float32) * full_a[..., None]
cv2.imwrite("/tmp/snow_preview.jpg", cv2.resize(prev.clip(0, 255).astype(np.uint8), (835, 470)))
for p in sorted(out.glob("*.webp")):
    print(p.name, p.stat().st_size // 1024, "KB")

# ---------------------------------------------------------------------------------------------
# M3 test art: the stream surface as its own layer (for the flow shader).
# Stream polygon (reference px) limits the area; colour separates water (cool, or bright foam)
# from the grey-brown rocks. Production water mask + flow map are painted in M5.
# ---------------------------------------------------------------------------------------------
stream = np.zeros((h, w), np.float32)
poly = [(600, 655), (700, 650), (780, 690), (800, 740), (900, 790), (1050, 840), (1300, 880), (1670, 905),
        (1670, 941), (300, 941), (250, 880), (225, 800), (300, 745), (450, 722), (540, 698)]
cv2.fillPoly(stream, [np.array(poly, np.int32)], 1.0)
b_, g_, r_ = [ref[..., i].astype(np.float32) for i in range(3)]
# inside the stream polygon everything is water except grass and the warm grey rocks
# (shaded water reflects the banks, so it is not reliably blue)
warm_rock = ((r_ - b_ > 3) & (S_ < 0.4) & (V_ > 0.3)).astype(np.float32)
water = stream * (1 - green) * (1 - warm_rock)
water = cv2.morphologyEx(water, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
water = cv2.morphologyEx(water, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
water = cv2.GaussianBlur(water, (0, 0), 1.5)
a_c = to_canvas((water * 255).clip(0, 255).astype(np.uint8), cv2.INTER_LINEAR)
ys, xs = np.nonzero(a_c > 2)
x0, y0 = max(0, xs.min() - 12), max(0, ys.min() - 12)
x1, y1 = min(REF_W, xs.max() + 13), min(REF_H, ys.max() + 13)
img = cv2.cvtColor(rgb, cv2.COLOR_BGR2BGRA)
img[:, :, 3] = a_c
cv2.imwrite(str(out / "water_flow.webp"), img[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 85])
print(f"water_flow: offset ({x0}, {y0}) size {x1 - x0}x{y1 - y0}")
if scene:
    for layer in scene["layers"]:
        if layer["file"].endswith("water_flow.webp"):
            layer["x"], layer["y"] = int(x0), int(y0)
    scene_path.write_text(json.dumps(scene, indent=2) + "\n")
prev = ref.copy().astype(np.float32)
prev = prev * (1 - water[..., None]) + np.array([255, 0, 255], np.float32) * water[..., None]
cv2.imwrite("/tmp/water_preview.jpg", cv2.resize(prev.clip(0, 255).astype(np.uint8)[560:941, 200:1670], (1100, 285)))
