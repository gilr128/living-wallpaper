SHIRE WALLPAPER - M0 FEASIBILITY SPIKE
======================================

This is a measurement tool, not the wallpaper. The art is deliberately crude
placeholder shapes. The overlay in the top-right corner reports what works.

INSTALL
1. Install Lively Wallpaper (Microsoft Store or GitHub), version 2.2 or newer.
2. In Lively: Settings > Wallpaper > Web browser: keep WebView2 (the default).
3. Drag ShireWallpaper-M0-spike.zip onto the Lively window, then apply it.

CHANGE TEST SETTINGS
Right-click the wallpaper in Lively's library > Customise. The settings are
stored per monitor. "Renderer" reloads the page; everything else is live.

MEASURE (laptop plugged in, nothing heavy running)
Open Task Manager > Processes, and expand "Lively Wallpaper". Wait 30 s,
then note CPU %, GPU % and Memory for each test:

  T1  baseline: 30 fps, WebGL2, 100%, 10 layers, cache ON, shader ON, 500 particles
  T2  T1 at 60 fps
  T3  T1 with cache OFF
  T4  T1 at 50% resolution
  T5  T1 on WebGPU (reloads)
  T6  paused: maximise File Explorer, then open Task Manager on top of it

CHECKS (read off the overlay)
  C1  "Origin" and "Load" lines: which loading route worked
  C2  "Weather": OK, or the error text
  C3  "Storage": exit Lively from the tray and start it again; does it say PERSISTS?
  C4  "Lively": the pause events count goes up when a window is maximised
  C5  Multiple monitors (if connected): set "Render on this monitor" off on one
      screen; does the other keep its own settings?

Send back: one screenshot of the overlay (T1) plus the numbers.

Third-party: PixiJS 8.24.0, MIT licence (js/PIXI-LICENSE.txt).
