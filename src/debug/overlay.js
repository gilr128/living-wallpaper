// Debug overlay (setting "Show debug overlay", or ?overlay=1). Refreshes once a second.
import { loadStats } from '../render/loader.js';

const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const hhmm = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export class Overlay {
  constructor() {
    this.el = document.createElement('div');
    Object.assign(this.el.style, {
      position: 'fixed', top: '24px', right: '24px', zIndex: 10, padding: '12px 16px', borderRadius: '8px',
      font: '13px/1.45 Consolas, "Cascadia Mono", monospace', color: '#e8f0e8', background: 'rgba(0,0,0,0.7)',
      whiteSpace: 'pre', pointerEvents: 'none', display: 'none',
    });
    document.body.appendChild(this.el);
  }

  update(ctx) {
    const { config: c, world: s, weather, fps, lively, rendererName, paused } = ctx;
    this.el.style.display = c.overlay ? 'block' : 'none';
    if (!c.overlay) return;
    const a = s.astro, w = s.shown, t = s.target, place = s.weatherPlace;
    const phaseName = ['new', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full', 'waning gibbous',
      'last quarter', 'waning crescent'][Math.round(a.moonPhase * 8) % 8];
    this.el.textContent = [
      'LIVING WALLPAPER  -  M1 (test art)',
      `Scene time  ${s.time.toLocaleString()}   mode ${c.timeMode}${c.timeMode === 'lapse' ? ` x${c.timeSpeed}` : ''}`,
      `Location    ${c.location.name} ${c.location.lat}, ${c.location.lon}`,
      `Sun         alt ${f1(a.sunAlt)} deg, az ${f1(a.sunAz)}   rise ${hhmm(a.sunrise)}  set ${hhmm(a.sunset)}`,
      `Moon        alt ${f1(a.moonAlt)} deg, ${phaseName}, ${Math.round(a.moonFraction * 100)}% lit`,
      `Daylight    ${f1(a.daylight * 100)}%   season ${Object.entries(s.season).filter(([, v]) => v > 0.01).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ')}`,
      `Weather     from ${place.name}: ${weather.status}${c.weatherOverride !== 'live' ? `   OVERRIDE ${c.weatherOverride}` : ''}`,
      `  target    cloud ${Math.round(t.cloud * 100)}%  rain ${f1(t.rain)} mm/h  snow ${f1(t.snow)} cm/h  fog ${Math.round(t.fog * 100)}%  wind ${Math.round(t.wind)} km/h from ${Math.round(t.windDir)}  ${f1(t.tempC)} C`,
      `  shown     cloud ${Math.round(w.cloud * 100)}%  rain ${f1(w.rain)} mm/h  snow ${f1(w.snow)} cm/h  fog ${Math.round(w.fog * 100)}%  wind ${Math.round(w.wind)} km/h`,
      `Ground      snow cover ${Math.round(s.snowCover * 100)}%${c.snowOverride !== 'auto' ? ' (override)' : ''}  wetness ${Math.round(s.wetness * 100)}%   gusts ${Math.round(w.gust)} km/h`,
      `Life        ${ctx.life ? ctx.life.herd.map((a) => `${a.kind} ${a.state}`).join(', ') : ''}   smoke ${ctx.life ? ctx.life.smokeRate.toFixed(1) : 0}/s (${c.smoke})`,
      `Render      ${rendererName}, ${f1(fps)} fps (cap ${c.fps}), quality ${c.quality}${paused ? '  PAUSED' : ''}`,
      `Assets      fetch ${loadStats.A}, img ${loadStats.B}, embedded ${loadStats.C}, failed ${loadStats.failed}`,
      `Lively      ${lively.inLively ? `yes, ${lively.propertyCalls} settings, ${lively.pauseEvents} pause events` : 'not detected (browser)'}`,
      'Keys (browser): L time-lapse  W weather  S season  O overlay',
    ].join('\n');
  }
}
