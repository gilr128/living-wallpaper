# Progress log

Newest first.

## 2026-12-21 (M2: weather depth)

- CI: `.github/workflows/build.yml` installs, tests and packages on every push. The Lively zip is attached to each run (Actions tab), and `v*` tags publish a Release. Gil no longer needs Node.js to get a build.
- Ground model (src/sources/surface.js, tested): snow cover builds while snow falls at or below +1 °C (full after ~5 cm) and melts at 4% per degree-hour plus rain-on-snow. Wetness rises in rain within ~10 min and dries in ~2 h (faster when warm). Saved every minute; discarded if older than 3 days.
- Snow on the ground: two overlay stages (light dusting, full cover) faded by the cover value. Test masks come from vegetation, roof and rock detection on the reference; the oak is excluded until its winter variant (M4).
- Wind on vegetation: GLSL sway shader pinned at the bottom, with amplitude from wind + slow gusts (Open-Meteo `wind_gusts_10m`). Grass stiffens under snow. Test layers: the oak canopy and the foreground grass, cropped so the shader runs only where things move. Verified with frame differences: oak and grass move, mountains are pixel-identical.
- Fog: drifting, horizontally tileable fog banks that move with the wind, over the existing valley fog.
- Wet look: wet ground is slightly darker and more saturated.
- Settings: "Snow on the ground" override (from weather / none / light / full); URL `snowcover=0..1`.
- 25 unit tests pass. Screenshots checked: full snow, light dusting, fog, storm. Version 0.2.0.
- Still not verified: live Open-Meteo (sandbox), real hardware, Lively. Visual tuning (dusting pattern, sway strength, night brightness) needs Gil's eye on his screen.

## 2026-12-21 (M1 scaffold)

- Gil decided D15 (neutralise painted light in M5) and D16 (animal poses + procedural motion). Also recorded D17–D19.
- M1 scaffold built (src/, tests/, vite.config.js): real sun and moon (SunCalc), lunar phase drawn, procedural sky gradient and stars behind the painted mountains, colour grade for dawn, day, dusk, night and overcast, cottage windows glowing from dusk, Open-Meteo weather (current + hourly lean, 15-min refresh, cache, back-off, stale data relaxing to fair), placeholder clouds and overcast deck, rain, snow, fog, lightning with a brightness cap, Lively settings (location, weather source incl. Alpine twin, live-weather toggle, FPS, quality, animation intensity, time / weather / season overrides, overlay), debug overlay, browser test keys, zip packaging.
- Test art: the reference with the sky cut out plus a window mask (tools/make_m1_test_art.py).
- Verified: 20 unit tests pass (Jerusalem solstice sunrise 06:36 / sunset 16:41 within 6 min, full moon 13 Jan 2025, seasons, weather mapping/cache/back-off/stale, lighting, settings). The built page runs from file:// in headless Chrome for noon, dusk, night, rain, snow and fog (screenshots checked).
- **Not verified:** a live Open-Meteo call (the build sandbox blocks the API; mapping is tested with synthetic responses only), performance on real hardware, Lively itself, multiple monitors.
- Not yet in M1 by design: seasonal visuals (M4), snow cover model and wind on vegetation (M2), smoke and animals in the wallpaper (M3; prototyped in the M0 spike).

## 2026-12-21

- Claude reviewed the selected reference for layer separation (docs/REFERENCE_REVIEW.md). Verdict: usable as the M5 master. Proposed D15 (keep the painted light, grade only) and D16 (animal poses + procedural motion), both waiting for Gil's approval.
- M0 spike updated to the approved scene: 10 test layers cut from the reference (tools/make_test_layers.py), procedural chimney smoke below 15 °C with wind drift (D14), 5 or 12 placeholder animals wandering in a meadow polygon with depth scale and y-sorting (D13), and a weather refresh every 15 min. The mill wheel was removed. Tested in headless Chrome: works, and smoke fades in over about 20 s.
- Fixed markdown tables in DECISIONS.md and ASSET_SPEC.md (blank lines had split them).

- Gil selected the revised cottage/stream/oak composition with dramatic nearby and distant mountains, a path and farm animals (cow, sheep, hen; no pig). ChatGPT updated art brief, asset specification, handoff and decisions D12–D14.
- Smoke must be procedural below 15 °C; remove it from the reference. ChatGPT removed the smoke from the selected reference and saved it to `art/reference/alpine-cottage-master-reference.png` (1670×941 PNG). This is a reference with animals, not a clean plate; Claude's separation review remains pending. Production layer extraction and sprite work remain deferred until M5.
- M0 performance testing on Gil's laptop remains pending; existing spike and software architecture unchanged.

- Repository published to GitHub as `gilr128/living-wallpaper` (public) (D11).

## 2026-12-20

- Feasibility study, rendering comparison and architecture proposal written; architecture approved.
- Decisions D1–D11 recorded (docs/DECISIONS.md).
- M0 spike built (`spikes/m0/`): PixiJS 8.24.0, 10 placeholder layers on the 2816×1584 canvas, custom GLSL
  lighting shader, rain particles, mill-wheel rotation, test overlay, Lively properties and pause hook.
- Tested in headless Chrome (software GPU): rendering, shader, pause/resume and live setting changes work;
  the WebGPU request falls back to WebGL2. No performance numbers yet, because there's no real GPU.
- Found: on file:// pages, `<img>` textures are blocked from WebGL as cross-origin. Added the embedded data-URL
  route (D10).
- Master-painting brief for ChatGPT style tests written (docs/MASTER_PAINTING_BRIEF.md).
- **Waiting on:** M0 measurements on Gil's laptop (T1–T6, C1–C5) and ChatGPT style tests.
