import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it, expect } from 'vitest';

// Google Drive sign-in must ask for `drive.file` (the files the user picks)
// and never `drive.readonly` (their whole Drive), which is a RESTRICTED scope
// and blocks OAuth verification.
//
// This asserts against the bundle the app actually loads. The previous guard
// read the app's own patched `google-drive-picker`, which nothing imported:
// web-containers bundled its own unpatched copy, so production really did send
// `drive.readonly drive.file` while this test was green. Reading the shipped
// bundle is the point — a vendored copy, a new loader or a widened scope list
// all have to pass through here.
const require = createRequire(import.meta.url);

function sourcesOf(entry: string): string[] {
  const root = dirname(require.resolve(entry));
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

describe('Google Drive picker scopes', () => {
  const files = sourcesOf('@iblai/iblai-js/web-containers');
  const bundle = files.map((f) => readFileSync(f, 'utf8')).join('\n');

  it('ships a bundle to read', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('never asks for the restricted drive.readonly scope', () => {
    expect(bundle).not.toContain('auth/drive.readonly');
  });

  it('asks for no Drive scope beyond drive.file', () => {
    const scopes = new Set(
      bundle.match(/auth\/drive[a-zA-Z.]*/g) ?? ['auth/drive.file'],
    );
    expect([...scopes].sort()).toStrictEqual(['auth/drive.file']);
  });
});
