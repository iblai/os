import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { brandAssets, brandDefine, loadBrand } from './brand-build';

// The MV3 service worker, built on its own so it lands as ONE file. The
// manifest names it by path, so the filename cannot be hashed, and a module
// worker that imports a shared chunk would depend on a second file resolving at
// runtime — cheap to avoid, expensive to debug in a packaged extension.
//
// It reads the same hosts as the panel (`apiBases`, `completionsBase`), so it
// needs the same `define`; without it a branded build would ship a worker still
// calling ibl.ai. It does NOT rewrite dist/'s shared files — the panel build
// owns those.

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
    root: PANEL_DIR,
    base: './',
    // public/ is already copied by the panel build; doing it again would just
    // rewrite the same files.
    publicDir: false,
    define: brandDefine(brand.resolved),
    plugins: [
      brandAssets(brand, PANEL_DIR, { assets: false, outDir: OUT_DIR }),
    ],
    build: {
      outDir: OUT_DIR,
      // The panel build runs first and owns emptying dist/.
      emptyOutDir: false,
      target: 'es2022',
      minify: false,
      rolldownOptions: {
        input: 'src/background.ts',
        output: {
          entryFileNames: 'background.js',
          inlineDynamicImports: true,
        },
      },
    },
  };
});
