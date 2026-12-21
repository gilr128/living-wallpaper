import { describe, it, expect } from 'vitest';
import { stepSurface } from '../src/sources/surface.js';

const w = (o) => ({ cloud: 1, rain: 0, snow: 0, fog: 0, storm: 0, wind: 5, windDir: 270, tempC: 5, ...o });
const run = (s, weather, hours, step = 0.05) => { for (let t = 0; t < hours; t += step) s = stepSurface(s, weather, step); return s; };

describe('surface model', () => {
  it('5 cm of snow below freezing gives full cover', () => {
    const s = run({ snowCover: 0, wetness: 0 }, w({ snow: 1, tempC: -3 }), 5);
    expect(s.snowCover).toBeGreaterThan(0.98);
  });
  it('snow falling above +1 C does not settle', () => {
    expect(run({ snowCover: 0, wetness: 0 }, w({ snow: 1, tempC: 3 }), 5).snowCover).toBe(0);
  });
  it('full cover melts in about a day at +1 C and in about 5 h at +5 C', () => {
    expect(run({ snowCover: 1, wetness: 0 }, w({ tempC: 1 }), 20).snowCover).toBeGreaterThan(0.1);
    expect(run({ snowCover: 1, wetness: 0 }, w({ tempC: 5 }), 5.1).snowCover).toBe(0);
  });
  it('rain-on-snow melts faster than mild air alone', () => {
    const dry = run({ snowCover: 1, wetness: 0 }, w({ tempC: 3 }), 3).snowCover;
    const wet = run({ snowCover: 1, wetness: 0 }, w({ tempC: 3, rain: 4 }), 3).snowCover;
    expect(wet).toBeLessThan(dry);
  });
  it('rain wets the ground within ~10 min; it dries in ~2 h at 0 C and faster when warm', () => {
    const s = run({ snowCover: 0, wetness: 0 }, w({ rain: 3 }), 0.2);
    expect(s.wetness).toBe(1);
    expect(run(s, w({ tempC: 0 }), 1.5).wetness).toBeGreaterThan(0.2);
    expect(run(s, w({ tempC: 0 }), 2.05).wetness).toBe(0);
    expect(run(s, w({ tempC: 20 }), 1.05).wetness).toBe(0);
  });
});
