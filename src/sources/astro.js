// Sun and moon from SunCalc. Angles out in degrees; azimuth from north, clockwise.
import SunCalc from 'suncalc';

const DEG = 180 / Math.PI;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function computeAstro(date, lat, lon) {
  const sun = SunCalc.getPosition(date, lat, lon);
  const moon = SunCalc.getMoonPosition(date, lat, lon);
  const ill = SunCalc.getMoonIllumination(date);
  const times = SunCalc.getTimes(date, lat, lon);
  const sunAlt = sun.altitude * DEG;
  const moonAlt = moon.altitude * DEG;
  return {
    sunAlt,
    sunAz: (sun.azimuth * DEG + 180 + 360) % 360,     // SunCalc azimuth is from south, westward
    moonAlt,
    moonAz: (moon.azimuth * DEG + 180 + 360) % 360,
    moonPhase: ill.phase,                             // 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter
    moonFraction: ill.fraction,                       // illuminated fraction 0..1
    sunrise: times.sunrise,
    sunset: times.sunset,
    // 0 at night, 1 in daylight; changes across civil twilight (sun between -6 and +6 deg)
    daylight: smoothstep(-6, 6, sunAlt),
    // warm light near the horizon at dawn and dusk
    golden: Math.exp(-((sunAlt - 1.5) ** 2) / 18),
    // 1 deep night (sun below -12 deg, nautical twilight), for stars
    night: 1 - smoothstep(-14, -4, sunAlt),
    moonlight: ill.fraction * smoothstep(-2, 8, moonAlt),
  };
}
