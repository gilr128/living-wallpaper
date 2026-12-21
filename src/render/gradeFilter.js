// Full-screen colour grade for the painted scene: tint, exposure, saturation.
// Custom GLSL on WebGL; on WebGPU Pixi's ColorMatrixFilter does the same job.
import { Filter, ColorMatrixFilter } from 'pixi.js';

const vertex = `in vec2 aPosition; out vec2 vTextureCoord;
uniform vec4 uInputSize; uniform vec4 uOutputFrame; uniform vec4 uOutputTexture;
vec4 filterVertexPosition(void){ vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0); }
vec2 filterTextureCoord(void){ return aPosition * (uOutputFrame.zw * uInputSize.zw); }
void main(void){ gl_Position = filterVertexPosition(); vTextureCoord = filterTextureCoord(); }`;

const fragment = `in vec2 vTextureCoord; out vec4 finalColor;
uniform sampler2D uTexture; uniform vec3 uTint; uniform float uExposure; uniform float uSaturation;
void main(void){
  vec4 c = texture(uTexture, vTextureCoord);
  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  vec3 rgb = mix(vec3(l), c.rgb, uSaturation) * uTint * uExposure;
  finalColor = vec4(min(rgb, vec3(c.a)), c.a);
}`;

export function createGradeFilter(rendererName) {
  if (rendererName === 'webgl') {
    const f = Filter.from({
      gl: { vertex, fragment, name: 'lw-grade' },
      resources: {
        gradeUniforms: {
          uTint: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
          uExposure: { value: 1, type: 'f32' },
          uSaturation: { value: 1, type: 'f32' },
        },
      },
    });
    f.setGrade = (tint, exposure, saturation) => {
      const u = f.resources.gradeUniforms.uniforms;
      u.uTint[0] = tint[0]; u.uTint[1] = tint[1]; u.uTint[2] = tint[2];
      u.uExposure = exposure; u.uSaturation = saturation;
    };
    return f;
  }
  const cm = new ColorMatrixFilter();
  cm.setGrade = (tint, e, s) => {
    const r = 0.299 * (1 - s), g = 0.587 * (1 - s), b = 0.114 * (1 - s);
    const row = (k, i) => [(r + (i === 0 ? s : 0)) * k, (g + (i === 1 ? s : 0)) * k, (b + (i === 2 ? s : 0)) * k, 0, 0];
    cm.matrix = [...row(tint[0] * e, 0), ...row(tint[1] * e, 1), ...row(tint[2] * e, 2), 0, 0, 0, 1, 0];
  };
  return cm;
}
