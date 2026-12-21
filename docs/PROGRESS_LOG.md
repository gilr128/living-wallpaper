# Progress log

Newest first.

## 2026-12-21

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
