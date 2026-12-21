// World state -> colours and light levels. Pure functions: no Pixi here, so it is unit-testable.

const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Sky gradient keyframes by sun altitude (deg): [alt, zenith RGB, horizon RGB]
const SKY = [
  [-18, [8, 12, 30], [18, 26, 52]],
  [-10, [14, 22, 55], [42, 48, 88]],
  [-4, [36, 52, 108], [200, 118, 96]],
  [0, [62, 96, 166], [244, 168, 118]],
  [6, [82, 132, 206], [226, 204, 178]],
  [20, [76, 136, 216], [186, 212, 238]],
  [90, [60, 120, 210], [176, 206, 236]],
];

function skyAt(alt) {
  if (alt <= SKY[0][0]) return [SKY[0][1], SKY[0][2]];
  for (let i = 1; i < SKY.length; i++) {
    if (alt <= SKY[i][0]) {
      const [a0, z0, h0] = SKY[i - 1], [a1, z1, h1] = SKY[i];
      const t = (alt - a0) / (a1 - a0);
      return [mix3(z0, z1, t), mix3(h0, h1, t)];
    }
  }
  return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
}

/**
 * @param {object} astro  from computeAstro
 * @param {object} w      displayed weather (cloud, rain, snow, fog, storm 0..1 / mm/h)
 * @param {number} flash  lightning flash 0..1
 * @param {object} surface  { wetness 0..1 }
 */
export function computeLighting(astro, w, flash = 0, surface = { wetness: 0 }) {
  const d = astro.daylight, g = astro.golden * d, m = astro.moonlight;
  const cloud = clamp01(w.cloud), storm = clamp01(w.storm), fog = clamp01(w.fog);
  const precip = clamp01(w.rain / 6 + w.snow / 2);

  // --- sky ---
  let [zenith, horizon] = skyAt(astro.sunAlt);
  const grey = Math.max(0.06, 0.12 + 0.62 * d);                // overcast brightness follows daylight
  const overcastZ = [150 * grey, 156 * grey, 166 * grey], overcastH = [178 * grey, 182 * grey, 188 * grey];
  const oc = Math.pow(cloud, 1.4) * 0.85 + precip * 0.1;
  zenith = mix3(zenith, overcastZ, clamp01(oc));
  horizon = mix3(horizon, overcastH, clamp01(oc * 0.9 + fog * 0.4));
  const stormDark = 1 - 0.45 * storm;
  zenith = zenith.map((c) => c * stormDark + 120 * flash);
  horizon = horizon.map((c) => c * stormDark + 120 * flash);

  // --- terrain grade ---
  let exposure = lerp(0.17 + 0.13 * m, 1.0, d);
  exposure *= 1 - 0.22 * cloud * d;
  exposure *= 1 - 0.25 * storm - 0.1 * precip;
  exposure = Math.min(1.6, exposure + 0.55 * flash);            // capped: flashes must not glare
  let tint = [1, 1, 1];
  tint = mix3(tint, [0.62, 0.72, 1.0], 1 - d);                   // night: cool moonlight
  tint = mix3(tint, [1.08, 0.86, 0.72], g * 0.8 * (1 - cloud));  // dawn and dusk: warm
  tint = mix3(tint, [0.96, 0.98, 1.03], cloud * 0.6 * d);        // overcast: slightly cool and flat
  // wet ground and foliage look darker and richer
  const wet = clamp01(surface.wetness);
  exposure *= 1 - 0.08 * wet;
  const saturation = lerp(0.35, 1.0, d) * (1 - 0.25 * cloud) * (1 - 0.15 * fog) * (1 + 0.12 * wet);

  // clouds and fog take the colour of the light
  const cloudTint = mix3(mix3([255, 255, 255], horizon, 0.35), zenith, 0.25).map((c) => Math.min(255, c * 1.15));

  return {
    zenith, horizon, tint, exposure, saturation, cloudTint,
    stars: astro.night * (1 - cloud) * (1 - fog),
    windowGlow: 1 - smoothstep(-4, 3, astro.sunAlt),             // windows light up through dusk
  };
}

export const rgbToHex = (c) => (Math.round(clamp01(c[0] / 255) * 255) << 16)
  | (Math.round(clamp01(c[1] / 255) * 255) << 8) | Math.round(clamp01(c[2] / 255) * 255);
export const rgbCss = (c) => `rgb(${c.map((v) => Math.round(Math.min(255, Math.max(0, v)))).join(',')})`;

/** Screen-x component (-1..1) of the wind, for a view looking toward viewAz. */
export function windScreenX(windDirFrom, viewAz) {
  const toward = windDirFrom + 180;
  const right = viewAz + 90;
  return Math.cos(((toward - right) * Math.PI) / 180);
}
