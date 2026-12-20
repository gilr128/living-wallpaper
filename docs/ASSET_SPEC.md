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

## Layers

| # | Layer | Content | Size / alpha | Masks | Animation |
|---|---|---|---|---|---|
| 1 | Sky | none (procedural) | — | — | code |
| 2 | Moon | full-moon disc | 512×512, alpha | — | phase in code |
| 3 | Sun | none (procedural) | — | — | code |
| 4 | Clouds | 8–12 separate soft clouds | 512–1024 px wide, alpha | — | drift |
| 5 | Overcast deck | tileable cloud sheet | 1024×512, alpha, tileable | — | scroll |
| 6 | Far mountains | distant hazy peaks | shared canvas, alpha | snow | static |
| 7 | Near mountains | slopes, forest edges | shared canvas, alpha | snow, foliage | static |
| 8 | Valley terrain | meadows, fields, paths, banks | shared canvas, alpha | snow, foliage, flowers | static |
| 9 | River | water surface only | shared canvas, alpha | water + flow map | flow shader |
| 10 | Village | buildings, roofs, chimneys | shared canvas, alpha | windows, roof snow | static |
| 11 | Mill building | mill without wheel | shared canvas, alpha | windows, roof snow | static |
| 12 | Mill wheel | wheel alone, centred, side view | 512×512, alpha | — | rotation |
| 13 | Trees | one sprite per tree, trunk bottom-centre | per tree, alpha | foliage | sway |
| 14 | Tree variants | autumn + bare winter versions | per tree, alpha | — | seasonal crossfade |
| 15 | Foreground grass | bottom strip | full width × ~300, alpha | foliage, snow | sway |
| 16 | Spring flowers | meadow overlay | shared canvas, alpha | — | seasonal fade |
| 17 | Particles | rain streak, 4 snowflakes, smoke puff, mist puff | 16–128 px, alpha | — | code |
| 18 | Birds | 8-frame wing-flap sheet | 8 × 64×64, alpha | — | code |
| 19 | Fog band | tileable soft fog strip | 2048×512, alpha, tileable | — | drift |
