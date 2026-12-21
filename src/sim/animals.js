// Farm animal behaviour (D13, D16): pose-based, no walk cycles.
// Poses: stand, graze, lie. Motion: short slow glides, head-dip while grazing, pose crossfades.
// At night and in heavy weather the animals lie down instead of needing shelter artwork.
import { inPolygon, bounds } from './geometry.js';

export const KINDS = {
  cow: { speed: 20, radius: 85, pace: 1 },
  sheep: { speed: 24, radius: 55, pace: 1.2 },
  hen: { speed: 40, radius: 25, pace: 2.2 },
};
export const HERD = ['cow', 'sheep', 'sheep', 'sheep', 'hen'];   // the approved scene: no pig
const MAX_WALK = 260;                                            // canvas px per walk

/** True when the animals should rest: night, heavy rain, snowfall, or a storm. */
export function shouldShelter(astro, w) {
  return astro.sunAlt < -4 || w.rain > 4 || w.snow > 0.8 || w.storm > 0.5;
}

export class Meadow {
  constructor(poly, excludes = []) {
    this.poly = poly; this.excludes = excludes; this.b = bounds(poly);
  }
  contains(x, y) { return inPolygon(x, y, this.poly) && !this.excludes.some((e) => inPolygon(x, y, e)); }
  random(rng) {
    for (let k = 0; k < 400; k++) {
      const x = this.b.x0 + rng() * (this.b.x1 - this.b.x0), y = this.b.y0 + rng() * (this.b.y1 - this.b.y0);
      if (this.contains(x, y)) return [x, y];
    }
    return this.poly[0];
  }
  /** Every point along a straight walk stays in the meadow (samples every 15 px). */
  pathClear(x0, y0, x1, y1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 15));
    for (let i = 1; i <= n; i++) if (!this.contains(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
    return true;
  }
  /** 0.55 far (top of the meadow) .. 1.15 near (bottom): perspective scale. */
  depth(y) { return 0.55 + 0.6 * Math.min(1, Math.max(0, (y - this.b.y0) / (this.b.y1 - this.b.y0))); }
}

export function createHerd(meadow, rng, kinds = HERD) {
  const herd = [];
  for (const kind of kinds) {
    let p = meadow.random(rng);
    for (let k = 0; k < 50 && herd.some((o) => clash(o, p[0], p[1], kind)); k++) p = meadow.random(rng);
    herd.push({ kind, x: p[0], y: p[1], tx: p[0], ty: p[1], face: rng() < 0.5 ? -1 : 1,
      state: 'graze', timer: 3 + rng() * 15, phase: rng() * 6.28 });
  }
  return herd;
}

function clash(o, x, y, kind) {
  const r = (KINDS[o.kind].radius + KINDS[kind].radius) * 0.9;
  return Math.hypot(o.x - x, o.y - y) < r || Math.hypot(o.tx - x, o.ty - y) < r;
}

/** Advance one animal by dt seconds. `herd` is used to avoid walking into the others. */
export function stepAnimal(a, dt, { shelter, meadow, herd, rng }) {
  const k = KINDS[a.kind];
  if (shelter) {
    if (a.state !== 'lie') { a.state = 'lie'; a.timer = 60; a.tx = a.x; a.ty = a.y; }
    return a;
  }
  a.timer -= dt * k.pace;
  if (a.state === 'walk') {
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    const step = k.speed * meadow.depth(a.y) * dt;
    if (d <= step) {
      a.x = a.tx; a.y = a.ty;
      a.state = rng() < 0.65 ? 'graze' : 'stand';
      a.timer = 6 + rng() * 24;
    } else {
      a.x += (dx / d) * step; a.y += (dy / d) * step;
      if (Math.abs(dx) > 2) a.face = dx < 0 ? -1 : 1;
    }
    return a;
  }
  if (a.timer > 0) return a;
  // choose what to do next
  const r = rng();
  if (r < 0.45) {
    const others = herd.filter((o) => o !== a);
    for (let tries = 0; tries < 30; tries++) {
      const ang = rng() * Math.PI * 2, dist = 60 + rng() * MAX_WALK;
      const tx = a.x + Math.cos(ang) * dist, ty = a.y + Math.sin(ang) * dist * 0.4;   // flatter in depth
      if (meadow.pathClear(a.x, a.y, tx, ty) && !others.some((o) => clash(o, tx, ty, a.kind))) {
        a.tx = tx; a.ty = ty; a.state = 'walk';
        return a;
      }
    }
  }
  if (r < 0.85) { a.state = 'graze'; a.timer = 8 + rng() * 25; } else if (r < 0.95) { a.state = 'stand'; a.timer = 4 + rng() * 10; } else { a.state = 'lie'; a.timer = 30 + rng() * 90; }
  if (rng() < 0.25) a.face = -a.face;      // turn around now and then
  return a;
}

/** Pose to show for a state. Walking uses the standing pose, moved and gently bobbed. */
export const poseOf = (state) => (state === 'walk' ? 'stand' : state);
