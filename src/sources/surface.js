// Ground state that builds up over time: snow cover and wetness. Pure step function + persistence.
//
// Snow cover (0..1):
//   builds while snow falls at or below +1 C: full cover after ~5 cm of snowfall
//   melts above 0 C: 4% per degree-hour, plus 5% per mm of rain (rain-on-snow melts fast)
// Wetness (0..1):
//   rain wets the ground within ~10 min; dries over ~2 h (faster when warm)
// Rates are tuning values, not physics; change them here only.

export const SNOW_FULL_CM = 5;
export const MELT_PER_DEG_HOUR = 0.04;
export const MELT_PER_MM_RAIN = 0.05;
export const WET_PER_HOUR = 6;
export const DRY_PER_HOUR = 0.5;

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Advance the surface by dtHours of scene time under displayed weather `w`. */
export function stepSurface(s, w, dtHours) {
  let cover = s.snowCover, wet = s.wetness;
  if (w.snow > 0.01 && w.tempC <= 1) cover += (w.snow / SNOW_FULL_CM) * dtHours;
  if (w.tempC > 0) cover -= (MELT_PER_DEG_HOUR * w.tempC + MELT_PER_MM_RAIN * w.rain) * dtHours;
  if (w.rain > 0.1) wet += WET_PER_HOUR * Math.min(1, w.rain / 2) * dtHours;
  else wet -= DRY_PER_HOUR * (1 + Math.max(0, w.tempC) / 20) * dtHours;
  return { snowCover: clamp01(cover), wetness: clamp01(wet) };
}

const KEY = 'lw.surface.v1';

export function loadSurface(storage) {
  try {
    const s = JSON.parse(storage.getItem(KEY) || 'null');
    // older than 3 days: we don't know what happened meanwhile, start clean
    if (s && Date.now() - s.at < 3 * 864e5) return { snowCover: clamp01(s.snowCover), wetness: clamp01(s.wetness) };
  } catch (e) { /* no saved state */ }
  return { snowCover: 0, wetness: 0 };
}

export function saveSurface(storage, s) {
  try { storage.setItem(KEY, JSON.stringify({ ...s, at: Date.now() })); } catch (e) { /* storage full or blocked */ }
}
