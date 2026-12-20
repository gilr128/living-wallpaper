"""Generate M0 placeholder layers: 10 RGBA images on the shared 2816x1584 canvas.

Flat silhouettes only; they exist to test loading, GPU memory and frame cost,
not to look good. Output: WebP with alpha (the format final assets will ship in),
plus a composited thumbnail for Lively's library.
"""
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 2816, 1584
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
OUT.mkdir(parents=True, exist_ok=True)
rng = random.Random(42)


def ridge(base_y, amp, step, jag, color, seed):
    r = random.Random(seed)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pts, x = [], 0
    while x <= W + step:
        y = base_y + amp * math.sin(x / 520 + seed) + r.uniform(-jag, jag)
        pts.append((x, y))
        x += step
    ImageDraw.Draw(img).polygon([(0, H)] + pts + [(W, H)], fill=color)
    return img


def sky():
    img = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(70 + 120 * t), int(130 + 90 * t), int(210 + 30 * t), 255))
    return img


def river():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    left, right = [], []
    for i in range(0, 41):
        t = i / 40
        y = 1180 + t * 404
        cx = 1500 + 260 * math.sin(t * 3.2) - 300 * t
        half = 30 + 150 * t
        left.append((cx - half, y))
        right.append((cx + half, y))
    ImageDraw.Draw(img).polygon(left + right[::-1], fill=(80, 140, 190, 255))
    return img


def village():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(7):
        x = 1750 + i * 120 + rng.randint(-20, 20)
        y = 1090 + rng.randint(-25, 25)
        w, h = rng.randint(70, 100), rng.randint(50, 70)
        d.rectangle([x, y, x + w, y + h], fill=(225, 210, 175, 255))
        d.polygon([(x - 10, y), (x + w / 2, y - 45), (x + w + 10, y)], fill=(150, 70, 50, 255))
        d.rectangle([x + 20, y + 18, x + 34, y + 32], fill=(60, 60, 70, 255))  # window
    return img


def mill():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x, y = 1180, 1150
    d.rectangle([x, y, x + 200, y + 150], fill=(200, 185, 150, 255))
    d.polygon([(x - 20, y), (x + 100, y - 90), (x + 220, y)], fill=(120, 60, 45, 255))
    d.rectangle([x + 80, y + 40, x + 110, y + 70], fill=(60, 60, 70, 255))
    return img


def trees():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for _ in range(26):
        x = rng.choice([rng.randint(60, 1000), rng.randint(2100, 2760)])
        y = rng.randint(1150, 1420)
        s = rng.randint(50, 110)
        d.rectangle([x - 8, y, x + 8, y + s], fill=(80, 55, 35, 255))
        d.ellipse([x - s * 0.6, y - s * 1.2, x + s * 0.6, y + s * 0.2], fill=(40, 100 + rng.randint(-20, 20), 45, 255))
    return img


layers = [
    ("L01_sky", sky()),
    ("L02_far_mountains", ridge(560, 120, 40, 70, (150, 165, 195, 255), 1)),
    ("L03_near_mountains", ridge(780, 110, 50, 45, (95, 115, 140, 255), 2)),
    ("L04_hills", ridge(1000, 45, 60, 10, (95, 145, 80, 255), 3)),
    ("L05_valley", ridge(1150, 20, 80, 6, (120, 170, 90, 255), 4)),
    ("L06_river", river()),
    ("L07_village", village()),
    ("L08_mill", mill()),
    ("L09_trees", trees()),
    ("L10_foreground", ridge(1440, 25, 24, 18, (45, 95, 45, 255), 5)),
]

thumb = Image.new("RGBA", (W, H))
for name, img in layers:
    img.save(OUT / f"{name}.webp", "WEBP", quality=85, method=4)
    thumb.alpha_composite(img)
    print(name, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")

thumb.convert("RGB").resize((640, 360), Image.LANCZOS).save(OUT.parent / "thumbnail.jpg", quality=85)
