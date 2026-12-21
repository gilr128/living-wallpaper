// Runtime configuration. Defaults here; Lively properties and URL parameters override.

export const ALPINE_TWIN = { name: 'Grindelwald', lat: 46.62, lon: 8.04 };

export function createConfig() {
  return {
    enabled: true,
    location: { name: 'Jerusalem', lat: 31.77, lon: 35.21 },
    weatherSource: 'real',          // 'real' | 'alpine'
    weatherSync: true,
    fps: 30,
    quality: 'high',                // 'high' | 'medium' | 'low'
    animation: 1,                   // 0..1
    timeMode: 'live',               // 'live' | 'fixed' | 'lapse'
    timeSpeed: 1,
    fixedHour: 12,
    weatherOverride: 'live',
    seasonOverride: 'auto',
    snowOverride: 'auto',           // 'auto' | number 0..1
    wildlife: true,                 // farm animals and birds
    smoke: 'auto',                  // chimney smoke: 'auto' (below 15 C) | 'on' | 'off'
    overlay: false,
    renderer: 'webgl',
  };
}

export const QUALITY_SCALE = { high: 1, medium: 0.75, low: 0.5 };
export const QUALITY_PARTICLES = { high: 1200, medium: 700, low: 350 };

/** Browser testing: ?fps=60&time=lapse&speed=600&weather=rain&season=winter&overlay=1&hour=6 */
export function applyUrlParams(config, search) {
  const q = new URLSearchParams(search);
  if (q.has('fps')) config.fps = Number(q.get('fps'));
  if (q.has('quality')) config.quality = q.get('quality');
  if (q.has('time')) config.timeMode = q.get('time');
  if (q.has('speed')) config.timeSpeed = Number(q.get('speed'));
  if (q.has('hour')) { config.timeMode = 'fixed'; config.fixedHour = Number(q.get('hour')); }
  if (q.has('weather')) config.weatherOverride = q.get('weather');
  if (q.has('season')) config.seasonOverride = q.get('season');
  if (q.has('snowcover')) config.snowOverride = Number(q.get('snowcover'));
  if (q.has('source')) config.weatherSource = q.get('source');
  if (q.has('wildlife')) config.wildlife = q.get('wildlife') !== '0';
  if (q.has('smoke')) config.smoke = q.get('smoke');
  if (q.has('overlay')) config.overlay = q.get('overlay') !== '0';
  if (q.has('renderer')) config.renderer = q.get('renderer');
  if (q.has('lat')) config.location.lat = Number(q.get('lat'));
  if (q.has('lon')) config.location.lon = Number(q.get('lon'));
  return config;
}

/** Where weather is fetched from (astronomy always uses config.location). */
export function weatherLocation(config) {
  return config.weatherSource === 'alpine' ? ALPINE_TWIN : config.location;
}
