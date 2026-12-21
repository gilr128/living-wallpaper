import { describe, it, expect } from 'vitest';
import { mapRecord, blend, targetFromResponse, WeatherSource, FAIR, buildUrl } from '../src/sources/weather.js';

const rec = (o) => ({ temperature_2m: 10, precipitation: 0, rain: 0, showers: 0, snowfall: 0, weather_code: 0,
  cloud_cover: 0, wind_speed_10m: 10, wind_direction_10m: 270, visibility: 20000, ...o });

function response(cur, next, nextTime = '2026-12-21T11:00') {
  const hourly = {};
  for (const k of Object.keys(next)) hourly[k] = [next[k]];
  hourly.time = [nextTime];
  return { current: cur, hourly };
}

describe('weather mapping', () => {
  it('maps WMO codes and units', () => {
    expect(mapRecord(rec({ weather_code: 45 })).fog).toBeGreaterThan(0.8);
    expect(mapRecord(rec({ weather_code: 95 })).storm).toBe(1);
    expect(mapRecord(rec({ cloud_cover: 50 })).cloud).toBe(0.5);
    expect(mapRecord(rec({ rain: 1, showers: 2 })).rain).toBe(3);
    expect(mapRecord(rec({ visibility: 1000 })).fog).toBe(1);
  });
  it('wind direction blends the short way round 360', () => {
    const b = blend({ ...FAIR, windDir: 350 }, { ...FAIR, windDir: 10 }, 0.5);
    expect(b.windDir).toBeCloseTo(0, 6);
  });
  it('leans toward the next hour only in the last 30 minutes', () => {
    const r = response(rec({ cloud_cover: 0 }), rec({ cloud_cover: 100 }));
    expect(targetFromResponse(r, new Date('2026-12-21T10:20:00Z')).cloud).toBe(0);
    expect(targetFromResponse(r, new Date('2026-12-21T10:45:00Z')).cloud).toBeCloseTo(0.3, 5);
    expect(targetFromResponse(r, new Date('2026-12-21T10:59:59Z')).cloud).toBeGreaterThan(0.59);
  });
  it('requests current + hourly forecast', () => {
    const u = buildUrl(31.77, 35.21);
    expect(u).toContain('latitude=31.77'); expect(u).toContain('current='); expect(u).toContain('hourly=');
  });
});

describe('WeatherSource', () => {
  const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

  it('fetches once per 15 min, caches, and survives a restart from cache', async () => {
    let calls = 0, now = 1_000_000;
    const storage = store();
    const fetchFn = async () => { calls++; return { ok: true, json: async () => ({ current: rec({ cloud_cover: 80 }) }) }; };
    const w = new WeatherSource({ fetchFn, storage, nowFn: () => now });
    await w.update(31.77, 35.21); await w.update(31.77, 35.21);
    expect(calls).toBe(1);
    now += 15 * 60 * 1000; await w.update(31.77, 35.21);
    expect(calls).toBe(2);
    const w2 = new WeatherSource({ fetchFn, storage, nowFn: () => now });
    expect(w2.target(new Date(now)).cloud).toBe(0.8);
  });

  it('backs off after failures and relaxes stale data to fair weather', async () => {
    let now = 0, calls = 0;
    const ok = async () => ({ ok: true, json: async () => ({ current: rec({ cloud_cover: 100, rain: 5 }) }) });
    const fail = async () => { calls++; throw new Error('offline'); };
    const w = new WeatherSource({ fetchFn: ok, storage: store(), nowFn: () => now });
    await w.update(0, 0);
    w.fetchFn = fail;
    now = 15 * 60 * 1000; await w.update(0, 0); await w.update(0, 0);
    expect(calls).toBe(1);                                   // second call blocked by back-off
    expect(w.status).toMatch(/offline/);
    now = 6 * 3600 * 1000;                                   // 6 h old: fully relaxed
    expect(w.target(new Date(now)).rain).toBeCloseTo(FAIR.rain, 5);
    expect(w.target(new Date(now)).cloud).toBeCloseTo(FAIR.cloud, 5);
  });

  it('refetches when the location changes', async () => {
    let calls = 0;
    const fetchFn = async () => { calls++; return { ok: true, json: async () => ({ current: rec({}) }) }; };
    const w = new WeatherSource({ fetchFn, storage: store(), nowFn: () => 5 });
    await w.update(31.77, 35.21); await w.update(46.62, 8.04);
    expect(calls).toBe(2);
  });
});
