# Decision log

| # | Date | Decision | Reason |
|---|---|---|---|
| D1 | 2026-12-20 | Build from scratch; living-wallpaper (adnaanaeem, MIT) is a reference only | It is monolithic Canvas 2D with no asset system or shaders |
| D2 | 2026-12-20 | Host in Lively Wallpaper (web wallpaper, WebView2) | No custom desktop-attachment code to break on Windows updates |
| D3 | 2026-12-20 | Render with PixiJS v8 on WebGL2 (WebGPU optional, untested) | GPU efficiency + shaders; WebGL2 assumed more predictable on integrated GPUs |
| D4 | 2026-12-20 | Relight with shaders: one neutral-daylight painting per layer + masks | Avoids ~80 painted variants per layer |
| D5 | 2026-12-20 | Scene defined in data (scene.json) | Art can be swapped without code changes |
| D6 | 2026-12-20 | Weather source switchable: real location or Alpine weather twin | Central Israel rarely shows snow or fog |
| D7 | 2026-12-20 | Location: Jerusalem (31.77 N, 35.21 E) | Gil's choice |
| D8 | 2026-12-20 | Per-monitor on/off and quality settings | Monitor setup not fixed (laptop + up to 2 external) |
| D9 | 2026-12-20 | Art comes from one master painting, later cut into layers | Independently generated layers won't line up |
| D10 | 2026-12-20 | Texture loading has three routes: fetch, `<img>`, embedded data URLs | On file:// pages Chromium blocks images from WebGL as cross-origin; M0 shows which route Lively needs |
| D11 | 2026-12-21 | Repo: `gilr128/living-wallpaper`, public | Gil's choice. With no licence file it stays all rights reserved; Jerusalem is only a default setting |
| D12 | 2026-12-21 | Selected scene: single left-bank cottage with footpath, nearby dramatic mountain, sharp distant peaks and large oak in opposite meadow; no village or mill in this scene | Gil's approved art direction; retain optional mill support for other scenes |
| D13 | 2026-12-21 | Independent farm animals (cow, sheep, hen; no pig), variable orientation and autonomous movement constrained to meadow; animals only in reference, not clean plate | Natural living scene; avoids baking animation into artwork |
| D14 | 2026-12-21 | Chimney smoke is procedural, only below 15 °C outside, wind-driven | Gil's requested weather-dependent effect; never bake into artwork |
| D15 | 2026-12-21 | Production art is neutralised in M5: painted sunlight and cast shadows softened or removed so the engine's relighting stays consistent | Gil's choice over keeping the painted light. Risk: AI relighting can change details. Mitigation: compare each neutralised layer with the reference and reject results whose composition or brushwork drifts |
| D16 | 2026-12-21 | Animals: 2–3 static poses each (stand, graze, lie) + procedural motion (slow glides, head-dip, pose crossfades, short walks); lie down at night and in heavy weather | AI art can't keep multi-frame walk cycles consistent; no shelter artwork needed |
| D17 | 2026-12-21 | The scene view faces south (`viewAzimuth` 180 in scene.json); wind and sun/moon positions are mapped from it | In the northern hemisphere the sun and moon cross a south-facing sky. This replaces M0's north-facing assumption for smoke drift |
| D18 | 2026-12-21 | Alpine weather twin = Grindelwald (46.62 N, 8.04 E); sun and moon always use the real location | Alpine weather with local daylight |
| D19 | 2026-12-21 | Build = one classic (non-module) script, assets copied and also embedded as data URLs; LivelyProperties.json generated from src/platform/properties.js | Works whether Lively serves the page over http or as file://; one source of truth for settings |
