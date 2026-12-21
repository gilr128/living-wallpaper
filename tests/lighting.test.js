import { describe, it, expect } from 'vitest';
import { computeLighting, windScreenX } from '../src/render/lighting.js';
import { ease } from '../src/core/worldState.js';
import { livelyPropertiesJson, applyProperty } from '../src/platform/properties.js';
import { createConfig } from '../src/core/config.js';

const astro = (sunAlt, extra = {}) => ({ sunAlt, daylight: Math.min(1, Math.max(0, (sunAlt + 6) / 12)),
  golden: Math.exp(-((sunAlt - 1.5) ** 2) / 18), night: sunAlt < -14 ? 1 : 0, moonlight: 0, ...extra });
const clear = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0, wind: 0, windDir: 270 };

describe('lighting', () => {
  it('night is darker and bluer than day; windows on at night only', () => {
    const day = computeLighting(astro(40), clear), night = computeLighting(astro(-20), clear);
    expect(night.exposure).toBeLessThan(day.exposure * 0.4);
    expect(night.tint[2]).toBeGreaterThan(night.tint[0]);
    expect(day.windowGlow).toBe(0); expect(night.windowGlow).toBe(1);
  });
  it('overcast darkens and greys the day', () => {
    const a = computeLighting(astro(40), clear), b = computeLighting(astro(40), { ...clear, cloud: 1 });
    expect(b.exposure).toBeLessThan(a.exposure); expect(b.saturation).toBeLessThan(a.saturation);
  });
  it('lightning brightens but is capped', () => {
    expect(computeLighting(astro(-20), { ...clear, storm: 1 }, 1).exposure).toBeLessThanOrEqual(1.6);
  });
  it('wind screen direction for a south-facing view', () => {
    expect(windScreenX(90, 180)).toBeCloseTo(1, 6);     // east wind blows toward west = right
    expect(windScreenX(270, 180)).toBeCloseTo(-1, 6);
  });
});

describe('world state easing', () => {
  it('reaches 63% of a step after one time constant', () => {
    expect(ease(0, 1, 600, 600)).toBeCloseTo(1 - Math.exp(-1), 6);
  });
});

describe('settings', () => {
  it('every property maps to Lively JSON and applies to config', () => {
    const json = livelyPropertiesJson();
    for (const [k, v] of Object.entries(json)) { expect(k[0]).toBe(k[0].toLowerCase()); expect(v.type).toBeTruthy(); }
    const c = createConfig();
    applyProperty(c, 'fps', 2); applyProperty(c, 'weatherSource', 1); applyProperty(c, 'latitude', '46.5');
    applyProperty(c, 'latitude', 'nonsense');
    expect(c.fps).toBe(60); expect(c.weatherSource).toBe('alpine'); expect(c.location.lat).toBe(46.5);
  });
});
