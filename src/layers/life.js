// Animals (placeholder pose sprites until M5) and chimney smoke. Lives in the scene's "life" slot,
// so it is colour-graded with the painting and sits behind the foreground grass.
import { Container, Sprite, Graphics, Texture } from 'pixi.js';
import { Meadow, createHerd, stepAnimal, shouldShelter, poseOf } from '../sim/animals.js';
import { smokeTarget } from '../sim/smoke.js';
import { windScreenX } from '../render/lighting.js';

const POSES = ['stand', 'graze', 'lie'];

// Placeholder art: simple shapes per kind and pose, facing right. Replaced by painted sprites in M5.
function poseTexture(renderer, kind, pose) {
  const g = new Graphics();
  if (kind === 'cow') {
    const body = 0x8a4b2a, patch = 0xf2efe6, legs = 0x6b3a20;
    if (pose === 'lie') {
      g.ellipse(0, -18, 62, 20).fill(body).ellipse(-12, -22, 22, 10).fill(patch).ellipse(66, -26, 17, 12).fill(body);
    } else {
      g.rect(-45, -32, 10, 32).rect(30, -32, 10, 32).fill(legs)
        .ellipse(0, -48, 60, 28).fill(body).ellipse(-15, -52, 22, 13).fill(patch);
      if (pose === 'graze') g.ellipse(66, -14, 16, 12).fill(body); else g.ellipse(68, -62, 17, 12).fill(body);
    }
  } else if (kind === 'sheep') {
    const wool = 0xf0ede4, dark = 0x3a3532;
    if (pose === 'lie') {
      g.ellipse(0, -14, 40, 16).fill(wool).ellipse(40, -20, 10, 8).fill(dark);
    } else {
      g.rect(-25, -22, 7, 22).rect(18, -22, 7, 22).fill(dark).ellipse(0, -38, 38, 22).fill(wool);
      if (pose === 'graze') g.ellipse(40, -12, 10, 8).fill(dark); else g.ellipse(42, -46, 10, 9).fill(dark);
    }
  } else {
    const feathers = 0x9a4a22;
    if (pose === 'lie') g.ellipse(0, -8, 14, 8).fill(feathers).circle(11, -12, 5).fill(feathers);
    else {
      g.rect(-2, -8, 3, 8).fill(0xd9a33a).ellipse(0, -16, 13, 9).fill(feathers);
      if (pose === 'graze') g.circle(13, -6, 5).fill(feathers); else g.circle(12, -25, 6).fill(feathers);
    }
  }
  return renderer.generateTexture(g);
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(232,232,232,1)'); g.addColorStop(0.5, 'rgba(222,222,222,0.45)'); g.addColorStop(1, 'rgba(218,218,218,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return Texture.from(c);
}

export class LifeLayer {
  constructor(scene, renderer, rng = Math.random) {
    this.scene = scene;
    this.rng = rng;
    this.view = new Container();
    this.herdView = new Container();
    this.herdView.sortableChildren = true;            // nearer animals (larger y) drawn in front
    this.smokeView = new Container();
    this.view.addChild(this.herdView, this.smokeView);

    this.meadow = new Meadow(scene.meadow, scene.meadowExclude || []);
    this.herd = createHerd(this.meadow, rng);
    const textures = {};
    for (const a of this.herd) {
      if (!textures[a.kind]) textures[a.kind] = Object.fromEntries(POSES.map((p) => [p, poseTexture(renderer, a.kind, p)]));
      a.view = new Container();
      a.sprites = {};
      for (const p of POSES) {
        const sp = new Sprite(textures[a.kind][p]);
        sp.anchor.set(0.5, 1);                          // feet on the ground
        sp.alpha = p === poseOf(a.state) ? 1 : 0;
        a.view.addChild(sp); a.sprites[p] = sp;
      }
      this.herdView.addChild(a.view);
    }

    this.puffTex = puffTexture();
    this.puffs = [];
    this.smokeRate = 0; this.smokeAcc = 0;
  }

  update(state, dt, t, { animation, wildlife, smokeMode }) {
    // --- animals ---
    this.herdView.visible = wildlife;
    if (wildlife) {
      const shelter = shouldShelter(state.astro, state.shown);
      for (const a of this.herd) {
        if (animation > 0) stepAnimal(a, dt * animation, { shelter, meadow: this.meadow, herd: this.herd, rng: this.rng });
        const d = this.meadow.depth(a.y) * (this.scene.animalScale || 1);
        const walking = a.state === 'walk';
        a.view.position.set(a.x, a.y - (walking ? Math.abs(Math.sin(t * 6 + a.phase)) * 2 * d : 0));
        a.view.scale.set(d * a.face, d);
        a.view.zIndex = a.y;
        const want = poseOf(a.state);
        for (const p of POSES) {                          // crossfade poses over ~0.5 s
          const sp = a.sprites[p], target = p === want ? 1 : 0;
          sp.alpha += (target - sp.alpha) * Math.min(1, dt * 5);
          sp.visible = sp.alpha > 0.01;
        }
        // grazing: a slow head-dip rhythm, shown as a slight forward rock
        a.view.rotation = a.state === 'graze' ? 0.035 * Math.sin(t * 1.6 + a.phase) * a.face : 0;
      }
    }

    // --- chimney smoke (D14): fades in and out over ~20 s, drifts with the wind ---
    const w = state.shown, [cx, cy] = this.scene.anchors.chimney;
    this.smokeRate += (smokeTarget(w.tempC, smokeMode) - this.smokeRate) * Math.min(1, dt / 20);
    const vx = windScreenX(w.windDir, this.scene.viewAzimuth) * (3 + w.wind * 2.2);
    this.smokeAcc += this.smokeRate * dt * Math.max(0.2, animation);
    while (this.smokeAcc >= 1 && this.puffs.length < 70) {
      this.smokeAcc -= 1;
      const p = new Sprite(this.puffTex);
      p.anchor.set(0.5); p.x = cx + (this.rng() - 0.5) * 8; p.y = cy;
      p.age = 0; p.life = 6 + this.rng() * 3; p.alpha = 0;
      this.smokeView.addChild(p); this.puffs.push(p);
    }
    if (this.smokeAcc > 1) this.smokeAcc = 1;
    const rise = 28 / (1 + w.wind / 25);                   // wind flattens the plume
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { this.smokeView.removeChild(p); p.destroy(); this.puffs.splice(i, 1); continue; }
      p.y -= (rise - 8 * k) * dt;
      p.x += vx * k * dt;
      p.scale.set(0.35 + 1.9 * k);
      p.alpha = 0.32 * Math.min(1, k * 5) * (1 - k);
    }
  }
}
