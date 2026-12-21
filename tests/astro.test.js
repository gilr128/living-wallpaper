import { describe, it, expect } from 'vitest';
import { computeAstro } from '../src/sources/astro.js';

const JLM = [31.77, 35.21];

describe('astro', () => {
  it('Jerusalem winter solstice: sunrise ~06:36, sunset ~16:41 local (UTC+2)', () => {
    const a = computeAstro(new Date('2026-12-21T10:00:00Z'), ...JLM);
    const rise = a.sunrise.getUTCHours() * 60 + a.sunrise.getUTCMinutes() + 120;
    const set = a.sunset.getUTCHours() * 60 + a.sunset.getUTCMinutes() + 120;
    expect(Math.abs(rise - (6 * 60 + 36))).toBeLessThanOrEqual(6);
    expect(Math.abs(set - (16 * 60 + 41))).toBeLessThanOrEqual(6);
  });

  it('noon sun is due south and at ~35 deg on the solstice (90 - 31.77 - 23.44)', () => {
    const a = computeAstro(new Date('2026-12-21T09:40:00Z'), ...JLM);
    expect(Math.abs(a.sunAz - 180)).toBeLessThan(6);
    expect(Math.abs(a.sunAlt - 34.8)).toBeLessThan(1.5);
    expect(a.daylight).toBe(1);
  });

  it('midnight is dark with stars', () => {
    const a = computeAstro(new Date('2026-12-21T22:00:00Z'), ...JLM);
    expect(a.sunAlt).toBeLessThan(-18);
    expect(a.daylight).toBe(0);
    expect(a.night).toBe(1);
  });

  it('full moon of 13 Jan 2025 is ~100% lit, phase ~0.5', () => {
    const a = computeAstro(new Date('2025-01-13T22:27:00Z'), ...JLM);
    expect(a.moonFraction).toBeGreaterThan(0.98);
    expect(Math.abs(a.moonPhase - 0.5)).toBeLessThan(0.03);
  });
});
