/**
 * The build's half of the deployment profile: reading one off disk and writing
 * what it implies into `dist/`.
 *
 * Kept out of `src/` deliberately — this is the only file here that touches the
 * filesystem, and `src/brand.ts` has to stay importable by the panel. Both vite
 * configs use it, because the service worker is a separate bundle that reads
 * the same hosts (`apiBases`, `completionsBase`) and would otherwise be built
 * pointing at ibl.ai while the panel pointed at the client.
 */

import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import {
  type BrandProfile,
  type ResolvedBrand,
  cspFor,
  hostPermissionsFor,
  messagesFor,
  parseProfile,
  resolveBrand,
} from './src/brand';

/** The two icon names `public/manifest.json` points at. */
const ICONS = ['icon-32.png', 'icon-128.png'];

export interface LoadedBrand {
  /** null for the ibl.ai build, which is any build run without `IBL_BRAND`. */
  profile: BrandProfile | null;
  resolved: ResolvedBrand;
  /** The file the profile came from, for error messages and the build log. */
  source: string | null;
}

/**
 * Where `IBL_BRAND=acme` and `IBL_BRAND=./acme.json` both land.
 *
 * A bare key is this package's own `brands/<key>.json` — the committed
 * profiles. Anything with a separator or an extension is a path resolved
 * against the CALLER's directory, not this one: installed from npm this package
 * lives under `node_modules`, where a customer has no profile and could not put
 * one.
 */
export function profilePath(dir: string, key: string, cwd: string): string {
  const looksLikePath = key.includes('/') || key.endsWith('.json');
  return looksLikePath ? resolve(cwd, key) : join(dir, 'brands', `${key}.json`);
}

/**
 * Resolve the brand this build is for.
 *
 * `env.VITE_MENTOR_URL` is consulted ONLY when there is no profile: a profile
 * build must be wholly determined by its file, or a `.env.local` left on the
 * machine that runs a client's release would silently retarget their packaged
 * extension.
 */
export function loadBrand(
  dir: string,
  env: Record<string, string | undefined> = {},
  cwd: string = process.cwd(),
): LoadedBrand {
  const key = env.IBL_BRAND?.trim();
  if (!key) {
    return {
      profile: null,
      resolved: resolveBrand(null, { VITE_MENTOR_URL: env.VITE_MENTOR_URL }),
      source: null,
    };
  }
  const source = profilePath(dir, key, cwd);
  if (!existsSync(source)) {
    throw new Error(
      `IBL_BRAND=${key}: no profile at ${source}. A bare key reads ` +
        'brands/<key>.json; pass a path to read one elsewhere.',
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(source, 'utf8'));
  } catch (err) {
    throw new Error(`${source}: not valid JSON — ${(err as Error).message}`);
  }
  const profile = parseProfile(raw, source);
  return { profile, resolved: resolveBrand(profile), source };
}

/**
 * What the panel and the worker compile against. `JSON.stringify` twice over is
 * not a mistake: `define` substitutes source text, so the value has to be a
 * JavaScript expression rather than an object.
 */
export function brandDefine(resolved: ResolvedBrand): Record<string, string> {
  return { __IBL_BRAND__: JSON.stringify(resolved) };
}

/**
 * Write the brand into the built extension.
 *
 * `dir` is this directory, which each vite config resolves from its own
 * `import.meta.url` rather than this module's: under vitest a module's url is
 * the dev server's http one, which `fileURLToPath` refuses.
 *
 * `public/` is copied into `dist/` by Vite's own `vite:prepare-out-dir` in
 * `renderStart` (`order: 'pre'`), so by `writeBundle` the manifest and locales
 * are there and ours to rewrite — and in `--watch` they are re-copied on every
 * rebuild, so this has to run every time too.
 *
 * `assets: false` is the service worker's build, which shares the output
 * directory with the panel's and must not rewrite the same files a second time.
 * `outDir` is where that directory is: a brand builds beside the ibl.ai one
 * rather than over it, so a release can build several without serializing them.
 */
export function brandAssets(
  brand: LoadedBrand,
  dir: string,
  options: { assets?: boolean; outDir?: string } = {},
): Plugin {
  const assets = options.assets ?? true;
  const dist = resolve(dir, options.outDir ?? 'dist');
  return {
    name: 'ibl:brand-assets',
    writeBundle(_output, bundle) {
      if (assets) {
        writeManifest(dist, brand.resolved);
        writeMessages(dist, brand.resolved);
        copyBrandFiles(dir, dist, brand);
      }
      assertBrandCompiledIn(brand, bundle);
    },
  };
}

function writeManifest(dist: string, resolved: ResolvedBrand): void {
  const path = join(dist, 'manifest.json');
  const manifest = JSON.parse(readFileSync(path, 'utf8')) as {
    content_security_policy?: { extension_pages?: string };
    host_permissions?: string[];
  };
  if (!manifest.content_security_policy?.extension_pages) {
    throw new Error(
      `${path}: no content_security_policy.extension_pages to replace — ` +
        'public/manifest.json must declare one, and public/ must be copied ' +
        'before writeBundle.',
    );
  }
  manifest.content_security_policy.extension_pages = cspFor(resolved);
  manifest.host_permissions = hostPermissionsFor(resolved);
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
}

function writeMessages(dist: string, resolved: ResolvedBrand): void {
  const locales = join(dist, '_locales');
  if (!existsSync(locales)) return;
  for (const locale of readdirSync(locales)) {
    const path = join(locales, locale, 'messages.json');
    if (!existsSync(path)) continue;
    const base = JSON.parse(readFileSync(path, 'utf8'));
    const next = messagesFor(base, resolved, locale);
    if (next === base) continue;
    writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`);
  }
}

/** Assets sit beside the profile that names them, wherever that file is. */
function copyBrandFiles(dir: string, dist: string, brand: LoadedBrand): void {
  const { profile, resolved, source } = brand;
  const assetDir = source ? dirname(source) : dir;
  if (profile?.iconsDir) {
    for (const icon of ICONS) {
      const from = resolve(assetDir, profile.iconsDir, icon);
      if (!existsSync(from)) {
        throw new Error(
          `${source}: iconsDir has no ${icon} (${from}). The manifest points at ` +
            `icons/${icon}, so every brand must supply both.`,
        );
      }
      copyFileSync(from, join(dist, 'icons', icon));
    }
  }
  if (profile?.markSvg && resolved.markPath) {
    copyFileSync(
      resolve(assetDir, profile.markSvg),
      join(dist, resolved.markPath),
    );
  }
}

/**
 * Prove the resolved brand reached the bundle.
 *
 * `define` replacing `__IBL_BRAND__` is what carries the hosts into the panel,
 * and a `define` that silently stopped matching would produce an extension
 * whose manifest names the client's host while its code still calls ibl.ai —
 * working well enough to ship and wrong in the only way that matters. Checked
 * only for a profile build: the ibl.ai host is a literal in `brand.ts` anyway,
 * so its presence would prove nothing.
 */
function assertBrandCompiledIn(
  brand: LoadedBrand,
  bundle: Record<string, { type: string; code?: string }>,
): void {
  if (!brand.profile) return;
  const { origin } = new URL(brand.resolved.mentorUrl);
  const found = Object.values(bundle).some(
    (chunk) => chunk.type === 'chunk' && chunk.code?.includes(origin),
  );
  if (!found) {
    throw new Error(
      `${brand.source}: ${origin} is not in the built code — the __IBL_BRAND__ ` +
        'define did not reach it, so the panel would still call ibl.ai.',
    );
  }
}
