import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { brandAssets, brandDefine, loadBrand } from './brand-build';

// The panel is a packaged MV3 page, so `vite dev` cannot serve it: the only
// modes are `pnpm ext:build` and `pnpm ext:watch`. Everything under public/
// (manifest, icons, the vendored <agent-ai> bundle, locales) is copied
// verbatim; panel.html is the single entry and lands at the dist root, which is
// what the manifest's side_panel.default_path expects.
//
// "Verbatim" is why the manifest cannot read a profile itself, and why
// `brandAssets` rewrites its CSP, host permissions and locale strings after the
// copy. `IBL_BRAND=<key>` picks the profile (brands/<key>.json); without one
// this is the ibl.ai build, which is what CI publishes.
//
// The service worker is a SEPARATE build (vite.worker.config.ts) so it comes
// out as one self-contained file. Built together, rolldown hoists what the two
// entries share into a chunk the worker would have to import at runtime.

const PANEL_DIR = fileURLToPath(new URL('.', import.meta.url));
// `IBL_OUT_DIR` lets a brand build beside the ibl.ai one instead of over it.
const OUT_DIR = process.env.IBL_OUT_DIR || 'dist';

// `loadEnv` rather than `process.env`: vite puts .env/.env.local on the
// resolved config, never on the process, so reading the process alone silently
// ignored the VITE_MENTOR_URL dev loop that .env.example documents.
export default defineConfig(({ mode }) => {
  const brand = loadBrand(PANEL_DIR, {
    ...process.env,
    ...loadEnv(mode, PANEL_DIR, 'VITE_'),
  });
  return {
    // `pnpm ext:build` runs from the repo root; without an explicit root Vite
    // would look for panel.html and public/ there.
    root: PANEL_DIR,
    base: './',
    define: brandDefine(brand.resolved),
    plugins: [react(), brandAssets(brand, PANEL_DIR, { outDir: OUT_DIR })],
    build: {
      outDir: OUT_DIR,
      emptyOutDir: true,
      // Readable output: the zip is what Web Store reviewers read, and the
      // injected page functions are serialized from this exact source.
      minify: false,
      modulePreload: { polyfill: false },
      rolldownOptions: { input: 'panel.html' },
    },
  };
});
