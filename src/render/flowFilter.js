// Flowing water: the water layer is distorted by two layers of value noise that scroll
// along the flow direction, plus faint moving glints in daylight. WebGL only.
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

const fragment = `in vec2 vTextureCoord; in vec2 vPx; in vec2 vTexel; out vec4 finalColor;
uniform sampler2D uTexture;
uniform float uTime; uniform float uAmp; uniform float uSpeed; uniform vec2 uDir; uniform float uGlint;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
void main(void){
  vec2 px = vPx;
  vec2 p = px / vec2(38.0, 14.0);
  vec2 flow = uDir * uTime * uSpeed;
  float n1 = noise(p - flow * 3.0);
  float n2 = noise(p * 1.9 + 3.1 - flow * 4.7);
  vec2 off = (vec2(n1, n2) - 0.5) * 2.0 * uAmp;
  vec4 c = texture(uTexture, vTextureCoord + off * vTexel);
  float g = smoothstep(0.8, 0.96, noise(p * 2.4 + 7.0 - flow * 6.0));
  c.rgb += g * 0.07 * uGlint * c.a;
  finalColor = c;
}`;

export function createFlowFilter(rendererName, { amp = 2, speed = 0.35, dir = [0.25, 1] } = {}) {
  if (rendererName !== 'webgl') return null;
  const len = Math.hypot(dir[0], dir[1]) || 1;
  const f = Filter.from({
    gl: { vertex, fragment, name: 'lw-flow' },
    resources: {
      flowUniforms: {
        uTime: { value: 0, type: 'f32' },
        uAmp: { value: amp, type: 'f32' },
        uSpeed: { value: speed, type: 'f32' },
        uDir: { value: new Float32Array([dir[0] / len, dir[1] / len]), type: 'vec2<f32>' },
        uGlint: { value: 1, type: 'f32' },
      },
    },
  });
  f.padding = Math.ceil(amp * 2) + 2;
  f.baseAmp = amp;
  f.setFlow = (time, ampScale, glint) => {
    const u = f.resources.flowUniforms.uniforms;
    u.uTime = time; u.uAmp = f.baseAmp * ampScale; u.uGlint = glint;
  };
  return f;
}
