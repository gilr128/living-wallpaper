// Procedural sky behind the painted scene: gradient, stars, sun and moon (with real phase).
import { Container, Sprite, Texture, Graphics } from 'pixi.js';
import { rgbCss } from '../render/lighting.js';

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function glowTexture(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return Texture.from(c);
}

export class SkyLayer {
  constructor(scene) {
    this.scene = scene;
    const [W, H] = scene.canvas;
    this.view = new Container();

    // gradient: a 4x256 canvas stretched over the sky, redrawn only when colours change
    this.gradCanvas = document.createElement('canvas');
    this.gradCanvas.width = 4; this.gradCanvas.height = 256;
    this.gradTex = Texture.from(this.gradCanvas);
    this.gradient = new Sprite(this.gradTex);
    this.gradient.width = W; this.gradient.height = scene.horizonY + 120;
    this.view.addChild(this.gradient);
    this.lastSky = '';

    // stars: fixed random field, faded in at night
    this.stars = new Graphics();
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 220; i++) {
      const r = rnd() < 0.08 ? 2.2 : 1.2;
      this.stars.circle(rnd() * W, rnd() * scene.horizonY, r).fill({ color: 0xffffff, alpha: 0.35 + 0.65 * rnd() });
    }
    this.view.addChild(this.stars);

    this.sun = new Sprite(glowTexture(256, [[0, 'rgba(255,250,235,1)'], [0.12, 'rgba(255,244,220,1)'],
      [0.2, 'rgba(255,230,190,0.45)'], [1, 'rgba(255,220,170,0)']]));
    this.sun.anchor.set(0.5); this.sun.scale.set(1.6);
    this.moonGlow = new Sprite(glowTexture(256, [[0, 'rgba(220,230,255,0.5)'], [1, 'rgba(220,230,255,0)']]));
    this.moonGlow.anchor.set(0.5); this.moonGlow.scale.set(1.2);
    this.moon = new Graphics();
    this.view.addChild(this.sun, this.moonGlow, this.moon);
    this.lastPhase = -1;
  }

  /** Sky position (canvas px) for azimuth/altitude in degrees. */
  skyPos(az, alt) {
    const { canvas: [W], horizonY, viewAzimuth, fovDeg } = this.scene;
    const dx = ((az - viewAzimuth + 540) % 360) - 180;
    const pxPerDeg = (horizonY - 140) / 60;
    return [W / 2 + (dx / fovDeg) * W, horizonY - alt * pxPerDeg];
  }

  drawMoon(phase) {
    // lit shape: outer limb on the lit side + terminator ellipse (k = cos 2*pi*p)
    const r = 34, g = this.moon;
    g.clear();
    g.circle(0, 0, r).fill({ color: 0x8a93a8, alpha: 0.18 });
    const waxing = phase <= 0.5;
    const p = waxing ? phase : 1 - phase;
    const k = Math.cos(2 * Math.PI * p);
    const side = waxing ? 1 : -1;
    const pts = [];
    for (let i = 0; i <= 24; i++) { const t = -Math.PI / 2 + (Math.PI * i) / 24; pts.push(side * r * Math.cos(t), r * Math.sin(t)); }
    for (let i = 24; i >= 0; i--) { const t = -Math.PI / 2 + (Math.PI * i) / 24; pts.push(side * k * r * Math.cos(t), r * Math.sin(t)); }
    if (p > 0.01) g.poly(pts).fill({ color: 0xf2f0e6 });
    this.lastPhase = phase;
  }

  update(state, light) {
    const key = `${light.zenith.map(Math.round)}|${light.horizon.map(Math.round)}`;
    if (key !== this.lastSky) {
      const x = this.gradCanvas.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, rgbCss(light.zenith));
      g.addColorStop(0.85, rgbCss(light.horizon));
      g.addColorStop(1, rgbCss(light.horizon));
      x.fillStyle = g; x.fillRect(0, 0, 4, 256);
      this.gradTex.source.update();
      this.lastSky = key;
    }
    const a = state.astro, cloud = state.shown.cloud;
    this.stars.alpha = light.stars;
    this.stars.visible = light.stars > 0.01;

    const [sx, sy] = this.skyPos(a.sunAz, a.sunAlt);
    this.sun.position.set(sx, sy);
    this.sun.alpha = smoothstep(-3, 1, a.sunAlt) * (1 - 0.85 * cloud);
    this.sun.visible = this.sun.alpha > 0.01;

    const [mx, my] = this.skyPos(a.moonAz, a.moonAlt);
    this.moon.position.set(mx, my); this.moonGlow.position.set(mx, my);
    const ma = smoothstep(-2, 2, a.moonAlt) * (1 - 0.6 * a.daylight) * (1 - 0.9 * cloud);
    this.moon.alpha = ma; this.moonGlow.alpha = ma * (1 - a.daylight) * a.moonFraction;
    this.moon.visible = this.moonGlow.visible = ma > 0.01;
    if (Math.abs(a.moonPhase - this.lastPhase) > 0.002) this.drawMoon(a.moonPhase);
  }
}
