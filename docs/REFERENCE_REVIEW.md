# Reference review: alpine cottage master (layer separation)

Reviewer: Claude, 2026-12-21. Image reviewed: `art/reference/alpine-cottage-master-reference.png` (1670×941).

**Verdict:** a strong choice that can serve as the M5 master. Five points need a decision or a plan before
layers are cut. Gil decided the two proposals on 2026-12-21: **D15 neutralise the painted light in M5** (my recommendation to keep it was not taken), and **D16 poses + procedural motion** (accepted).

## What already works for the engine

- **Sky:** a plain gradient with no clouds, sun or moon. It cuts cleanly against the peaks, and the procedural sky replaces it.
- **Clear depth planes:** distant snowy range → rocky near massif → forested slopes → meadow and stream → cottage, oak, left trees → foreground grass.
- **No baked smoke, people, birds or lit windows.**
- **Engine test:** the M0 spike now runs on this picture (10 layers cut from it), with procedural chimney smoke and placeholder animals.

## Issues and recommendations

| # | Issue | Impact | Recommendation |
|---|---|---|---|
| 1 | **Resolution.** 1670 px wide; the visible area needs 2560 (×1.53) and the full canvas 2816 (×1.69) | Fine on 1080p, soft on 1440p | Upscale the master once with an AI upscaler before cutting layers (M5) |
| 2 | **Directional sunlight is baked in.** Light comes from the left, with cast shadows under the oak and animals and sunlit faces on the peaks | The spec asks for neutral light, so relighting would disagree with the painting | **Decided D15: neutralise it in M5.** Remove or soften painted sunlight and cast shadows so engine relighting is consistent. Compare every neutralised layer with the reference and reject any where composition or brushwork drifts. (I had recommended keeping the painted light as a fixed noon key light, because AI relighting often changes details.) |
| 3 | **The left 35% is the busiest part** (cottage, trees, path) | Desktop icons sit on the left | Accept it, or hide desktop icons (right-click the desktop → View). Mirroring the art would change the approved composition; not recommended |
| 4 | **The oak is the hardest cut.** It has a complex leaf outline against the mountains and covers about 25% of the width | Biggest masking and inpainting job; visible sway on a tree this size looks wrong | Cut the oak with a careful alpha. Inpaint the slopes and meadow behind it. Sway the canopy only, at very low amplitude |
| 5 | **Animated animals.** Image generators don't reliably produce consistent multi-frame walk cycles | High art cost and a risk to style consistency | **Decided D16:** 2–3 static poses per animal (standing, grazing, lying) plus procedural motion: slow glides, head-dip, pose crossfades, short walks. At night and in heavy weather, animals lie down instead of needing shelter artwork. The M0 test shows the runtime cost is negligible |

## Other notes

- **Stream:** these are rapids with painted foam, not a mirror surface. A flow-map distortion along the stream works; skip the reflection shader for this scene.
- **Chimney anchor:** reference (350, 392) → canvas (665, 672). Below 15 °C, smoke will run on most December–March evenings in Jerusalem.
- **Wind direction:** the scene is fictional, so which way the view faces is a choice. It is now `viewAzimuth` in scene.json, set to south (D17), so a west wind blows smoke to the left.
- **Seasons:** summer is baked in. Needed: autumn and bare-winter variants of the oak and the large left tree; a foliage mask for hue shifts on the forested slopes; snow masks for the peaks, roofs and meadow.
- **Scale:** the stream doesn't reach into the distant valley as the brief describes, but this doesn't affect the engine.

## Proposed cut list (M5, maps to ASSET_SPEC.md)

| Layer | Contents in this picture |
|---|---|
| 6 Far mountains | Snowy range on the right and distant peaks behind the near massif |
| 7 Near mountains | Rocky massif behind the cottage and the forested slopes on both sides |
| 8 Valley terrain | Both meadows, path, stone wall, rocks; inpaint under the animals and the oak |
| 9 River | Stream surface, plus a flow map along its course |
| 10 Cottage | House, lean-to, woodpile, fence; masks for windows and roof snow |
| 13 Trees | Oak and the large left tree as separate sprites; background trees stay in layers 7 and 8 |
| 15 Foreground grass | Bottom-left grass and the right bank's foreground edge |
| 20 Animals | Removed from the clean plate; new pose sprites matched to the reference |

Layers 11 and 12 (mill) are unused in this scene.
