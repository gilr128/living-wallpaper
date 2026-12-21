// Season weights (sum = 1) from the date, northern hemisphere, with gradual blends.
// Each season peaks mid-season and crossfades over ~6 weeks around the boundaries.

const PEAKS = { spring: 105, summer: 197, autumn: 288, winter: 15 };   // day of year (mid-season)
const ORDER = ['winter', 'spring', 'summer', 'autumn'];

export function dayOfYear(date) {
  const start = Date.UTC(date.getFullYear(), 0, 1);
  return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 864e5) + 1;
}

export function seasonWeights(date, override = 'auto') {
  if (override && override !== 'auto') {
    return Object.fromEntries(ORDER.map((s) => [s, s === override ? 1 : 0]));
  }
  const d = dayOfYear(date);
  const w = {};
  let sum = 0;
  for (const s of ORDER) {
    let dist = Math.abs(d - PEAKS[s]);
    dist = Math.min(dist, 365 - dist);
    // flat top for ~45 days around the peak, then a cosine fade to 0 at 70 days
    const x = Math.min(1, Math.max(0, (dist - 22) / 48));
    w[s] = 0.5 * (1 + Math.cos(Math.PI * x));
    sum += w[s];
  }
  for (const s of ORDER) w[s] /= sum;
  return w;
}
