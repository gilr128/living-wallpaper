import { describe, it, expect } from 'vitest';
import { seasonWeights } from '../src/sources/season.js';

const sum = (w) => Object.values(w).reduce((a, b) => a + b, 0);

describe('season', () => {
  it('mid-July is summer, mid-January is winter', () => {
    expect(seasonWeights(new Date(2026, 6, 15)).summer).toBeGreaterThan(0.99);
    expect(seasonWeights(new Date(2026, 0, 15)).winter).toBeGreaterThan(0.99);
  });
  it('weights always sum to 1 and blend at boundaries', () => {
    for (let m = 0; m < 12; m++) for (const d of [1, 10, 20]) expect(sum(seasonWeights(new Date(2026, m, d)))).toBeCloseTo(1, 6);
    const w = seasonWeights(new Date(2026, 2, 1));       // 1 March: winter into spring
    expect(w.winter).toBeGreaterThan(0.1); expect(w.spring).toBeGreaterThan(0.1);
  });
  it('override wins', () => {
    expect(seasonWeights(new Date(2026, 6, 15), 'winter')).toEqual({ winter: 1, spring: 0, summer: 0, autumn: 0 });
  });
});
