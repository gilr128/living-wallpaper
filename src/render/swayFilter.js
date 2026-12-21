// Wind sway for vegetation layers: a horizontal wave whose amplitude grows from the pinned
// bottom edge (roots, ground) to the top (canopy, grass tips). WebGL only; on WebGPU layers stay still.
import { Filter } from 'pixi.js';

const vertex = `in vec2 aPosition; out vec2 vTextureCoord; out vec2 vPx; out vec2 vTexel; out float vNy;
uniform vec4 uInputSize; uniform vec4 uOutputFrame; uniform vec4 uOutputTexture;
vec4 filterVertexPosition(void){ vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0); }
vec2 filterTextureCoord(void){ return aPosition * (uOutputFrame.zw * uInputSize.zw); }
// pixel position, texel size and 0..1 height are computed here, so the fragment shader does not
// redeclare uInputSize (a precision mismatch between the stages makes the program fail to link)
void main(void){ gl_Position = filterVertexPosition(); vTextureCoord = filterTextureCoord();
  vPx = aPosition * uOutputFrame.zw; vTexel = uInputSize.zw; vNy = aPosition.y; }`;

const fragment = `in vec2 vTextureCoord; in vec2 vPx; in vec2 vTexel; in float vNy; out vec4 finalColor;
uniform sampler2D uTexture;
uniform float uTime; uniform float uAmp; uniform float uFreq; uniform float uWave; uniform float uPin;
void main(void){
  vec2 px = vPx;                                         // pixel position inside the filtered area
  float ny = clamp(vNy, 0.0, 1.0);                       // 0 top .. 1 bottom
  float weight = mix(1.0, pow(1.0 - ny, 1.5), uPin);    // uPin 1: pinned at the bottom (trees); 0: even (a field of grass)
  float s = sin(uTime * uFreq + px.x * uWave) + 0.35 * sin(uTime * uFreq * 2.3 + px.x * uWave * 2.7 + 1.7);
  float offset = uAmp * weight * s;
  finalColor = texture(uTexture, vTextureCoord - vec2(offset * vTexel.x, 0.0));
}`;

export function createSwayFilter(rendererName, { freq = 1, wave = 0.01, pin = 'bottom' } = {}) {
  if (rendererName !== 'webgl') return null;
  const f = Filter.from({
    gl: { vertex, fragment, name: 'lw-sway' },
    resources: {
      swayUniforms: {
        uTime: { value: 0, type: 'f32' },
        uAmp: { value: 0, type: 'f32' },
        uFreq: { value: freq, type: 'f32' },
        uWave: { value: wave, type: 'f32' },
        uPin: { value: pin === 'bottom' ? 1 : 0, type: 'f32' },
      },
    },
  });
  f.padding = 8;
  f.setSway = (time, ampPx) => {
    const u = f.resources.swayUniforms.uniforms;
    u.uTime = time; u.uAmp = ampPx;
  };
  return f;
}
