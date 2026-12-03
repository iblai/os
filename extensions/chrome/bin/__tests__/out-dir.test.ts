import { describe, expect, it } from 'vitest';
import { outDirRefusal } from '../out-dir.mjs';

// Tested as a function, never by running the CLI: `--clean` deletes the
// directory, so a test that drove the real build would delete the caller's
// tree the moment the guard regressed instead of reporting it.
describe('outDirRefusal', () => {
  it.each([
    ['the caller itself', '/work/app', '/work/app'],
    ['a parent', '/work', '/work/app'],
    ['the filesystem root', '/', '/work/app'],
  ])('refuses %s', (_what, outDir, cwd) => {
    expect(outDirRefusal(outDir, cwd)).toContain(
      'contains the directory you are in',
    );
  });

  it.each([
    ['a subdirectory', '/work/app/dist', '/work/app'],
    ['a sibling', '/work/other', '/work/app'],
    ['an unrelated tree', '/tmp/build', '/work/app'],
    // Separate roots: path.relative returns an absolute path, which read as
    // "contains you" and refused a perfectly good directory.
    ['another root', 'D:\\builds\\acme', 'C:\\work\\panel'],
  ])('allows %s', (_what, outDir, cwd) => {
    expect(outDirRefusal(outDir, cwd)).toBeNull();
  });
});
