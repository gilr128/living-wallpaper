# Graphical asset specification

Applies from M5. Until then the engine runs on generated placeholders (`tools/make_placeholders.py`).

## Rules for every layer

- Shared canvas 2816×1584 px (2560×1440 visible, 10% overscan). Tools trim empty space and record offsets.
- Neutral, soft overcast daylight. No sunset colours, strong cast shadows or lit windows.
- One horizon line, one perspective, one style.
- Master files: PNG, RGBA, lossless. The build converts them to WebP with alpha.
- Masks: grayscale PNG on the same canvas; white = the effect applies.
- Paint each layer's hidden parts too (for example, the valley behind the village).
- Workflow: one master painting → cut into layers → inpaint hidden areas → paint masks.

## Approved cottage scene (2026-12-21)

The selected reference replaces the original village/mill composition with one riverside cottage, a footpath, a dominant nearby rocky mountain, sharp distant Alpine peaks, and a large central oak on the opposite bank. The oak must remain below the peaks. The meadow contains a cow, three sheep and a hen; no pig. The reference may show animals, but the production clean plate must contain no animals, smoke or other dynamic effects. Existing neutral-lighting rules still apply to production; correct any baked-in cast shadows or strong river highlights during the M5 layer/mask work.

## How the engine uses layers (scene.json)

- `image`: static painted layer (full canvas, or cropped with an `x`, `y` offset).
- `sway`: vegetation moved by the wind, pinned at its bottom edge. Deliver trees and the grass strip as separate sprites so only they move.
- `snow`: the build derives two overlay stages (light dusting, full cover) from each layer's grayscale snow mask. Paint the mask as "how readily snow settles here" (white = first to whiten: upward-facing grass, roofs, rock ledges; black = never: water, walls, undersides).
- `flow`: the stream surface on its own layer, plus its flow direction (`dir` in scene.json; a painted flow map can come later).
- `slot`: where code-driven layers (animals, smoke) sit in the depth order.
- `emissive`: window glow mask, added on top at dusk.
- Animal pose sprites (D16): per animal, `stand`, `graze` and `lie`, facing right, feet at the bottom centre, same lighting as the painting. The engine mirrors, scales and crossfades them.

## Layers

| # | Layer | Content | Size / alpha | Masks | Animation |
|---|---|---|---|---|---|
| 1 | Sky | none (procedural) | — | — | code |
| 2 | Moon | full-moon disc | 512×512, alpha | — | phase in code |
| 3 | Sun | none (procedural) | — | — | code |
| 4 | Clouds | 8–12 separate soft clouds | 512–1024 px wide, alpha | — | drift |
| 5 | Overcast deck | tileable cloud sheet | 1024×512, alpha, tileable | — | scroll |
| 6 | Far mountains | distant hazy peaks | shared canvas, alpha | snow | static |
| 7 | Near mountains | prominent steep rocky mountain behind cottage, slopes, forest edges | shared canvas, alpha | snow, foliage | static |
| 8 | Valley terrain | meadow, cottage footpath, banks; inpaint under animals and oak | shared canvas, alpha | snow, foliage, flowers | static |
| 9 | River | water surface only | shared canvas, alpha | water + flow map | flow shader |
| 10 | Cottage | single stone-and-timber cottage, roof, chimney; retain existing layer ID as needed | shared canvas, alpha | windows, roof snow | static |
| 11 | Mill building (optional, unused in this scene) | mill without wheel | shared canvas, alpha | windows, roof snow | static |
| 12 | Mill wheel (optional, unused in this scene) | wheel alone, centred, side view | 512×512, alpha | — | rotation |
| 13 | Trees | one sprite per tree, including central oak; trunk bottom-centre | per tree, alpha | foliage | sway |
| 14 | Tree variants | autumn + bare winter versions | per tree, alpha | — | seasonal crossfade |
| 15 | Foreground grass | bottom strip | full width × ~300, alpha | foliage, snow | sway |
| 16 | Spring flowers | meadow overlay | shared canvas, alpha | — | seasonal fade |
| 17 | Particles | rain streak, 4 snowflakes, smoke puff, mist puff | 16–128 px, alpha | — | code |
| 18 | Birds | 8-frame wing-flap sheet | 8 × 64×64, alpha | — | code |
| 19 | Fog band | tileable soft fog strip | 2048×512, alpha, tileable | — | drift |
| 20 | Farm animals | separate cow, sheep and hen sprites; no pig | sprite atlases with alpha, size/frames to be validated before M5 | — | walk, idle, graze/peck |
| 21 | Meadow navigation | allowed movement areas excluding stream, cottage, rocks and tree trunks; depth/scale and occlusion metadata | scene data/masks, exact format to be agreed with Claude | — | code |

## Runtime behavior additions

- Cottage smoke: no baked-in smoke. Emit from the chimney anchor only when outdoor temperature is below 15 °C. Fade emission smoothly at the transition; wind direction and speed control drift and dispersion.
- Farm animals move independently within permitted meadow areas, alternate resting, grazing/pecking and short walks, and face varied directions. Use perspective-aware scale, ground contact and occlusion. Avoid synchronized loops, overlap and walking into water. Night/heavy-weather shelter behavior is a proposed implementation detail to validate with Gil and Claude; do not invent shelter artwork without approval.
- Define anchor coordinates and animation atlas requirements in the M5 brief after the engine is validated. Preserve one consistent painterly style.
