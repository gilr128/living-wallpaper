// Placeholder clouds (procedural puffs) until painted cloud sprites arrive in M5.
// Count and opacity follow cloud cover; they drift with the wind and take the colour of the light.
import { Container, Sprite, Texture } from 'pixi.js';
import { rgbToHex, windScreenX } from '../render/lighting.js';

function cloudTexture(seed) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 220;
  const x = c.getContext('2d');
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 14; i++) {
    const cx = 90 + rnd() * 330, cy = 120 + (rnd() - 0.5) * 60, r = 45 + rnd() * 55;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 220);
  }
  return Texture.from(c);
}

const MAX = 12;

export class CloudLayer {
  constructor(scene) {
    this.scene = scene;
    this.view = new Container();
    const textures = [11, 23, 37, 51, 67, 89].map(cloudTexture);
    // overcast deck: one wide soft sheet
    const deck = document.createElement('canvas'); deck.width = 4; deck.height = 128;
    const dx = deck.getContext('2d'); const dg = dx.createLinearGradient(0, 0, 0, 128);
    dg.addColorStop(0, 'rgba(255,255,255,0.95)'); dg.addColorStop(0.75, 'rgba(255,255,255,0.8)'); dg.addColorStop(1, 'rgba(255,255,255,0)');
    dx.fillStyle = dg; dx.fillRect(0, 0, 4, 128);
    this.deck = new Sprite(Texture.from(deck));
    this.deck.width = scene.canvas[0]; this.deck.height = scene.horizonY;
    this.view.addChild(this.deck);
    this.clouds = [];
    for (let i = 0; i < MAX; i++) {
      const sp = new Sprite(textures[i % textures.length]);
      sp.anchor.set(0.5);
      sp.x = Math.random() * scene.canvas[0];
      sp.y = 90 + Math.random() * (scene.horizonY - 300);
      sp.scale.set(1.2 + Math.random() * 1.6, 0.9 + Math.random() * 0.8);
      sp.alpha = 0; sp.rank = i / MAX; sp.drift = 0.7 + Math.random() * 0.6;
      this.view.addChild(sp); this.clouds.push(sp);
    }
  }

  update(state, light, dt, animation) {
    const w = state.shown, W = this.scene.canvas[0];
    const vx = windScreenX(w.windDir, this.scene.viewAzimuth) * (4 + w.wind * 1.2) * animation;
    const tint = rgbToHex(light.cloudTint);
    for (const c of this.clouds) {
      // cloud k is shown when cover exceeds its rank, so cover 0.5 shows about half of them
      const target = w.cloud > c.rank ? Math.min(0.9, (w.cloud - c.rank) * 4) : 0;
      c.alpha += (target - c.alpha) * Math.min(1, dt / 4);
      c.visible = c.alpha > 0.01;
      c.x += vx * c.drift * dt;
      if (c.x > W + 500) c.x = -500; else if (c.x < -500) c.x = W + 500;
      c.tint = tint;
    }
    this.deck.alpha = Math.min(0.92, Math.max(0, (w.cloud - 0.55) / 0.45) * 0.92);
    this.deck.visible = this.deck.alpha > 0.01;
    this.deck.tint = tint;
  }
}
