import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it, expect } from 'vitest';

// Google Drive sign-in must ask for `drive.file` (the files the user picks)
// and never `drive.readonly` (their whole Drive), which is RESTRICTED and
// blocks OAuth verification.
//
// Read the bundle that runs, never a copy in the app's own tree. The SDK used
// to vendor its picker inside its published dist, where a pnpm patch could not
// reach, so `drive.readonly` went out while a guard against the app's copy
// stayed green. `@iblai/iblai-js/web-containers` is a re-export shell, so this
// resolves through it to the package that holds the loader.
const require = createRequire(import.meta.url);

function packageRoot(): string {
  const shell = createRequire(
    require.resolve('@iblai/iblai-js/web-containers'),
  );
  let dir = dirname(shell.resolve('@iblai/web-containers'));
  while (!existsSync(join(dir, 'package.json'))) dir = dirname(dir);
  return dir;
}

function bundleOf(root: string): { files: number; text: string } {
  const parts: string[] = [];
  let files = 0;
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|mjs|cjs)$/.test(name)) {
        files += 1;
        parts.push(readFileSync(path, 'utf8'));
      }
    }
  };
  walk(root);
  return { files, text: parts.join('\n') };
}

describe('Google Drive picker scopes', () => {
  const { files, text } = bundleOf(packageRoot());
  const scopes = [
    ...new Set(text.match(/auth\/drive[a-zA-Z.]*/g) ?? []),
  ].sort();

  it('reads the bundle that actually runs', () => {
    expect(files).toBeGreaterThan(100);
  });

  // Without this, a wrong root or a code-split string reads as "no scopes" and
  // every other assertion here passes on an empty match — the false green this
  // guard exists to prevent.
  it('finds the Drive scopes it is meant to check', () => {
    expect(scopes.length).toBeGreaterThan(0);
  });

  it('asks for drive.file and nothing else', () => {
    expect(scopes).toStrictEqual(['auth/drive.file']);
  });
});
