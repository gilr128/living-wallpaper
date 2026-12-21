/* Shire wallpaper - M0 feasibility spike.
 *
 * Purpose: measure, on the real machine inside Lively, whether the planned
 * architecture works and what it costs. Not production code.
 *
 * Checks: image loading from the wallpaper folder, renderer + GPU, frame cost,
 * pause events, settings persistence, network access to Open-Meteo.
 */
(() => {
  'use strict';

  // ---------- configuration (Lively properties, or URL query in a browser) ----------
  const FPS_ITEMS = [15, 30, 60, 0];          // 0 = uncapped
  const RES_ITEMS = [1, 0.75, 0.5];
  const PART_ITEMS = [0, 500, 2000];
  const REF_W = 2816, REF_H = 1584;           // shared asset canvas
  const VIS_W = 2560, VIS_H = 1440;           // visible area (cover-fit target)
  // test layers cut from the approved reference painting (tools/make_test_layers.py)
  const LAYERS = ['L01_base', 'L02_band', 'L03_band', 'L04_band', 'L05_band',
    'L06_band', 'L07_band', 'L08_band', 'L09_band', 'L10_band'];
  // reference painting (1670x941) -> shared canvas coordinates
  const RS = 2560 / 1670, R = (x, y) => [128 + RS * x, 71 + RS * y];
  const CHIMNEY = R(350, 392);                       // top of the cottage chimney
  const MEADOW = [[720, 645], [1180, 615], [1640, 600], [1655, 790], [1250, 805], [1000, 770], [760, 700]]
    .map(([x, y]) => R(x, y));                       // right-bank meadow, clear of the stream
  const SMOKE_MAX_C = 15;                            // D14: chimney smoke only below 15 C
  const SMOKE_ITEMS = ['auto', 'on', 'off'];
  const ANIMAL_ITEMS = [0, 5, 12];

  const cfg = {
    enabled: true, fps: 30, renderer: 'webgl', resolution: 1, layers: 10,
    cacheStatic: true, grade: true, particles: 500, overlay: true,
    smoke: 'auto', animals: 5,
  };
  const q = new URLSearchParams(location.search);
  try {
    const saved = sessionStorage.getItem('m0.renderer') || localStorage.getItem('m0.renderer');
    if (saved) cfg.renderer = saved;
  } catch (e) { /* storage blocked: default renderer */ }
  if (q.has('fps')) cfg.fps = Number(q.get('fps'));
  if (q.has('renderer')) cfg.renderer = q.get('renderer');
  if (q.has('res')) cfg.resolution = Number(q.get('res'));
  if (q.has('layers')) cfg.layers = Number(q.get('layers'));
  if (q.has('cache')) cfg.cacheStatic = q.get('cache') !== '0';
  if (q.has('grade')) cfg.grade = q.get('grade') !== '0';
  if (q.has('particles')) cfg.particles = Number(q.get('particles'));
  if (q.has('smoke')) cfg.smoke = q.get('smoke');
  if (q.has('animals')) cfg.animals = Number(q.get('animals'));

  // ---------- report shown in the overlay ----------
  const report = {
    propsReceived: 0, pauseEvents: 0, events: [], errors: [],
    load: 'pending', net: 'pending', storage: 'pending', gpu: '?', rendererName: '?',
    frameMs: 0, fps: 0, wx: null, smoke: 'off', smokeRate: 0,
  };
  const log = (kind, msg) => {
    report.events.push(`${new Date().toLocaleTimeString()}  ${kind}: ${msg}`);
    if (report.events.length > 6) report.events.shift();
  };
  window.addEventListener('error', (e) => report.errors.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => report.errors.push('promise: ' + e.reason));

  // ---------- state ----------
  let app = null;
  let world, staticGroup, dynamicGroup, clouds = [], rain = null, rainParts = [];
  let smokeLayer, smokeTex, smokePuffs = [], smokeAcc = 0;
  let herd, animals = [], animalTex = {};
  let gradeFilter = null, gradeKind = 'none';
  const pausedBy = { lively: false, visibility: false, disabled: false };
  const layerSprites = [];

  // ---------- Lively hooks (must be global) ----------
  window.livelyPropertyListener = (name, val) => {
    report.propsReceived++;
    switch (name) {
      case 'enabled': cfg.enabled = !!val; pausedBy.disabled = !cfg.enabled; applyPause(); break;
      case 'fps': cfg.fps = FPS_ITEMS[val] ?? 30; if (app) app.ticker.maxFPS = cfg.fps; break;
      case 'renderer': {
        // renderer can only be chosen at start-up: remember it, reload if it changed
        const next = val === 1 ? 'webgpu' : 'webgl';
        try { sessionStorage.setItem('m0.renderer', next); localStorage.setItem('m0.renderer', next); } catch (e) { /* ignore */ }
        if (app && next !== cfg.renderer) { cfg.renderer = next; location.reload(); }
        cfg.renderer = next; break;
      }
      case 'resolution': cfg.resolution = RES_ITEMS[val] ?? 1; if (app) applyResolution(); break;
      case 'layers': cfg.layers = Number(val); if (app) applyLayerCount(); break;
      case 'cacheStatic': cfg.cacheStatic = !!val; if (app) applyCache(); break;
      case 'grade': cfg.grade = !!val; if (app) applyGrade(); break;
      case 'particles': cfg.particles = PART_ITEMS[val] ?? 500; if (app) buildRain(); break;
      case 'smoke': cfg.smoke = SMOKE_ITEMS[val] ?? 'auto'; break;
      case 'animals': cfg.animals = ANIMAL_ITEMS[val] ?? 5; if (app) buildHerd(); break;
      case 'overlay': cfg.overlay = !!val; overlayEl.style.display = cfg.overlay ? 'block' : 'none'; break;
      default: break;
    }
  };

  window.livelyWallpaperPlaybackChanged = (data) => {
    report.pauseEvents++;
    try {
      const o = JSON.parse(data);
      pausedBy.lively = !!o.IsPaused;
      log('lively', o.IsPaused ? 'PAUSE' : 'resume');
    } catch (e) { log('lively', 'unreadable pause payload'); }
    applyPause();
  };

  document.addEventListener('visibilitychange', () => {
    pausedBy.visibility = document.hidden;
    log('visibility', document.visibilityState);
    applyPause();
  });

  function applyPause() {
    if (!app) return;
    const paused = pausedBy.lively || pausedBy.visibility || pausedBy.disabled;
    if (paused && app.ticker.started) app.ticker.stop();
    if (!paused && !app.ticker.started) app.ticker.start();
    app.canvas.style.visibility = pausedBy.disabled ? 'hidden' : 'visible';
  }

  // ---------- storage persistence test ----------
  function testStorage() {
    try {
      const prev = JSON.parse(localStorage.getItem('m0.boot') || 'null');
      const now = { n: (prev ? prev.n : 0) + 1, t: new Date().toLocaleString() };
      localStorage.setItem('m0.boot', JSON.stringify(now));
      report.storage = prev
        ? `boot #${now.n}; previous boot ${prev.t} -> localStorage PERSISTS`
        : 'first boot recorded; restart the wallpaper to see if it persists';
    } catch (e) {
      report.storage = 'localStorage unavailable: ' + e.message;
    }
  }

  // ---------- network test (Open-Meteo, Jerusalem) ----------
  async function testNetwork() {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=31.77&longitude=35.21'
      + '&current=temperature_2m,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m&timezone=auto';
    const t0 = performance.now();
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(url, { signal: ctl.signal });
      clearTimeout(timer);
      const j = await r.json();
      const c = j.current;
      report.wx = { t: c.temperature_2m, ws: c.wind_speed_10m, wd: c.wind_direction_10m, at: new Date() };
      report.net = `OK in ${Math.round(performance.now() - t0)} ms: Jerusalem ${c.temperature_2m} C, `
        + `cloud ${c.cloud_cover}%, wind ${c.wind_speed_10m} km/h, code ${c.weather_code}`;
    } catch (e) {
      report.net = 'FAILED: ' + (e.name === 'AbortError' ? 'timeout' : e.message);
    }
  }

  // ---------- texture loading ----------
  // Route A: Pixi Assets.load (uses fetch; fails on file:// pages).
  // Route B: <img> element, rejected if the browser marks it cross-origin (file:// taint).
  // Route C: images embedded as data URLs in js/layers-data.js (works however the page is hosted).
  function loadImg(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('img load failed'));
      img.src = src;
    });
  }
  function isTainted(img) {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 1;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1);
      return false;
    } catch (e) { return true; }
  }

  async function loadLayers() {
    const t0 = performance.now();
    const n = { A: 0, B: 0, C: 0, failed: 0 };
    let firstErr = '', tainted = 0;
    const textures = [];
    const embedded = window.M0_LAYER_DATA || {};
    for (const name of LAYERS) {
      const url = `layers/${name}.webp`;
      let tex = null;
      try { tex = await PIXI.Assets.load(url); n.A++; } catch (e) {
        if (!firstErr) firstErr = (e.message || String(e)).replace(/file:\/\/\S+/, 'file://...');
      }
      if (!tex) {
        try {
          const img = await loadImg(url);
          if (isTainted(img)) tainted++; else { tex = PIXI.Texture.from(img); n.B++; }
        } catch (e) { /* fall through */ }
      }
      if (!tex && embedded[name]) {
        try { tex = PIXI.Texture.from(await loadImg(embedded[name])); n.C++; } catch (e) { /* fall through */ }
      }
      if (!tex) n.failed++;
      textures.push(tex);
    }
    const ms = Math.round(performance.now() - t0);
    report.load = `A Assets.load ${n.A}/10, B <img> ${n.B}/10${tainted ? ` (${tainted} blocked as cross-origin)` : ''}, `
      + `C embedded ${n.C}/10, failed ${n.failed}, ${ms} ms`;
    if (firstErr && n.A < 10) report.loadErr = firstErr.replace(/\s+/g, ' ').slice(0, 90);
    return textures;
  }

  // ---------- scene ----------
  function buildScene(textures) {
    world = new PIXI.Container();
    staticGroup = new PIXI.Container();
    dynamicGroup = new PIXI.Container();
    world.addChild(staticGroup, dynamicGroup);
    app.stage.addChild(world);

    textures.forEach((tex) => {
      const s = new PIXI.Sprite(tex || PIXI.Texture.WHITE);
      if (!tex) { s.width = REF_W; s.height = REF_H; s.tint = 0x552222; }
      staticGroup.addChild(s);
      layerSprites.push(s);
    });

    // drifting clouds (cheap dynamic sprites)
    const cloudTex = makeCloudTexture();
    for (let i = 0; i < 4; i++) {
      const c = new PIXI.Sprite(cloudTex);
      c.anchor.set(0.5); c.alpha = 0.85;
      c.x = Math.random() * REF_W; c.y = 180 + i * 90; c.scale.set(0.8 + Math.random() * 0.6);
      c.speed = 6 + Math.random() * 10;
      dynamicGroup.addChild(c); clouds.push(c);
    }

    // chimney smoke (D14) and placeholder farm animals (D13)
    smokeTex = makeSoftTexture();
    smokeLayer = new PIXI.Container();
    herd = new PIXI.Container();
    herd.sortableChildren = true;                    // depth order by y
    dynamicGroup.addChild(herd, smokeLayer);
    buildHerd();

    buildRain();
    applyLayerCount();
    applyCache();
    applyGrade();
    layout();
  }

  function makeCloudTexture() {
    const g = new PIXI.Graphics();
    [[0, 0, 90], [80, 10, 70], [-80, 15, 65], [40, -40, 60], [-30, -35, 55]]
      .forEach(([x, y, r]) => g.circle(x, y, r).fill({ color: 0xffffff, alpha: 0.9 }));
    return app.renderer.generateTexture(g);
  }

  function makeSoftTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(235,235,235,1)'); g.addColorStop(0.5, 'rgba(225,225,225,0.45)'); g.addColorStop(1, 'rgba(220,220,220,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return PIXI.Texture.from(c);
  }

  // ---------- placeholder animals: wander inside the meadow polygon ----------
  function inMeadow(x, y) {
    let inside = false;
    for (let i = 0, j = MEADOW.length - 1; i < MEADOW.length; j = i++) {
      const [xi, yi] = MEADOW[i], [xj, yj] = MEADOW[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  const meadowY = [Math.min(...MEADOW.map((p) => p[1])), Math.max(...MEADOW.map((p) => p[1]))];
  const meadowX = [Math.min(...MEADOW.map((p) => p[0])), Math.max(...MEADOW.map((p) => p[0]))];
  function randomMeadowPoint() {
    for (let k = 0; k < 200; k++) {
      const x = meadowX[0] + Math.random() * (meadowX[1] - meadowX[0]);
      const y = meadowY[0] + Math.random() * (meadowY[1] - meadowY[0]);
      if (inMeadow(x, y)) return [x, y];
    }
    return MEADOW[0];
  }
  function animalTexture(kind) {
    if (animalTex[kind]) return animalTex[kind];
    const g = new PIXI.Graphics();
    if (kind === 'cow') {
      g.ellipse(0, 0, 60, 30).fill(0x8a4b2a).ellipse(-15, -5, 22, 14).fill(0xf2efe6)
        .rect(-45, 20, 10, 30).rect(30, 20, 10, 30).fill(0x6b3a20).ellipse(66, -14, 18, 13).fill(0x8a4b2a);
    } else if (kind === 'sheep') {
      g.ellipse(0, 0, 38, 24).fill(0xf0ede4).rect(-25, 15, 7, 20).rect(18, 15, 7, 20).fill(0x3a3532)
        .ellipse(40, -8, 11, 9).fill(0x3a3532);
    } else {
      g.ellipse(0, 0, 13, 10).fill(0x9a4a22).circle(12, -9, 6).fill(0x9a4a22).rect(-2, 8, 3, 8).fill(0xd9a33a);
    }
    animalTex[kind] = app.renderer.generateTexture(g);
    return animalTex[kind];
  }
  function buildHerd() {
    if (!herd) return;
    herd.removeChildren().forEach((c) => c.destroy());
    animals = [];
    const kinds = ['cow', 'sheep', 'sheep', 'sheep', 'hen'];
    for (let i = 0; i < cfg.animals; i++) {
      const kind = kinds[i % kinds.length];
      const sp = new PIXI.Sprite(animalTexture(kind));
      sp.anchor.set(0.5, 1);                         // feet on the ground
      const [x, y] = randomMeadowPoint();
      sp.x = x; sp.y = y;
      herd.addChild(sp);
      animals.push({ sp, kind, state: 'idle', timer: 2 + Math.random() * 10, tx: x, ty: y, face: Math.random() < 0.5 ? -1 : 1,
        speed: kind === 'hen' ? 40 : kind === 'sheep' ? 28 : 22, phase: Math.random() * 6 });
    }
  }
  function updateHerd(dt, t) {
    for (const a of animals) {
      a.timer -= dt;
      if (a.state === 'walk') {
        const dx = a.tx - a.sp.x, dy = a.ty - a.sp.y, d = Math.hypot(dx, dy);
        const depth = 0.55 + 0.6 * (a.sp.y - meadowY[0]) / (meadowY[1] - meadowY[0]);
        const step = a.speed * depth * dt;
        if (d <= step) { a.state = Math.random() < 0.6 ? 'graze' : 'idle'; a.timer = 6 + Math.random() * 20; }
        else { a.sp.x += (dx / d) * step; a.sp.y += (dy / d) * step; a.face = dx < 0 ? -1 : 1; }
      } else if (a.timer <= 0) {
        const [x, y] = randomMeadowPoint();
        // short walks only
        a.tx = a.sp.x + Math.max(-260, Math.min(260, x - a.sp.x));
        a.ty = a.sp.y + Math.max(-90, Math.min(90, y - a.sp.y));
        if (!inMeadow(a.tx, a.ty)) { a.tx = x; a.ty = y; }
        a.state = 'walk';
      }
      const depth = 0.55 + 0.6 * (a.sp.y - meadowY[0]) / (meadowY[1] - meadowY[0]);
      a.sp.scale.set(depth * a.face, depth);
      a.sp.rotation = a.state === 'graze' ? 0.05 * Math.sin(t * 2 + a.phase) : 0;
      a.sp.zIndex = a.sp.y;
    }
  }

  // ---------- chimney smoke: only below 15 C, drift with the wind ----------
  function smokeTarget() {
    if (cfg.smoke === 'off') { report.smoke = 'off (setting)'; return 0; }
    if (cfg.smoke === 'on') { report.smoke = 'on (setting)'; return 3; }
    if (!report.wx) { report.smoke = 'auto: no weather yet, off'; return 0; }
    const on = report.wx.t < SMOKE_MAX_C;
    report.smoke = `auto: ${report.wx.t} C ${on ? '<' : '>='} ${SMOKE_MAX_C} C, ${on ? 'on' : 'off'}`;
    return on ? 3 : 0;
  }
  function updateSmoke(dt) {
    // emission rate eases toward its target (time constant ~20 s) so smoke fades in and out
    report.smokeRate += (smokeTarget() - report.smokeRate) * Math.min(1, dt / 20);
    // wind: Open-Meteo gives the direction it blows FROM; assume the view faces north
    const ws = report.wx ? report.wx.ws : 5, wd = report.wx ? report.wx.wd : 270;
    const vx = Math.sin(((wd + 180) * Math.PI) / 180) * ws * 2.5;   // canvas px/s per km/h
    smokeAcc += report.smokeRate * dt;
    while (smokeAcc >= 1 && smokePuffs.length < 60) {
      smokeAcc -= 1;
      const p = new PIXI.Sprite(smokeTex);
      p.anchor.set(0.5); p.x = CHIMNEY[0] + (Math.random() - 0.5) * 8; p.y = CHIMNEY[1];
      p.age = 0; p.life = 6 + Math.random() * 3; p.alpha = 0;
      smokeLayer.addChild(p); smokePuffs.push(p);
    }
    if (smokeAcc > 1) smokeAcc = 1;
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const p = smokePuffs[i];
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { smokeLayer.removeChild(p); p.destroy(); smokePuffs.splice(i, 1); continue; }
      p.y -= (28 - 10 * k) * dt;
      p.x += vx * k * dt;
      p.scale.set(0.35 + 1.9 * k);
      p.alpha = 0.32 * Math.min(1, k * 5) * (1 - k);
    }
  }

  function buildRain() {
    if (rain) { dynamicGroup.removeChild(rain); rain.destroy(); rain = null; rainParts = []; }
    if (!cfg.particles) return;
    const g = new PIXI.Graphics().rect(0, 0, 3, 40).fill({ color: 0xcfe0ff, alpha: 0.6 });
    const tex = app.renderer.generateTexture(g);
    rain = new PIXI.ParticleContainer({ dynamicProperties: { position: true } });
    for (let i = 0; i < cfg.particles; i++) {
      const p = new PIXI.Particle({ texture: tex, x: Math.random() * REF_W, y: Math.random() * REF_H });
      p.vy = 900 + Math.random() * 500;
      rain.addParticle(p); rainParts.push(p);
    }
    dynamicGroup.addChild(rain);
  }

  function applyLayerCount() {
    layerSprites.forEach((s, i) => { s.visible = i < cfg.layers; });
    if (cfg.cacheStatic) { staticGroup.cacheAsTexture(false); staticGroup.cacheAsTexture(true); }
  }

  function applyCache() {
    staticGroup.cacheAsTexture(cfg.cacheStatic);
  }

  function applyGrade() {
    if (!cfg.grade) { world.filters = null; gradeKind = 'off'; return; }
    if (!gradeFilter) gradeFilter = makeGradeFilter();
    world.filters = [gradeFilter];
  }

  // Custom GLSL colour grade = the planned lighting approach. WebGPU needs WGSL,
  // so on WebGPU the spike uses Pixi's built-in ColorMatrixFilter instead.
  function makeGradeFilter() {
    if (app.renderer.name === 'webgl') {
      try {
        const vertex = `in vec2 aPosition; out vec2 vTextureCoord;
          uniform vec4 uInputSize; uniform vec4 uOutputFrame; uniform vec4 uOutputTexture;
          vec4 filterVertexPosition(void){ vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
            position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
            position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
            return vec4(position, 0.0, 1.0); }
          vec2 filterTextureCoord(void){ return aPosition * (uOutputFrame.zw * uInputSize.zw); }
          void main(void){ gl_Position = filterVertexPosition(); vTextureCoord = filterTextureCoord(); }`;
        const fragment = `in vec2 vTextureCoord; out vec4 finalColor;
          uniform sampler2D uTexture; uniform vec3 uTint; uniform float uExposure;
          void main(void){ vec4 c = texture(uTexture, vTextureCoord);
            finalColor = vec4(c.rgb * uTint * uExposure, c.a); }`;
        const f = PIXI.Filter.from({
          gl: { vertex, fragment, name: 'grade' },
          resources: {
            gradeUniforms: {
              uTint: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
              uExposure: { value: 1, type: 'f32' },
            },
          },
        });
        gradeKind = 'custom GLSL';
        f.setGrade = (r, g, b, e) => {
          const u = f.resources.gradeUniforms.uniforms;
          u.uTint[0] = r; u.uTint[1] = g; u.uTint[2] = b; u.uExposure = e;
        };
        return f;
      } catch (e) {
        report.errors.push('custom shader failed: ' + e.message);
      }
    }
    const cm = new PIXI.ColorMatrixFilter();
    gradeKind = 'built-in ColorMatrix';
    cm.setGrade = (r, g, b, e) => {
      cm.matrix = [r * e, 0, 0, 0, 0, 0, g * e, 0, 0, 0, 0, 0, b * e, 0, 0, 0, 0, 0, 1, 0];
    };
    return cm;
  }

  function applyResolution() {
    app.renderer.resolution = (window.devicePixelRatio || 1) * cfg.resolution;
    app.renderer.resize(window.innerWidth, window.innerHeight);
    layout();
  }

  // cover-fit the 2560x1440 visible area, centred
  function layout() {
    const sw = app.screen.width, sh = app.screen.height;
    const s = Math.max(sw / VIS_W, sh / VIS_H);
    world.scale.set(s);
    world.x = sw / 2 - (REF_W / 2) * s;
    world.y = sh / 2 - (REF_H / 2) * s;
  }

  // ---------- per-frame update ----------
  let frameStart = 0, fpsFrames = 0, fpsT0 = performance.now();
  const ema = (prev, v) => prev * 0.95 + v * 0.05;

  function update(ticker) {
    const dt = ticker.deltaMS / 1000;
    const t = performance.now() / 1000;
    updateHerd(dt, t);
    updateSmoke(dt);
    for (const c of clouds) { c.x += c.speed * dt; if (c.x > REF_W + 200) c.x = -200; }
    for (const p of rainParts) { p.y += p.vy * dt; p.x -= 120 * dt; if (p.y > REF_H) { p.y = -40; p.x = Math.random() * REF_W; } }
    if (gradeFilter && cfg.grade) {
      // fast fake day cycle (2 min period) just to exercise the shader
      const d = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 120);
      gradeFilter.setGrade(0.55 + 0.45 * d, 0.6 + 0.4 * d, 0.85 + 0.15 * d, 0.45 + 0.55 * d);
    }
  }

  // ---------- overlay ----------
  const overlayEl = document.getElementById('overlay');
  function drawOverlay() {
    if (!cfg.overlay) return;
    const r = app ? app.renderer : null;
    const visible = layerSprites.filter((s) => s.visible).length;
    const texMB = Math.round((visible * REF_W * REF_H * 4 + (cfg.cacheStatic ? REF_W * REF_H * 4 : 0)) / 1048576);
    const paused = pausedBy.lively || pausedBy.visibility || pausedBy.disabled;
    overlayEl.textContent = [
      'SHIRE WALLPAPER  -  M0 SPIKE',
      `Renderer   ${report.rendererName}   grade: ${gradeKind}`,
      `GPU        ${report.gpu}`,
      r ? `Screen     ${app.screen.width}x${app.screen.height} CSS px, DPR ${window.devicePixelRatio}, render ${r.width}x${r.height} px (${cfg.resolution * 100}%)` : '',
      `FPS        ${report.fps.toFixed(1)} (cap ${cfg.fps || 'none'})   JS per frame ${report.frameMs.toFixed(2)} ms`,
      `Scene      ${visible} layers, cache static ${cfg.cacheStatic ? 'ON' : 'off'}, rain ${cfg.particles}, animals ${animals.length}`,
      `Smoke      ${report.smoke}, ${smokePuffs.length} puffs${report.wx ? `, wind ${report.wx.ws} km/h from ${report.wx.wd} deg` : ''}`,
      `Textures   ~${texMB} MB on GPU (estimate)`,
      `Origin     ${location.protocol}//${location.host || '(local file)'}`,
      `Load       ${report.load}`,
      ...(report.loadErr ? [`           A error: ${report.loadErr}`] : []),
      `Weather    ${report.net}`,
      `Storage    ${report.storage}`,
      `Lively     ${report.propsReceived} property calls, ${report.pauseEvents} pause events, now ${paused ? 'PAUSED' : 'running'}`,
      `UA         ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 110)}`,
      'Events',
      ...report.events.map((e) => '  ' + e),
      `Errors     ${report.errors.length ? report.errors.slice(-3).join(' | ') : 'none'}`,
    ].join('\n');
  }
  // overlay refresh runs on a timer so it keeps reporting while rendering is paused
  setInterval(drawOverlay, 1000);

  // ---------- boot ----------
  async function boot() {
    testStorage();
    testNetwork();
    setInterval(testNetwork, 15 * 60 * 1000);        // periodic weather refresh, as planned for M1
    app = new PIXI.Application();
    await app.init({
      preference: cfg.renderer,
      resizeTo: window,
      antialias: false,
      autoDensity: true,
      resolution: (window.devicePixelRatio || 1) * cfg.resolution,
      powerPreference: 'low-power',
      background: '#000000',
    });
    document.body.appendChild(app.canvas);

    report.rendererName = app.renderer.name;
    try {
      if (app.renderer.name === 'webgl') {
        const gl = app.renderer.gl;
        const v = (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) ? 'WebGL2' : 'WebGL1';
        report.rendererName = `webgl (${v})`;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        report.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      } else {
        const info = app.renderer.gpu && app.renderer.gpu.adapter && app.renderer.gpu.adapter.info;
        report.gpu = info ? `${info.vendor} ${info.architecture} ${info.description}`.trim() || 'webgpu adapter' : 'webgpu adapter';
      }
    } catch (e) { report.gpu = 'unknown (' + e.message + ')'; }

    const textures = await loadLayers();
    buildScene(textures);
    app.renderer.on('resize', layout);
    app.ticker.maxFPS = cfg.fps;

    app.ticker.add(() => { frameStart = performance.now(); }, null, PIXI.UPDATE_PRIORITY.INTERACTION);
    app.ticker.add(update);
    app.ticker.add(() => {
      report.frameMs = ema(report.frameMs, performance.now() - frameStart);
      fpsFrames++;
      const now = performance.now();
      if (now - fpsT0 >= 1000) { report.fps = (fpsFrames * 1000) / (now - fpsT0); fpsFrames = 0; fpsT0 = now; }
    }, null, PIXI.UPDATE_PRIORITY.UTILITY);

    pausedBy.disabled = !cfg.enabled;
    applyPause();
    log('boot', `ready, renderer ${app.renderer.name}`);
    drawOverlay();
    window.__m0 = { app, cfg, report, get puffs() { return smokePuffs; }, get animals() { return animals; } };   // for browser debugging
  }

  // give Lively a moment to deliver saved properties before the renderer is created
  const start = () => setTimeout(() => boot().catch((e) => { report.errors.push('boot: ' + e.message); drawOverlay(); }), 400);
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
