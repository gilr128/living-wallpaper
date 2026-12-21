# Architecture

Approved 2026-12-20. Full proposal with comparisons and sources: https://claude.ai/artifact/RgMQG3hKLmxodArMt7Fpuz

## Stack

| Part | Choice | Why |
|---|---|---|
| Host | Lively Wallpaper (WebView2) | Free; handles desktop attachment, multiple monitors and pause rules |
| Renderer | PixiJS v8, WebGL2 | GPU sprites + custom shaders; far cheaper than Canvas 2D for 10+ full-screen layers |
| Sun/moon | SunCalc | Positions and lunar phase from latitude/longitude |
| Weather | Open-Meteo | No API key; current + hourly forecast |
| Build | Node.js + Vite | One classic script + assets (also embedded) → zip for Lively (D19) |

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

## Source layout (M1)

```
src/
  main.js              boot, layer order, frame loop, browser test keys
  core/config.js       defaults, URL parameters, Alpine twin
  core/clock.js        live / fixed hour / time-lapse scene time
  core/worldState.js   astro + season + eased weather: the only thing layers read
  sources/astro.js     SunCalc: sun/moon position, phase, daylight, twilight
  sources/season.js    season weights from the date (gradual blends)
  sources/weather.js   Open-Meteo fetch, cache, back-off, stale relax, forecast lean, presets, gusts
  sources/surface.js   snow cover and wetness: build-up and decay model, persistence
  render/lighting.js   state -> sky colours, grade (tint/exposure/saturation), window glow (pure, tested)
  render/gradeFilter.js  GLSL colour grade (ColorMatrix fallback on WebGPU)
  render/loader.js     texture loading: fetch, <img>, embedded data URL
  render/swayFilter.js GLSL wind sway (pinned at the bottom for trees, even for grass)
  render/flowFilter.js GLSL flowing water: scrolling noise distortion + glints
  layers/sky.js        gradient, stars, sun, moon with real phase
  layers/clouds.js     placeholder clouds + overcast deck, wind drift
  layers/scene.js      scene.json layers: image, sway, flow (water), snow (light/full), slot, emissive
  layers/life.js       farm animals (pose sprites) and chimney smoke, in the scene's life slot
  layers/birds.js      occasional flocks in fair daytime weather
  sim/animals.js       animal behaviour: poses, walks, meadow bounds, resting at night and in bad weather
  sim/smoke.js         smoke rule: below 15 C, more when colder
  sim/geometry.js      point-in-polygon, bounds, seeded random
  layers/weatherFx.js  rain, snow, valley fog + drifting fog banks, lightning
  platform/properties.js  every Lively setting (generates LivelyProperties.json)
  platform/lively.js   Lively hooks: settings, pause
  debug/overlay.js     debug overlay
scenes/shire-valley/
  scene.json           canvas, horizon, view direction, layers, anchors (chimney), meadow polygon, animal scale
  assets/test/         M1 test art (tools/make_m1_test_art.py); final/ arrives in M5
lively/                LivelyInfo.json, thumbnail
tests/                 Vitest unit tests
```

## Performance targets (to be confirmed in M0)

At 30 fps on one 1080p/1440p monitor: CPU under 3%, GPU under 10% of an integrated GPU, RAM under 300 MB,
and about 0% while paused.
