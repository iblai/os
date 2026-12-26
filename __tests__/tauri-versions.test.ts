import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// `tauri build` refuses when the npm package and the Rust crate are on
// different major/minor releases: "Found version mismatched Tauri packages".
// That is how app-v0.95.34 through .36 failed — the crate moved to 2.12.5 while
// package.json stayed on 2.11.0, and nothing caught it until the release ran,
// by which point the tag and the README links were already pushed.
//
// `src-tauri/Cargo.toml` asks for `tauri = "2"`, so the crate floats and any
// `cargo update` can move it. This fails here instead of in the release.
const minorOf = (v: string) => v.split('.').slice(0, 2).join('.');

function lockedCrateVersion(): string {
  // Tolerate CRLF: the repo checks out with `core.autocrlf` on Windows and on
  // macOS clones that inherit it, so anchoring on "\n" alone finds nothing.
  const lock = readFileSync('src-tauri/Cargo.lock', 'utf8').replace(/\r/g, '');
  const match = lock.match(/^name = "tauri"\nversion = "([^"]+)"/m);
  if (!match) throw new Error('no `tauri` crate in src-tauri/Cargo.lock');
  return match[1];
}

describe('Tauri npm package and Rust crate', () => {
  const npm = JSON.parse(readFileSync('package.json', 'utf8')).dependencies[
    '@tauri-apps/api'
  ] as string;
  const crate = lockedCrateVersion();

  it('are on the same major.minor, which `tauri build` requires', () => {
    expect(
      minorOf(npm),
      `@tauri-apps/api ${npm} vs tauri crate ${crate}: ` +
        `set "@tauri-apps/api" to ${minorOf(crate)}.x in package.json`,
    ).toBe(minorOf(crate));
  });

  it('pins the npm package exactly, so a range cannot drift into a mismatch', () => {
    expect(npm).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
