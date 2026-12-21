// The painted scene, from scene.json. Layer types:
//   image (default)  static painted layer, colour-graded
//   sway             vegetation moved by the wind (pinned at the bottom), colour-graded
//   snow             snow overlay; stage 'light' or 'full', faded in by the snow-cover value
//   flow             water: distorted by scrolling noise along `dir`, glints in daylight
//   slot             an empty container where code-driven layers go (e.g. animals and smoke)
//   emissive         window light: added on top, not graded
import { Container, Sprite } from 'pixi.js';
import { loadTexture } from '../render/loader.js';
import { createGradeFilter } from '../render/gradeFilter.js';
import { createSwayFilter } from '../render/swayFilter.js';
import { createFlowFilter } from '../render/flowFilter.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export class SceneLayer {
  constructor(scene, assetBase) {
    this.scene = scene;
    this.assetBase = assetBase;
    this.view = new Container();
    this.graded = new Container();
    this.emissive = new Container();
    this.view.addChild(this.graded, this.emissive);
    this.sway = []; this.snow = []; this.lights = []; this.flow = []; this.slots = {};
  }

  async load(rendererName) {
    for (const layer of this.scene.layers) {
      if (layer.type === 'slot') {
        const slot = new Container();
        this.graded.addChild(slot);
        this.slots[layer.id] = slot;
        continue;
      }
      const sp = new Sprite(await loadTexture(`${this.assetBase}/${layer.file}`));
      // full-canvas layers are stretched to the canvas; cropped layers sit at their x, y offset
      if (layer.x !== undefined) sp.position.set(layer.x, layer.y);
      else { sp.width = this.scene.canvas[0]; sp.height = this.scene.canvas[1]; }
      const type = layer.type || 'image';
      if (type === 'emissive') {
        sp.blendMode = 'add'; sp.tint = parseInt(layer.color.slice(1), 16); sp.alpha = 0;
        this.emissive.addChild(sp); this.lights.push(sp);
        continue;
      }
      this.graded.addChild(sp);
      if (type === 'sway') {
        const f = createSwayFilter(rendererName, layer);
        if (f) { sp.filters = [f]; this.sway.push({ sp, f, layer }); }
      } else if (type === 'flow') {
        const f = createFlowFilter(rendererName, layer);
        if (f) { sp.filters = [f]; this.flow.push(f); }
      } else if (type === 'snow') {
        sp.alpha = 0; sp.visible = false;
        this.snow.push({ sp, layer });
      }
    }
    this.grade = createGradeFilter(rendererName);
    this.graded.filters = [this.grade];
  }

  update(state, light, t, animation, dt = 0) {
    this.flowTime = (this.flowTime || 0) + dt * animation;
    this.grade.setGrade(light.tint, light.exposure, light.saturation);
    for (const sp of this.lights) { sp.alpha = light.windowGlow * 0.9; sp.visible = sp.alpha > 0.01; }

    const cover = state.snowCover;
    for (const { sp, layer } of this.snow) {
      sp.alpha = layer.stage === 'light' ? clamp01(cover / 0.35) : clamp01((cover - 0.3) / 0.7);
      sp.visible = sp.alpha > 0.01;
    }

    // wind: steady part + slow gusts between wind and gust speed
    const w = state.shown;
    const gustiness = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1.3);
    const speed = w.wind + gustiness * Math.max(0, w.gust - w.wind);   // km/h
    for (const f of this.flow) f.setFlow(this.flowTime, 1, state.astro.daylight * (1 - 0.7 * w.cloud));
    for (const { sp, f, layer } of this.sway) {
      let amp = layer.amp * (0.25 + speed / 20);
      if (layer.snowDamp) {
        amp *= 1 - cover;                                              // snow-laden grass barely moves
        sp.alpha = 1 - cover;                                          // and the snow layer below shows through
        sp.visible = sp.alpha > 0.01;
      }
      amp = Math.min(layer.amp * 4, amp) * animation;
      f.setSway(t, amp);
    }
  }
}
