# AI handoff

Read this first if you are an AI assistant (Claude, ChatGPT or another) joining the project.

## The project

Repository: https://github.com/gilr128/living-wallpaper (public).

A Windows 11 live wallpaper of a painterly pastoral valley (original pastoral countryside + Swiss Alps: one riverside cottage, path, dramatic mountains,
central oak, meadow and independently animated farm animals). It follows the real time, sun and moon (Jerusalem), live weather (Open-Meteo) and seasons.
It runs in Lively Wallpaper and is rendered with PixiJS v8 on WebGL2. It must stay light, because the owner runs SolidWorks.

## Roles

- Gil (owner): mechanical engineer with some programming. Wants clear explanations, tables and checklists, and no
  unnecessary complexity. Approves major decisions.
- Claude: architecture, code, integration.
- ChatGPT: art direction and asset generation, following docs/ASSET_SPEC.md and docs/MASTER_PAINTING_BRIEF.md.

## Current state

See docs/PROGRESS_LOG.md (newest entry first) and docs/DECISIONS.md. Don't reopen recorded decisions
without asking Gil.

## Rules that matter

- Art: neutral overcast daylight only; no sun, moon, clouds, shadows, lit windows, smoke or text in paintings.
  The engine adds them. The art reference may contain animals; the production clean plate may not.
  Chimney smoke is procedural only below 15 °C. See decisions D12–D14 and the updated art brief.
- Every art layer uses the shared 2816×1584 canvas (2560×1440 visible). Masks are grayscale, same canvas, white = effect.
- Keep code modular: sources → world state → renderer. The renderer reads state only.
- New user settings go in src/platform/properties.js only; LivelyProperties.json is generated from it.
- Run `npm test` before committing; update PROGRESS_LOG.md.
- Units: SI. Times: local (Asia/Jerusalem).
- Record every change in PROGRESS_LOG.md and every decision in DECISIONS.md.
