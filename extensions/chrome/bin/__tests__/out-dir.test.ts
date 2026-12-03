import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { outDirRefusal, zipRefusal } from '../out-dir.mjs';

// Tested as a function, never by running the CLI: `--clean` deletes the
// directory, so a test that drove the real build would delete the caller's
// tree the moment the guard regressed instead of reporting it.
describe('outDirRefusal, on posix', () => {
  it.each([
    ['the caller itself', '/work/app', '/work/app'],
    ['a parent', '/work', '/work/app'],
    ['the filesystem root', '/', '/work/app'],
    // relative() is "..staging" here: outside by a prefix test, inside by a
    // segment one. The only case that tells the two rules apart, and the
    // reason the guard compares segments — a prefix check would delete the
    // directory the caller is standing in.
    ['a parent, from a child named ..staging', '/work', '/work/..staging'],
  ])('refuses %s', (_what, outDir, cwd) => {
    expect(outDirRefusal(outDir, cwd, path.posix)).not.toBeNull();
  });

  it.each([
    ['a subdirectory', '/work/app/dist', '/work/app'],
    ['a sibling', '/work/other', '/work/app'],
    ['an unrelated tree', '/tmp/build', '/work/app'],
  ])('allows %s', (_what, outDir, cwd) => {
    expect(outDirRefusal(outDir, cwd, path.posix)).toBeNull();
  });
});

// The win32 flavour explicitly: a POSIX runner would otherwise treat these as
// plain relative filenames and never exercise the rules they exist for.
describe('outDirRefusal, on win32', () => {
  it('refuses another drive’s root, which relative() calls outside', () => {
    expect(path.win32.relative('D:\\', 'C:\\work\\panel')).toBe(
      'C:\\work\\panel',
    );
    expect(outDirRefusal('D:\\', 'C:\\work\\panel', path.win32)).toContain(
      'filesystem root',
    );
  });

  it('refuses a UNC share root', () => {
    expect(
      outDirRefusal('\\\\server\\share\\', 'C:\\work', path.win32),
    ).not.toBeNull();
  });

  it('allows a real directory on another drive', () => {
    expect(
      outDirRefusal('D:\\builds\\acme', 'C:\\work\\panel', path.win32),
    ).toBeNull();
  });

  it('still refuses the caller and its parent', () => {
    expect(
      outDirRefusal('C:\\work\\panel', 'C:\\work\\panel', path.win32),
    ).not.toBeNull();
    expect(
      outDirRefusal('C:\\work', 'C:\\work\\panel', path.win32),
    ).not.toBeNull();
  });
});

// A zip target is replaced, so a directory there is refused rather than
// removed: deleting it turns a loud EISDIR into a silent erase of whatever the
// caller named — the mistake `--out` made, reintroduced by "fixing" the crash.
describe('zipRefusal', () => {
  it('refuses a directory', () => {
    expect(zipRefusal('/work/builds', true)).toContain('is a directory');
  });

  it('allows a file, or a path with nothing there', () => {
    expect(zipRefusal('/work/acme.zip', false)).toBeNull();
  });
});
