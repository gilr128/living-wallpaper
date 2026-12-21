// The one object the renderer reads. Sources set targets; this eases displayed values toward them.
import { computeAstro } from '../sources/astro.js';
import { seasonWeights } from '../sources/season.js';
import { PRESETS, FAIR } from '../sources/weather.js';
import { weatherLocation } from './config.js';
import { stepSurface, loadSurface, saveSurface } from '../sources/surface.js';

const WEATHER_KEYS = ['cloud', 'rain', 'snow', 'fog', 'storm', 'wind', 'gust', 'tempC'];
const TAU_LIVE = 600;      // scene seconds: weather changes take ~10 min to settle
const TAU_OVERRIDE = 3;    // manual overrides settle in a few seconds

/** Exponential approach of `cur` toward `target` over dt with time constant tau. */
export function ease(cur, target, dt, tau) {
  return target + (cur - target) * Math.exp(-dt / tau);
}

export class WorldState {
  constructor(config, clock, weatherSource, storage = safeStorage()) {
    this.config = config;
    this.clock = clock;
    this.weather = weatherSource;
    this.time = clock.now();
    this.astro = computeAstro(this.time, config.location.lat, config.location.lon);
    this.season = seasonWeights(this.time, config.seasonOverride);
    this.target = { ...FAIR };
    this.shown = { ...FAIR };          // displayed (smoothed) weather
    this.storage = storage;
    this.surface = loadSurface(storage);   // snow cover and wetness: build up and decay over hours
    this.lastSave = 0;
    this.lastAstroAt = 0;
    this.lastOverride = config.weatherOverride;
  }

  /** dtReal: real seconds since the last update. */
  update(dtReal) {
    const c = this.config;
    this.time = this.clock.now();
    const dtScene = dtReal * this.clock.speed;

    // astronomy is slow-changing: recompute at most 4x per real second
    const nowReal = performance.now();
    if (nowReal - this.lastAstroAt > 250 || this.clock.speed > 1) {
      this.astro = computeAstro(this.time, c.location.lat, c.location.lon);
      this.season = seasonWeights(this.time, c.seasonOverride);
      this.lastAstroAt = nowReal;
    }

    // weather target: override, live data, or fair weather
    if (c.weatherOverride !== 'live' && PRESETS[c.weatherOverride]) this.target = PRESETS[c.weatherOverride];
    else if (c.weatherSync) this.target = this.weather.target(this.time);
    else this.target = FAIR;

    // overrides (and the moments right after changing one) settle in seconds; live weather in ~10 min
    if (this.lastOverride !== c.weatherOverride) { this.quickUntil = nowReal + 15000; this.lastOverride = c.weatherOverride; }
    const t = c.weatherOverride !== 'live' || nowReal < (this.quickUntil || 0) ? TAU_OVERRIDE : TAU_LIVE;
    // first real data after start-up: show it at once instead of easing from fair weather
    if (!this.snapped && this.weather.data && c.weatherOverride === 'live') { this.shown = { ...this.target }; this.snapped = true; }
    for (const k of WEATHER_KEYS) this.shown[k] = ease(this.shown[k], this.target[k], dtScene, t);
    // wind direction eases along the shorter arc
    const d = ((this.target.windDir - this.shown.windDir + 540) % 360) - 180;
    this.shown.windDir = (this.shown.windDir + d * (1 - Math.exp(-dtScene / t)) + 360) % 360;

    // ground: integrate snow cover and wetness in scene hours; save once a minute
    this.surface = stepSurface(this.surface, this.shown, dtScene / 3600);
    if (nowReal - this.lastSave > 60000) { saveSurface(this.storage, this.surface); this.lastSave = nowReal; }
  }

  /** Snow cover as displayed: the model, or the test override. */
  get snowCover() {
    const o = this.config.snowOverride;
    return o === 'auto' ? this.surface.snowCover : o;
  }

  get wetness() {
    return this.surface.wetness;
  }

  get weatherPlace() {
    return weatherLocation(this.config);
  }
}

function safeStorage() {
  try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) { /* blocked */ }
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}
