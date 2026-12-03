#!/usr/bin/env node

/**
 * Build the side panel for one deployment.
 *
 * The single front door for both kinds of build: ibl.ai's release runs it with
 * no profile, a client's with theirs. Two front doors would be two builds to
 * keep in step, and the one that is not exercised daily is the one that breaks.
 *
 * Deliberately thin — argument parsing and two `vite build` calls. Everything
 * it decides lives in ../brand-build.ts, which the vite configs load and the
 * unit tests cover; this file has no behaviour worth testing apart from the
 * builds it runs, which `bin/__tests__` runs for real.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { outDirRefusal, zipRefusal } from './out-dir.mjs';

const PANEL_DIR = dirname(dirname(fileURLToPath(import.meta.url)));

const USAGE = `ibl-panel build [options]

  -p, --profile <path>  your deployment profile (JSON). Omit to build the
                        ibl.ai extension.
  -o, --out <dir>       output directory (default: ./dist)
      --zip <file>      also package the build as this zip
      --clean           remove the output directory first
  -h, --help

Examples
  ibl-panel build --profile ./my-app.json --zip my-app.zip
  ibl-panel build --profile ./my-app.json --out ./my-app

Paths are relative to the directory you run this in, including the icons and
logo the profile names. A profile build ignores any .env.local: it is
determined only by its file. The profile's fields are in this package's
README.`;

/** @param {string[]} argv */
function parse(argv) {
  const options = {
    profile: '',
    out: 'dist',
    zip: '',
    clean: false,
    help: false,
  };
  const rest = [...argv];
  // `build` is the only verb; accepting it keeps room for others without
  // changing how anyone already invokes this.
  if (rest[0] === 'build') rest.shift();
  while (rest.length) {
    const arg = rest.shift();
    const value = () => {
      const next = rest.shift();
      if (next === undefined) throw new Error(`${arg} needs a value`);
      return next;
    };
    switch (arg) {
      case '-p':
      case '--profile':
        options.profile = value();
        break;
      case '-o':
      case '--out':
        options.out = value();
        break;
      case '--zip':
        options.zip = value();
        break;
      case '--clean':
        options.clean = true;
        break;
      case '-h':
      case '--help':
        options.help = true;
        break;
      default:
        throw new Error(`unknown option ${arg}\n\n${USAGE}`);
    }
  }
  return options;
}

/**
 * Vite's own API rather than its binary: `vite/bin/vite.js` is not a declared
 * export of the package, so resolving it throws on any modern Node. The configs
 * read `IBL_BRAND` and `IBL_OUT_DIR` from the environment when vite loads them,
 * which is per call, so setting them on `process.env` first is enough.
 */
/** @param {string} config */
async function viteBuild(config) {
  try {
    // Imported here, not at the top: vite's graph costs seconds to load, and
    // `--help` or a bad argument should not pay for a build that never runs.
    // Inside the try, because by now --clean has emptied the output directory
    // and a load failure should read as this CLI's one line, not a stack.
    const { build } = await import('vite');
    await build({ configFile: resolve(PANEL_DIR, config) });
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

/**
 * True only for a directory; any error (ENOTDIR, EACCES, ENOENT) is not one.
 * @param {string} path
 */
function isDirectory(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * @param {string} outDir
 * @param {string} target
 */
function zip(outDir, target) {
  rmSync(target, { force: true });
  const { status, error } = spawnSync('zip', ['-r', target, '.'], {
    cwd: outDir,
    stdio: 'inherit',
  });
  if (error || status !== 0) {
    console.error(
      `could not package ${outDir}: ${error?.message ?? `zip exited ${status}`}`,
    );
    process.exit(1);
  }
  console.log(`packaged ${target}`);
}

let options;
try {
  options = parse(process.argv.slice(2));
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(2);
}

if (options.help) {
  console.log(USAGE);
  process.exit(0);
}

// Relative to the caller, never to this package: installed from npm it lives
// under node_modules, which is no place to write a build.
const outDir = resolve(process.cwd(), options.out);
const refusal = outDirRefusal(outDir, process.cwd());
if (refusal) {
  console.error(`--out ${JSON.stringify(options.out)} ${refusal}`);
  process.exit(2);
}

// Decided here, not in zip(): it is knowable before anything is built, and
// --clean below would otherwise empty the output directory first and leave no
// archive to show for it.
const zipTarget = options.zip ? resolve(process.cwd(), options.zip) : '';
if (zipTarget) {
  const zipWhy = zipRefusal(zipTarget, isDirectory(zipTarget));
  if (zipWhy) {
    console.error(`--zip ${JSON.stringify(options.zip)} ${zipWhy}`);
    process.exit(2);
  }
}
if (options.clean && existsSync(outDir)) {
  rmSync(outDir, { recursive: true, force: true });
}

// --profile wins, then an inherited IBL_BRAND (which `ext:watch` also reads),
// then the ibl.ai build. Set explicitly either way, so one build cannot pick up
// the previous one's profile.
const profile = options.profile || process.env.IBL_BRAND || '';
process.env.IBL_BRAND = profile;
process.env.IBL_OUT_DIR = outDir;

console.log(`building ${profile || 'the ibl.ai panel'} into ${outDir}`);
// The panel first: it owns emptying the output directory and copying public/.
await viteBuild('vite.config.ts');
await viteBuild('vite.worker.config.ts');

if (zipTarget) zip(outDir, zipTarget);
