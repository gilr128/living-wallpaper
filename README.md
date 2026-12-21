# Living Wallpaper (Shire valley)

Repository: https://github.com/gilr128/living-wallpaper


A living desktop wallpaper for Windows 11: a painterly pastoral valley (Tolkien-style countryside meets the Alps)
that follows the real time of day, sun and moon, live weather and the seasons. It runs inside
[Lively Wallpaper](https://github.com/rocksdanister/lively) and is rendered with [PixiJS](https://pixijs.com) (WebGL2).

**Status:** M3 (living details) on test art cut from the approved reference: real sun, moon, lunar phase, sky, lighting, window lights, live weather (rain, snow, fog, storms, clouds, gusts), snow cover that builds and melts, wet ground, wind-moved oak and grass, flowing stream, chimney smoke below 15 °C, farm animals (placeholder shapes) that graze, wander and lie down at night, occasional birds, Lively settings and a debug overlay. M0 laptop measurements are still pending. See [docs/PROGRESS_LOG.md](docs/PROGRESS_LOG.md).
See [docs/PROGRESS_LOG.md](docs/PROGRESS_LOG.md).

## How it works (one paragraph)

Data flows one way: **sources** (clock, Open-Meteo weather, Lively settings) → **world state** (sun/moon position,
lunar phase, smoothed weather, season, snow cover) → **renderer** (layered painted images, relit by shaders).
Each art layer is painted once in neutral daylight. Time, weather and season are applied in code through grayscale
masks, so art can be replaced without touching code. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Install the wallpaper

Get the zip from the latest run under the repo's **Actions** tab (artifact "LivingWallpaper-lively-zip"), from a Release, or from `npm run package`.


1. Install Lively Wallpaper 2.2 or newer (Microsoft Store or GitHub).
2. Drag `LivingWallpaper-<version>.zip` onto the Lively window.
3. Customise it in Lively: location, weather source (your location or the Alpine twin), FPS, quality, and the test
   overrides (time-lapse, weather, season, snow on the ground, debug overlay), farm animals and birds on/off, chimney smoke rule.

## Develop

Requires Node.js 20 or newer.

```
npm install
npm run dev        # http://localhost:5173/?overlay=1  (keys: L time-lapse, W weather, S season, O overlay)
npm test           # unit tests: astronomy, seasons, weather, lighting, settings
npm run package    # build + dist-zip/LivingWallpaper-<version>.zip for Lively
```

URL options in a browser: `hour=6.5`, `time=lapse&speed=600`, `weather=clear|partly|overcast|rain|heavyRain|snow|fog|storm`,
`season=spring|summer|autumn|winter`, `snowcover=0..1`, `smoke=auto|on|off`, `wildlife=0|1`, `source=alpine`, `lat=..&lon=..`, `fps`, `quality=high|medium|low`, `overlay=1`.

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
src/             the wallpaper (core, sources, render, layers, platform, debug)
scenes/          scene definition (scene.json) and its assets; assets/test/ is M1 test art
lively/          LivelyInfo.json and thumbnail (LivelyProperties.json is generated from src/platform/properties.js)
tests/           unit tests (Vitest)
docs/            architecture, decisions, asset spec, art brief, reference review, progress log, AI handoff
spikes/m0/       throwaway feasibility test (Lively package)
art/reference/   approved master reference painting (style and placement only)
tools/           test-layer cutter, placeholder generator, layer embedder, zip builder
```

## Working with AI assistants

This project is built with Claude (code) and ChatGPT (art). Start any new AI session by giving it
[docs/AI_HANDOFF.md](docs/AI_HANDOFF.md).

## Credits and licences

- PixiJS: MIT licence. SunCalc: BSD-2-Clause licence.
- Weather data by [Open-Meteo.com](https://open-meteo.com), CC BY 4.0. The free API is for non-commercial use only.
- This project's own licence is not chosen yet.
