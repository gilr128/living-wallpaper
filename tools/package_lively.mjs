// Zip dist/ into dist-zip/LivingWallpaper-<version>.zip with LivelyInfo.json at the root.
import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const files = {};
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) walk(p); else files[path.relative('dist', p).split(path.sep).join('/')] = fs.readFileSync(p);
});
walk('dist');
if (!files['LivelyInfo.json']) throw new Error('dist/LivelyInfo.json missing: run the build first');
fs.mkdirSync('dist-zip', { recursive: true });
const out = path.join('dist-zip', `LivingWallpaper-${pkg.version}.zip`);
fs.writeFileSync(out, zipSync(files, { level: 6 }));
console.log(`wrote ${out} (${Math.round(fs.statSync(out).size / 1024)} KB, ${Object.keys(files).length} files)`);
