# Living Wallpaper (Shire valley)

Repository: https://github.com/gilr128/living-wallpaper


A living desktop wallpaper for Windows 11: a painterly pastoral valley (Tolkien-style countryside meets the Alps)
that follows the real time of day, sun and moon, live weather and the seasons. It runs inside
[Lively Wallpaper](https://github.com/rocksdanister/lively) and is rendered with [PixiJS](https://pixijs.com) (WebGL2).

**Status:** M0, the feasibility spike, running on the approved cottage reference (`art/reference/`). Architecture approved 2026-12-20. Nothing user-facing yet.
See [docs/PROGRESS_LOG.md](docs/PROGRESS_LOG.md).

## How it works (one paragraph)

Data flows one way: **sources** (clock, Open-Meteo weather, Lively settings) → **world state** (sun/moon position,
lunar phase, smoothed weather, season, snow cover) → **renderer** (layered painted images, relit by shaders).
Each art layer is painted once in neutral daylight. Time, weather and season are applied in code through grayscale
masks, so art can be replaced without touching code. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Try the M0 spike

1. Install Lively Wallpaper 2.2 or newer (Microsoft Store or GitHub).
2. Build the zip: `python3 tools/build_m0_zip.py` → `dist/ShireWallpaper-M0-spike.zip`
   (or use the zip attached to the M0 release/chat).
3. Drag the zip onto the Lively window and apply it.
4. Follow `spikes/m0/lively/README-M0.txt` (tests T1–T6, checks C1–C5).

To open it in a desktop browser instead: serve the folder (`python3 -m http.server` in `spikes/m0/lively`) and open
`http://localhost:8000/?fps=30&layers=10`. Query options: `fps`, `renderer=webgl|webgpu`, `res`, `layers`, `cache=0|1`,
`grade=0|1`, `particles`, `smoke=auto|on|off`, `animals`.

## Repository layout

```
docs/            architecture, decisions, asset spec, art brief, progress log, AI handoff
spikes/m0/       throwaway feasibility test (Lively package, placeholder art)
art/reference/   approved master reference painting (style and placement only)
tools/           test-layer cutter, placeholder generator, layer embedder, zip builder
src/, scenes/    arrive in M1 (see docs/ARCHITECTURE.md for the planned structure)
```

## Working with AI assistants

This project is built with Claude (code) and ChatGPT (art). Start any new AI session by giving it
[docs/AI_HANDOFF.md](docs/AI_HANDOFF.md).

## Credits and licences

- PixiJS: MIT licence (`spikes/m0/lively/js/PIXI-LICENSE.txt`).
- Weather data by [Open-Meteo.com](https://open-meteo.com), CC BY 4.0. The free API is for non-commercial use only.
- This project's own licence is not chosen yet.
