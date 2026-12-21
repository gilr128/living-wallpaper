// Lively Wallpaper hooks. Lively calls these globals; outside Lively nothing calls them.
import { applyProperty } from './properties.js';

export function installLively(config, { onChange, onPause }) {
  const state = { inLively: false, propertyCalls: 0, pauseEvents: 0 };
  window.livelyPropertyListener = (key, value) => {
    state.inLively = true;
    state.propertyCalls++;
    if (applyProperty(config, key, value)) onChange(key);
  };
  window.livelyWallpaperPlaybackChanged = (data) => {
    state.inLively = true;
    state.pauseEvents++;
    try { onPause(!!JSON.parse(data).IsPaused); } catch (e) { /* malformed payload: ignore */ }
  };
  return state;
}
