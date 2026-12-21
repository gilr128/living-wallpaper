// The painted scene: image layers from scene.json, colour-graded; emissive layers (windows) added on top.
import { Container, Sprite } from 'pixi.js';
import { loadTexture } from '../render/loader.js';
import { createGradeFilter } from '../render/gradeFilter.js';

export class SceneLayer {
  constructor(scene, assetBase) {
    this.scene = scene;
    this.assetBase = assetBase;
    this.view = new Container();
    this.graded = new Container();       // everything that receives the colour grade
    this.emissive = new Container();     // window light: not graded, added on top
    this.view.addChild(this.graded, this.emissive);
    this.emissiveSprites = [];
  }

  async load(rendererName) {
    for (const layer of this.scene.layers) {
      const tex = await loadTexture(`${this.assetBase}/${layer.file}`);
      const sp = new Sprite(tex);
      sp.width = this.scene.canvas[0]; sp.height = this.scene.canvas[1];
      if (layer.type === 'emissive') {
        sp.blendMode = 'add';
        sp.tint = parseInt(layer.color.slice(1), 16);
        sp.alpha = 0;
        this.emissive.addChild(sp);
        this.emissiveSprites.push(sp);
      } else {
        this.graded.addChild(sp);
      }
    }
    this.grade = createGradeFilter(rendererName);
    this.graded.filters = [this.grade];
  }

  update(state, light) {
    this.grade.setGrade(light.tint, light.exposure, light.saturation);
    for (const sp of this.emissiveSprites) {
      sp.alpha = light.windowGlow * 0.9;
      sp.visible = sp.alpha > 0.01;
    }
  }
}
