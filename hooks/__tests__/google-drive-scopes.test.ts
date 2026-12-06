import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, sep } from 'node:path';
import { describe, it, expect } from 'vitest';

// Google Drive sign-in must ask for `drive.file` (the files the user picks)
// and never `drive.readonly` (their whole Drive), which is RESTRICTED and
// blocks OAuth verification.
//
// Read every bundle that could run, never a copy in the app's own tree: the
// SDK vendors web-containers inside its published dist as well as depending on
// it, and it was a vendored copy — unreachable by a pnpm patch — that leaked
// `drive.readonly` while a guard against the app's own copy stayed green.
const require = createRequire(import.meta.url);

/** The package directory holding `resolved`, found by its own name, not by
 *  walking up to the first `package.json` — a dual build that drops one into
 *  `dist/cjs` would otherwise silently narrow this to half the bundle. */
function packageRoot(resolved: string, pkg: string): string {
  const marker = join('node_modules', ...pkg.split('/')) + sep;
  const at = resolved.lastIndexOf(marker);
  if (at === -1) throw new Error(`cannot locate ${pkg} in ${resolved}`);
  return resolved.slice(0, at + marker.length - 1);
}

function scriptsUnder(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|mjs|cjs)$/.test(name)) out.push(path);
    }
  };
  walk(root);
  return out;
}

const shellEntry = require.resolve('@iblai/iblai-js/web-containers');
const roots = [
  packageRoot(shellEntry, '@iblai/iblai-js'),
  packageRoot(
    createRequire(shellEntry).resolve('@iblai/web-containers'),
    '@iblai/web-containers',
  ),
];

describe('Google Drive picker scopes', () => {
  const files = roots.flatMap(scriptsUnder);
  const text = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  const scopes = [
    ...new Set(text.match(/auth\/drive[a-zA-Z.]*/g) ?? []),
  ].sort();

  it('reads both the dependency and the copy vendored beside it', () => {
    expect(roots).toHaveLength(2);
    expect(files.length).toBeGreaterThan(1000);
  });

  // A wrong root or a split string otherwise reads exactly like a clean
  // bundle, which is the false green this guard exists to prevent.
  it('finds the Drive scopes it is meant to check', () => {
    expect(scopes.length).toBeGreaterThan(0);
  });

  it('asks for drive.file and nothing else', () => {
    expect(scopes).toStrictEqual(['auth/drive.file']);
  });

  // Turning this on re-issues the token with every scope the user ever
  // granted, which puts `drive.readonly` back without naming it.
  it('never carries previously granted scopes into the token', () => {
    expect(text).not.toMatch(/include_granted_scopes:\s*(true|!0)/);
  });
});
