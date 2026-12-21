// Open-Meteo weather: fetch, cache, refresh, offline fallback, and mapping to scene targets.
// Output is a "target" the world state eases toward; nothing here changes the picture directly.

const API = 'https://api.open-meteo.com/v1/forecast';
const REFRESH_MS = 15 * 60 * 1000;
const STALE_MS = 3 * 60 * 60 * 1000;          // older than this: relax toward fair weather
const CACHE_KEY = 'lw.weather.v1';

/** Fair-weather defaults, used before any data and when the cache is stale. */
export const FAIR = { cloud: 0.3, rain: 0, snow: 0, fog: 0, storm: 0, wind: 8, gust: 14, windDir: 270, tempC: 18 };

/** Manual overrides for testing. */
export const PRESETS = {
  clear: { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0, wind: 5, gust: 8, windDir: 270, tempC: 20 },
  partly: { cloud: 0.45, rain: 0, snow: 0, fog: 0, storm: 0, wind: 10, gust: 17, windDir: 270, tempC: 17 },
  overcast: { cloud: 1, rain: 0, snow: 0, fog: 0.1, storm: 0, wind: 12, gust: 20, windDir: 250, tempC: 13 },
  rain: { cloud: 0.95, rain: 2, snow: 0, fog: 0.15, storm: 0, wind: 18, gust: 31, windDir: 240, tempC: 11 },
  heavyRain: { cloud: 1, rain: 9, snow: 0, fog: 0.25, storm: 0, wind: 30, gust: 51, windDir: 230, tempC: 10 },
  snow: { cloud: 1, rain: 0, snow: 1.5, fog: 0.2, storm: 0, wind: 10, gust: 17, windDir: 300, tempC: -2 },
  fog: { cloud: 0.7, rain: 0, snow: 0, fog: 1, storm: 0, wind: 3, gust: 5, windDir: 270, tempC: 8 },
  storm: { cloud: 1, rain: 12, snow: 0, fog: 0.2, storm: 1, wind: 45, gust: 76, windDir: 240, tempC: 14 },
};

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;

export function buildUrl(lat, lon) {
  const cur = 'temperature_2m,precipitation,rain,showers,snowfall,weather_code,cloud_cover,'
    + 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility';
  const hourly = 'temperature_2m,precipitation,rain,showers,snowfall,weather_code,cloud_cover,'
    + 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility';
  return `${API}?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=${cur}`
    + `&hourly=${hourly}&forecast_hours=6&timezone=GMT`;
}

/** One Open-Meteo record (current or one hourly slot) -> scene parameters. */
export function mapRecord(r) {
  const code = r.weather_code ?? 0;
  const rain = (r.rain ?? 0) + (r.showers ?? 0);            // mm/h
  const snow = r.snowfall ?? 0;                               // cm/h
  const vis = r.visibility ?? 20000;                          // m
  let fog = clamp01((5000 - vis) / 4000);                     // 1 km visibility -> fog 1
  if (code === 45 || code === 48) fog = Math.max(fog, 0.85);
  return {
    cloud: clamp01((r.cloud_cover ?? 0) / 100),
    rain,
    snow,
    fog,
    storm: code >= 95 ? 1 : 0,
    wind: r.wind_speed_10m ?? 0,                              // km/h
    gust: r.wind_gusts_10m ?? (r.wind_speed_10m ?? 0) * 1.5,   // km/h
    windDir: r.wind_direction_10m ?? 270,                     // deg the wind blows FROM
    tempC: r.temperature_2m ?? 15,
  };
}

/** Blend two parameter sets; wind direction takes the shortest way round. */
export function blend(a, b, t) {
  let d = ((b.windDir - a.windDir + 540) % 360) - 180;
  return {
    cloud: lerp(a.cloud, b.cloud, t), rain: lerp(a.rain, b.rain, t), snow: lerp(a.snow, b.snow, t),
    fog: lerp(a.fog, b.fog, t), storm: lerp(a.storm, b.storm, t), wind: lerp(a.wind, b.wind, t), gust: lerp(a.gust, b.gust, t),
    windDir: (a.windDir + d * t + 360) % 360, tempC: lerp(a.tempC, b.tempC, t),
  };
}

/**
 * Target weather at scene time `now` from an Open-Meteo response.
 * Uses current conditions, then leans toward the next forecast hour during the second half
 * of each hour, so a coming change starts before it arrives.
 */
export function targetFromResponse(json, now) {
  const cur = mapRecord(json.current);
  const h = json.hourly;
  if (!h || !h.time) return cur;
  const t = now.getTime();
  const idx = h.time.findIndex((s) => Date.parse(s + 'Z') > t);
  if (idx < 0) return cur;
  const next = mapRecord(Object.fromEntries(Object.keys(h).map((k) => [k, h[k][idx]])));
  const minsToNext = (Date.parse(h.time[idx] + 'Z') - t) / 60000;
  const lean = clamp01((30 - minsToNext) / 30) * 0.6;          // up to 60% of the way at the hour
  return blend(cur, next, lean);
}

export class WeatherSource {
  constructor({ fetchFn = (...a) => fetch(...a), storage = safeStorage(), nowFn = () => Date.now() } = {}) {
    this.fetchFn = fetchFn;
    this.storage = storage;
    this.nowFn = nowFn;
    this.data = null;          // last good response
    this.fetchedAt = 0;
    this.key = '';
    this.status = 'no data yet';
    this.failures = 0;
    this.nextTry = 0;
    this.loadCache();
  }

  loadCache() {
    try {
      const c = JSON.parse(this.storage.getItem(CACHE_KEY) || 'null');
      if (c && c.data) { this.data = c.data; this.fetchedAt = c.at; this.key = c.key; this.status = 'cached'; }
    } catch (e) { /* no cache */ }
  }

  /** Call often; fetches only when due. Location changes force a refetch. */
  async update(lat, lon) {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const now = this.nowFn();
    const due = key !== this.key || now - this.fetchedAt >= REFRESH_MS;
    if (!due || now < this.nextTry || this.busy) return;
    this.busy = true;
    try {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), 10000) : null;
      const r = await this.fetchFn(buildUrl(lat, lon), ctl ? { signal: ctl.signal } : undefined);
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();
      if (!json.current) throw new Error('no current data');
      this.data = json; this.fetchedAt = now; this.key = key; this.failures = 0;
      this.status = 'live';
      try { this.storage.setItem(CACHE_KEY, JSON.stringify({ data: json, at: now, key })); } catch (e) { /* full */ }
    } catch (e) {
      this.failures++;
      // back off 1, 2, 4 ... up to 15 min
      this.nextTry = now + Math.min(REFRESH_MS, 60000 * 2 ** (this.failures - 1));
      this.status = `offline (${e.name === 'AbortError' ? 'timeout' : e.message}), retry in `
        + `${Math.round((this.nextTry - now) / 60000)} min`;
    } finally {
      this.busy = false;
    }
  }

  /** Scene target at scene time `sceneDate`. */
  target(sceneDate) {
    if (!this.data) return { ...FAIR };
    const t = targetFromResponse(this.data, sceneDate);
    const age = this.nowFn() - this.fetchedAt;
    if (age <= STALE_MS) return t;
    // stale: fade toward fair weather over the following 3 h
    return blend(t, FAIR, clamp01((age - STALE_MS) / STALE_MS));
  }
}

function safeStorage() {
  try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) { /* blocked */ }
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}
