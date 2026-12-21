import { describe, it, expect } from 'vitest';
import { Meadow, createHerd, stepAnimal, shouldShelter, HERD, poseOf } from '../src/sim/animals.js';
import { smokeTarget } from '../src/sim/smoke.js';
import { makeRng, inPolygon } from '../src/sim/geometry.js';

const meadow = new Meadow([[0, 0], [1000, 0], [1000, 400], [0, 400]], [[[450, 150], [550, 150], [550, 250], [450, 250]]]);
const day = { sunAlt: 30 }, night = { sunAlt: -20 };
const calm = { rain: 0, snow: 0, storm: 0 };

describe('animals', () => {
  it('herd is the approved one: cow, three sheep, hen, no pig', () => {
    expect(HERD).toEqual(['cow', 'sheep', 'sheep', 'sheep', 'hen']);
  });
  it('an hour of behaviour stays inside the meadow and out of the exclusion', () => {
    const rng = makeRng(42);
    const herd = createHerd(meadow, rng);
    const states = new Set();
    for (let t = 0; t < 3600; t += 0.1) {
      for (const a of herd) {
        stepAnimal(a, 0.1, { shelter: false, meadow, herd, rng });
        states.add(a.state);
        expect(meadow.contains(a.x, a.y) || (a.state === 'walk' && meadow.contains(a.tx, a.ty))).toBe(true);
        expect(inPolygon(a.x, a.y, meadow.excludes[0])).toBe(false);
      }
    }
    expect([...states].sort()).toEqual(['graze', 'lie', 'stand', 'walk']);
  });
  it('they lie down at night and in storms, and get up again', () => {
    expect(shouldShelter(night, calm)).toBe(true);
    expect(shouldShelter(day, { ...calm, storm: 1 })).toBe(true);
    expect(shouldShelter(day, calm)).toBe(false);
    const rng = makeRng(1), herd = createHerd(meadow, rng);
    herd.forEach((a) => stepAnimal(a, 0.1, { shelter: true, meadow, herd, rng }));
    expect(herd.every((a) => a.state === 'lie')).toBe(true);
    for (let t = 0; t < 600; t += 0.1) herd.forEach((a) => stepAnimal(a, 0.1, { shelter: false, meadow, herd, rng }));
    expect(herd.some((a) => a.state !== 'lie')).toBe(true);
  });
  it('walking shows the standing pose', () => { expect(poseOf('walk')).toBe('stand'); });
});

describe('chimney smoke (D14)', () => {
  it('only below 15 C unless forced', () => {
    expect(smokeTarget(15)).toBe(0);
    expect(smokeTarget(14.9)).toBeGreaterThan(0);
    expect(smokeTarget(-5)).toBeGreaterThan(smokeTarget(10));
    expect(smokeTarget(25, 'on')).toBeGreaterThan(0);
    expect(smokeTarget(0, 'off')).toBe(0);
  });
});
