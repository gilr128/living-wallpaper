// Occasional small flocks crossing the sky: daytime only, not in rain, snow, storms or thick fog.
import { Container, Graphics } from 'pixi.js';

export class BirdLayer {
  constructor(scene, rng = Math.random) {
    this.scene = scene; this.rng = rng;
    this.view = new Container();
    this.birds = [];
    this.next = 20 + rng() * 60;                    // first flock within the first minute or so
  }

  spawn() {
    const [W] = this.scene.canvas, dir = this.rng() < 0.5 ? 1 : -1;
    const n = 2 + Math.floor(this.rng() * 4);
    const y0 = 220 + this.rng() * 380, speed = 110 + this.rng() * 70;
    for (let i = 0; i < n; i++) {
      const g = new Graphics();
      g.moveTo(-13, -4).quadraticCurveTo(-6, -7, 0, 0).quadraticCurveTo(6, -7, 13, -4).stroke({ width: 3, color: 0x2a2a30 });
      g.x = dir > 0 ? -60 - i * 40 : W + 60 + i * 40;
      g.y = y0 + (this.rng() - 0.5) * 60;
      g.vx = dir * speed * (0.9 + this.rng() * 0.2);
      g.phase = this.rng() * 6.28; g.flapRate = 7 + this.rng() * 3;
      g.scale.set(0.8 + this.rng() * 0.5);
      this.view.addChild(g); this.birds.push(g);
    }
  }

  update(state, dt, t, { animation, wildlife }) {
    const w = state.shown, a = state.astro;
    const fine = a.sunAlt > 2 && w.rain < 0.5 && w.snow < 0.2 && w.storm < 0.2 && w.fog < 0.6;
    this.next -= dt;
    if (this.next <= 0) {
      if (wildlife && fine && animation > 0) this.spawn();
      this.next = 90 + this.rng() * 210;           // every 1.5 to 5 minutes
    }
    const [W] = this.scene.canvas;
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.x += b.vx * dt * Math.max(0.3, animation);
      b.y += Math.sin(t * 0.7 + b.phase) * 6 * dt;
      // flap for a while, glide for a while
      const flapping = Math.sin(t * 0.5 + b.phase) > -0.3;
      b.scale.y = Math.abs(b.scale.x) * (flapping ? 0.45 + 0.55 * Math.abs(Math.sin(t * b.flapRate + b.phase)) : 0.55);
      b.alpha = a.daylight;
      if (b.x < -200 || b.x > W + 200) { this.view.removeChild(b); b.destroy(); this.birds.splice(i, 1); }
    }
  }
}
