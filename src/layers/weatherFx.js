// Rain, snow, fog and lightning. Particle pools sized by the quality setting;
// the number of active particles follows intensity, so light rain is cheap.
import { Container, Sprite, Texture, Graphics, ParticleContainer, Particle } from 'pixi.js';
import { windScreenX, rgbToHex } from '../render/lighting.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export class WeatherFxLayer {
  constructor(scene, renderer, poolSize) {
    this.scene = scene;
    this.view = new Container();
    const [W, H] = scene.canvas;

    const fogC = document.createElement('canvas'); fogC.width = 4; fogC.height = 128;
    const fx = fogC.getContext('2d'); const fg = fx.createLinearGradient(0, 0, 0, 128);
    fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(0.45, 'rgba(255,255,255,0.55)'); fg.addColorStop(1, 'rgba(255,255,255,0.85)');
    fx.fillStyle = fg; fx.fillRect(0, 0, 4, 128);
    this.fog = new Sprite(Texture.from(fogC));
    this.fog.width = W; this.fog.y = scene.horizonY - 420; this.fog.height = H - this.fog.y;
    this.fog.alpha = 0;

    const rainTex = renderer.generateTexture(new Graphics().rect(0, 0, 2, 38).fill({ color: 0xd8e4f4, alpha: 0.55 }));
    const snowTex = renderer.generateTexture(new Graphics().circle(4, 4, 4).fill({ color: 0xffffff, alpha: 0.9 }));
    this.rain = new ParticleContainer({ dynamicProperties: { position: true, color: true } });
    this.snow = new ParticleContainer({ dynamicProperties: { position: true, color: true } });
    this.rainP = []; this.snowP = [];
    for (let i = 0; i < poolSize; i++) {
      const r = new Particle({ texture: rainTex, x: Math.random() * W, y: Math.random() * H, alpha: 0 });
      r.vy = 1500 + Math.random() * 500; r.rank = Math.random();
      this.rain.addParticle(r); this.rainP.push(r);
      const s = new Particle({ texture: snowTex, x: Math.random() * W, y: Math.random() * H, alpha: 0 });
      s.vy = 70 + Math.random() * 90; s.ph = Math.random() * 6.28; s.rank = Math.random();
      const sc = 0.5 + Math.random() * 0.9; s.scaleX = s.scaleY = sc;
      this.snow.addParticle(s); this.snowP.push(s);
    }
    this.view.addChild(this.fog, this.rain, this.snow);
    this.flash = 0;
    this.nextFlash = 5;
  }

  /** Returns the current lightning flash level (0..1) for the lighting. */
  update(state, light, dt, animation, t) {
    const w = state.shown, [W, H] = this.scene.canvas;
    const wx = windScreenX(w.windDir, this.scene.viewAzimuth) * w.wind;

    // rain: share of the pool active ~ intensity (8 mm/h = all)
    const rainShare = clamp01(w.rain / 8) * animation, rainVis = w.rain > 0.05;
    this.rain.visible = rainVis;
    if (rainVis) {
      for (const p of this.rainP) {
        p.alpha = p.rank < rainShare ? 0.6 : 0;
        p.y += p.vy * dt; p.x += wx * 9 * dt;
        if (p.y > H) { p.y = -40; p.x = Math.random() * W; }
        if (p.x > W) p.x -= W; else if (p.x < 0) p.x += W;
      }
    }
    // snow: 2 cm/h = all
    const snowShare = clamp01(w.snow / 2) * animation, snowVis = w.snow > 0.02;
    this.snow.visible = snowVis;
    if (snowVis) {
      for (const p of this.snowP) {
        p.alpha = p.rank < snowShare ? 0.9 : 0;
        p.y += p.vy * dt;
        p.x += (wx * 3 + Math.sin(t * 0.8 + p.ph) * 25) * dt;
        if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
        if (p.x > W) p.x -= W; else if (p.x < 0) p.x += W;
      }
    }
    // fog
    this.fog.alpha = clamp01(w.fog) * 0.8;
    this.fog.visible = this.fog.alpha > 0.01;
    this.fog.tint = rgbToHex(light.cloudTint);

    // lightning: double flash at random intervals while stormy
    this.flash = Math.max(0, this.flash - dt * 4);
    if (w.storm > 0.5 && animation > 0) {
      this.nextFlash -= dt;
      if (this.nextFlash <= 0) {
        this.flash = 0.6 + Math.random() * 0.4;
        this.second = 0.15;
        this.nextFlash = 8 + Math.random() * 20;
      }
      if (this.second > 0) { this.second -= dt; if (this.second <= 0) this.flash = Math.max(this.flash, 0.5); }
    }
    return this.flash * w.storm;
  }
}
