// Living Wallpaper - boot and frame loop.
// Data flows one way: sources (clock, weather, settings) -> world state -> layers.
import { Application, Container, UPDATE_PRIORITY } from 'pixi.js';
import scene from '../scenes/shire-valley/scene.json';
import { createConfig, applyUrlParams, QUALITY_SCALE, QUALITY_PARTICLES } from './core/config.js';
import { Clock } from './core/clock.js';
import { WorldState } from './core/worldState.js';
import { WeatherSource } from './sources/weather.js';
import { computeLighting } from './render/lighting.js';
import { SkyLayer } from './layers/sky.js';
import { CloudLayer } from './layers/clouds.js';
import { SceneLayer } from './layers/scene.js';
import { WeatherFxLayer } from './layers/weatherFx.js';
import { LifeLayer } from './layers/life.js';
import { BirdLayer } from './layers/birds.js';
import { installLively } from './platform/lively.js';
import { Overlay } from './debug/overlay.js';

const config = applyUrlParams(createConfig(), location.search);
const paused = { lively: false, hidden: false };
let app = null;
let onConfigChange = () => {};

const lively = installLively(config, {
  onChange: (key) => onConfigChange(key),
  onPause: (p) => { paused.lively = p; applyPause(); },
});
document.addEventListener('visibilitychange', () => { paused.hidden = document.hidden; applyPause(); });

function applyPause() {
  if (!app) return;
  const stop = paused.lively || paused.hidden || !config.enabled;
  if (stop && app.ticker.started) app.ticker.stop();
  if (!stop && !app.ticker.started) app.ticker.start();
  app.canvas.style.visibility = config.enabled ? 'visible' : 'hidden';
}

async function boot() {
  const overlay = new Overlay();
  const clock = new Clock(config);
  const weather = new WeatherSource();
  const world = new WorldState(config, clock, weather);

  app = new Application();
  await app.init({
    preference: config.renderer,
    resizeTo: window,
    antialias: false,
    autoDensity: true,
    resolution: (window.devicePixelRatio || 1) * QUALITY_SCALE[config.quality],
    powerPreference: 'low-power',
    background: '#000000',
  });
  document.body.appendChild(app.canvas);

  // layers, back to front: sky (sun, moon, stars) -> clouds -> birds -> painted scene (incl. animals, smoke) -> weather
  const root = new Container();
  app.stage.addChild(root);
  const sky = new SkyLayer(scene);
  const clouds = new CloudLayer(scene);
  const painted = new SceneLayer(scene, 'scenes/shire-valley');
  await painted.load(app.renderer.name);
  const fx = new WeatherFxLayer(scene, app.renderer, QUALITY_PARTICLES.high);
  const life = new LifeLayer(scene, app.renderer);
  painted.slots.life.addChild(life.view);             // graded with the painting, behind the foreground grass
  const birds = new BirdLayer(scene);
  root.addChild(sky.view, clouds.view, birds.view, painted.view, fx.view);

  // cover-fit the visible 2560x1440 area, centred
  const layout = () => {
    const [W, H] = scene.canvas, [VW, VH] = scene.visible;
    const s = Math.max(app.screen.width / VW, app.screen.height / VH);
    root.scale.set(s);
    root.position.set(app.screen.width / 2 - (W / 2) * s, app.screen.height / 2 - (H / 2) * s);
  };
  layout();
  app.renderer.on('resize', layout);

  onConfigChange = (key) => {
    if (key === 'fps') app.ticker.maxFPS = config.fps;
    if (key === 'quality') {
      app.renderer.resolution = (window.devicePixelRatio || 1) * QUALITY_SCALE[config.quality];
      app.renderer.resize(window.innerWidth, window.innerHeight);
      layout();
    }
    if (key === 'enabled') applyPause();
  };
  app.ticker.maxFPS = config.fps;

  // weather: the source fetches only when due (15 min) or when the location changes
  const pollWeather = () => {
    if (!config.weatherSync) return;
    const p = world.weatherPlace;
    weather.update(p.lat, p.lon);
  };
  pollWeather();
  setInterval(pollWeather, 30000);

  let fps = 0, frames = 0, fpsT0 = performance.now();
  app.ticker.add((ticker) => {
    const dt = Math.min(0.1, ticker.deltaMS / 1000);
    const t = performance.now() / 1000;
    world.update(dt);
    const flash = fx.flash * world.shown.storm;
    const light = computeLighting(world.astro, world.shown, flash, { wetness: world.wetness });
    sky.update(world, light);
    clouds.update(world, light, dt, config.animation);
    painted.update(world, light, t, config.animation, dt);
    const lifeOpts = { animation: config.animation, wildlife: config.wildlife, smokeMode: config.smoke };
    life.update(world, dt, t, lifeOpts);
    birds.update(world, dt, t, lifeOpts);
    fx.update(world, light, dt, config.animation, t);
    frames++;
    if (t * 1000 - fpsT0 >= 1000) { fps = (frames * 1000) / (t * 1000 - fpsT0); frames = 0; fpsT0 = t * 1000; }
  }, null, UPDATE_PRIORITY.NORMAL);

  // overlay keeps updating while rendering is paused
  setInterval(() => overlay.update({
    config, world, weather, fps, lively, life, rendererName: app.renderer.name,
    paused: !app.ticker.started,
  }), 1000);

  installDevKeys(config, onConfigChange);
  applyPause();
  window.__lw = { app, config, world, weather, life, birds, painted };      // for debugging in a browser console
}

// Browser testing shortcuts (Lively does not pass keyboard input by default).
function installDevKeys(c, changed) {
  const cycle = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'l') {
      const speeds = [1, 60, 600, 3600];
      c.timeSpeed = cycle(speeds, c.timeMode === 'lapse' ? c.timeSpeed : 1);
      c.timeMode = c.timeSpeed === 1 ? 'live' : 'lapse';
    } else if (k === 'w') {
      c.weatherOverride = cycle(['live', 'clear', 'partly', 'overcast', 'rain', 'heavyRain', 'snow', 'fog', 'storm'], c.weatherOverride);
    } else if (k === 's') {
      c.seasonOverride = cycle(['auto', 'spring', 'summer', 'autumn', 'winter'], c.seasonOverride);
    } else if (k === 'o') {
      c.overlay = !c.overlay;
    } else return;
    changed(k);
  });
}

// Give Lively a moment to deliver saved settings before the renderer is created.
const start = () => setTimeout(() => boot().catch((e) => {
  document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f88;position:fixed;top:8px;left:8px">${e.stack || e}</pre>`);
}), 300);
if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
