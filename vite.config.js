// Build for Lively: one classic script (no ES modules, so it also runs from file://),
// scene assets copied, images also embedded as data URLs, Lively metadata generated.
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { livelyPropertiesJson } from './src/platform/properties.js';

const SCENE_DIR = 'scenes/shire-valley';

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

function livelyPackage() {
  let outDir = 'dist';
  let isBuild = false;
  return {
    name: 'lively-package',
    configResolved(c) { outDir = c.build.outDir; isBuild = c.command === 'build' && !process.env.VITEST; },
    // dev server: serve an empty assets-data.js (the dev server can fetch files directly)
    configureServer(server) {
      server.middlewares.use('/assets-data.js', (req, res) => {
        res.setHeader('Content-Type', 'text/javascript'); res.end('window.__LW_ASSETS = {};');
      });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // classic deferred script instead of type=module: works when Lively loads the page as a file
        return html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, '<script defer src="$1"></script>');
      },
    },
    closeBundle() {
      if (!isBuild) return;                 // vitest also loads this config: never write files then
      const images = walk(path.join(SCENE_DIR, 'assets')).filter((f) => /\.(webp|png|jpg)$/i.test(f));
      const embedded = {};
      for (const f of images) {
        const rel = f.split(path.sep).join('/');
        const dest = path.join(outDir, rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(f, dest);
        const mime = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f).toLowerCase()];
        embedded[rel] = `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`;
      }
      fs.writeFileSync(path.join(outDir, 'assets-data.js'), `window.__LW_ASSETS = ${JSON.stringify(embedded)};\n`);
      fs.copyFileSync('lively/LivelyInfo.json', path.join(outDir, 'LivelyInfo.json'));
      fs.writeFileSync(path.join(outDir, 'LivelyProperties.json'), JSON.stringify(livelyPropertiesJson(), null, 2));
      if (fs.existsSync('lively/thumbnail.jpg')) fs.copyFileSync('lively/thumbnail.jpg', path.join(outDir, 'thumbnail.jpg'));
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: false,
    rollupOptions: {
      output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js' },
    },
  },
  plugins: [livelyPackage()],
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
