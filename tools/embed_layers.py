"""Write js/layers-data.js: every layer as a base64 data URL (loading route C)."""
import base64, json, sys
from pathlib import Path
root = Path(sys.argv[1])
data = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode()
        for p in sorted((root / "layers").glob("*.webp"))}
(root / "js" / "layers-data.js").write_text("window.M0_LAYER_DATA = " + json.dumps(data) + ";\n")
print(len(data), "layers embedded,", (root / "js" / "layers-data.js").stat().st_size // 1024, "KB")
