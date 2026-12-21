// Single source of truth for user settings.
// The build turns this list into lively/LivelyProperties.json, and the runtime uses
// the same list to map Lively's property callbacks onto the config object.
// Keys must start with a lowercase letter (Lively rule). Lively stores values per monitor.

export const PROPERTIES = [
  { key: 'enabled', type: 'checkbox', text: 'Render on this monitor', value: true,
    apply: (c, v) => { c.enabled = !!v; } },

  { key: 'locationLabel', type: 'label', value: 'Location (sun, moon, real weather)' },
  { key: 'locationName', type: 'textbox', text: 'Place name (display only)', value: 'Jerusalem',
    apply: (c, v) => { c.location.name = String(v || ''); } },
  { key: 'latitude', type: 'textbox', text: 'Latitude (deg, north +)', value: '31.77',
    apply: (c, v) => { const n = parseFloat(v); if (Number.isFinite(n) && Math.abs(n) <= 90) c.location.lat = n; } },
  { key: 'longitude', type: 'textbox', text: 'Longitude (deg, east +)', value: '35.21',
    apply: (c, v) => { const n = parseFloat(v); if (Number.isFinite(n) && Math.abs(n) <= 180) c.location.lon = n; } },

  { key: 'weatherSource', type: 'dropdown', text: 'Weather from', value: 0,
    items: ['My location', 'Alpine weather twin (Grindelwald)'],
    apply: (c, v) => { c.weatherSource = v === 1 ? 'alpine' : 'real'; } },
  { key: 'weatherSync', type: 'checkbox', text: 'Live weather (off = fair weather)', value: true,
    apply: (c, v) => { c.weatherSync = !!v; } },

  { key: 'perfLabel', type: 'label', value: 'Performance' },
  { key: 'fps', type: 'dropdown', text: 'Frame-rate cap', value: 1, items: ['15', '30', '60'],
    apply: (c, v) => { c.fps = [15, 30, 60][v] ?? 30; } },
  { key: 'quality', type: 'dropdown', text: 'Graphics quality', value: 0,
    items: ['High (100%)', 'Medium (75%)', 'Low (50%)'],
    apply: (c, v) => { c.quality = ['high', 'medium', 'low'][v] ?? 'high'; } },
  { key: 'animation', type: 'slider', text: 'Animation intensity (%)', value: 100, min: 0, max: 100, step: 10,
    apply: (c, v) => { c.animation = Math.max(0, Math.min(1, Number(v) / 100)); } },

  { key: 'wildlife', type: 'checkbox', text: 'Farm animals and birds', value: true,
    apply: (c, v) => { c.wildlife = !!v; } },
  { key: 'smoke', type: 'dropdown', text: 'Chimney smoke', value: 0, items: ['When below 15 °C', 'Always', 'Never'],
    apply: (c, v) => { c.smoke = ['auto', 'on', 'off'][v] ?? 'auto'; } },

  { key: 'testLabel', type: 'label', value: 'Testing overrides' },
  { key: 'timeMode', type: 'dropdown', text: 'Time', value: 0,
    items: ['Live clock', 'Fixed hour (slider below)', 'Time-lapse 60x', 'Time-lapse 600x', 'Time-lapse 3600x'],
    apply: (c, v) => {
      c.timeMode = ['live', 'fixed', 'lapse', 'lapse', 'lapse'][v] ?? 'live';
      c.timeSpeed = [1, 1, 60, 600, 3600][v] ?? 1;
    } },
  { key: 'fixedHour', type: 'slider', text: 'Fixed hour', value: 12, min: 0, max: 23.5, step: 0.5,
    apply: (c, v) => { c.fixedHour = Number(v); } },
  { key: 'weatherOverride', type: 'dropdown', text: 'Weather', value: 0,
    items: ['Live', 'Clear', 'Partly cloudy', 'Overcast', 'Rain', 'Heavy rain', 'Snow', 'Fog', 'Thunderstorm'],
    apply: (c, v) => {
      c.weatherOverride = ['live', 'clear', 'partly', 'overcast', 'rain', 'heavyRain', 'snow', 'fog', 'storm'][v] ?? 'live';
    } },
  { key: 'seasonOverride', type: 'dropdown', text: 'Season', value: 0,
    items: ['From date', 'Spring', 'Summer', 'Autumn', 'Winter'],
    apply: (c, v) => { c.seasonOverride = ['auto', 'spring', 'summer', 'autumn', 'winter'][v] ?? 'auto'; } },
  { key: 'snowOverride', type: 'dropdown', text: 'Snow on the ground', value: 0,
    items: ['From weather', 'None', 'Light dusting', 'Full cover'],
    apply: (c, v) => { c.snowOverride = ['auto', 0, 0.35, 1][v] ?? 'auto'; } },
  { key: 'overlay', type: 'checkbox', text: 'Show debug overlay', value: false,
    apply: (c, v) => { c.overlay = !!v; } },
];

/** LivelyProperties.json content (keys without the runtime-only `apply`). */
export function livelyPropertiesJson() {
  const out = {};
  for (const { key, apply, ...rest } of PROPERTIES) {
    out[key] = rest.type === 'label' ? { type: 'label', text: rest.value, value: rest.value } : rest;
  }
  return out;
}

/** Apply one Lively callback to the config. Returns true if the key is known. */
export function applyProperty(config, key, value) {
  const p = PROPERTIES.find((q) => q.key === key);
  if (!p || !p.apply) return false;
  p.apply(config, value);
  return true;
}
