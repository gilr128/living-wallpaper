// Texture loading with three routes, because Lively may host the page as a local file:
//   A  Pixi Assets.load (fetch)            - works on http(s) and in the dev server
//   B  <img>, if the browser does not mark it cross-origin
//   C  data URL embedded at build time      - works anywhere (window.__LW_ASSETS, assets-data.js)
import { Assets, Texture } from 'pixi.js';

export const loadStats = { A: 0, B: 0, C: 0, failed: 0, errors: [] };

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('img failed'));
    img.src = src;
  });
}

function tainted(img) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1);
    return false;
  } catch (e) { return true; }
}

/** @param {string} path relative to the build root, e.g. 'scenes/shire-valley/assets/test/terrain.webp' */
export async function loadTexture(path) {
  const embedded = (typeof window !== 'undefined' && window.__LW_ASSETS) || {};
  const fileHost = location.protocol === 'file:';
  if (!fileHost) {
    try { const t = await Assets.load(path); loadStats.A++; return t; } catch (e) { loadStats.errors.push(`A ${path}: ${e.message}`); }
    try {
      const img = await loadImg(path);
      if (!tainted(img)) { loadStats.B++; return Texture.from(img); }
    } catch (e) { /* next route */ }
  }
  if (embedded[path]) {
    try { const img = await loadImg(embedded[path]); loadStats.C++; return Texture.from(img); } catch (e) { /* fail */ }
  }
  loadStats.failed++;
  loadStats.errors.push(`no route worked for ${path}`);
  return Texture.WHITE;
}
