"""Package spikes/m0/lively into dist/ShireWallpaper-M0-spike.zip (LivelyInfo.json at the zip root)."""
import subprocess, sys, zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
src = root / "spikes" / "m0" / "lively"
# refresh the embedded data-URL copy of the layers (loading route C)
subprocess.run([sys.executable, str(root / "tools" / "embed_layers.py"), str(src)], check=True)
out = root / "dist" / "ShireWallpaper-M0-spike.zip"
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(src.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(src).as_posix())
print("wrote", out, out.stat().st_size // 1024, "KB")
