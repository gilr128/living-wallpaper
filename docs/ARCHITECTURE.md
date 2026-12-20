# Architecture

Approved 2026-12-20. Full proposal with comparisons and sources: https://claude.ai/artifact/RgMQG3hKLmxodArMt7Fpuz

## Stack

| Part | Choice | Why |
|---|---|---|
| Host | Lively Wallpaper (WebView2) | Free; handles desktop attachment, multiple monitors and pause rules |
| Renderer | PixiJS v8, WebGL2 | GPU sprites + custom shaders; far cheaper than Canvas 2D for 10+ full-screen layers |
| Sun/moon | SunCalc | Positions and lunar phase from latitude/longitude |
| Weather | Open-Meteo | No API key; current + hourly forecast |
| Build (from M1) | Node.js + Vite | Bundles to one folder that Lively imports as a zip |

## Data flow

```
Clock ─┐
Open-Meteo ─┼─> World state ──> Renderer (Pixi) ──> screen
Lively settings ─┘     ^                ^
                 Frame scheduler    Lively pause events
```

- The renderer never fetches data or reads the clock itself; it only draws the world state.
- Weather values ease toward their targets (time constant ~10 min) and blend ahead of forecast changes.
- Snow cover is a stored 0–1 value: it builds while snow falls below ~+1 °C and melts above 0 °C.
- Weather is fetched every 15 min (96 calls/day per monitor; the free limit is 10,000/day), cached, and an offline
  fallback is used when there is no connection.
- Static layers are cached as one texture; only moving parts are redrawn. Default cap 30 fps, 60 optional.
- Settings live in LivelyProperties.json and are stored per monitor by Lively.

## Planned source layout (M1 onwards)

```
src/
  main.js        boot, render loop
  core/          clock, scheduler, config, world state
  sources/       weather, astro, season, snow model
  render/        Pixi setup, layer registry, lighting, shaders/
  layers/        sky, celestial, clouds, terrain, water, buildings, vegetation, weatherFx, life
  platform/      lively.js, browser.js
  debug/         overlay, time scrubber
scenes/shire-valley/
  scene.json     layer list, positions, masks, animation
  assets/        placeholder/, final/
lively/          LivelyInfo.json, LivelyProperties.json
tests/
```

## Performance targets (to be confirmed in M0)

At 30 fps on one 1080p/1440p monitor: CPU under 3%, GPU under 10% of an integrated GPU, RAM under 300 MB,
and about 0% while paused.
