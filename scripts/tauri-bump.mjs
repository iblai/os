#!/usr/bin/env node
// Bump the independent macOS/Tauri app version.
//
// Usage: node scripts/tauri-bump.mjs [patch|minor|major]   (default: patch)
//
// The Tauri app version lives in src-tauri/tauri.conf.json and is versioned
// separately from the web app (package.json). CI (tauri-autoversion.yml) runs
// this on every src-tauri change merged to main, then commits + tags app-v<X>.
//
// It bumps tauri.conf.json's version (regex, preserving the file's style) and
// prints the new version to stdout so the workflow can tag app-v<version>.
//
// It deliberately does NOT touch README.md or docs/DOWNLOADS.md. This runs
// before anything is built, so writing the links here claimed downloads that
// might never exist — and when notarization and the Windows build broke,
// app-v0.95.34 .. .36 were tagged and linked while no release was published,
// leaving every download button 404ing. The links are written after a release
// publishes, from its real asset list, by tauri-record-download.mjs.
import { readFileSync, writeFileSync } from 'node:fs';

const level = process.argv[2] ?? 'patch';
if (!['patch', 'minor', 'major'].includes(level)) {
  console.error(`tauri-bump: invalid level "${level}" (patch|minor|major)`);
  process.exit(1);
}

// Canonical GitHub repo that hosts the Releases (the repo moved to iblai/os).
const RELEASES_BASE = 'https://github.com/iblai/os/releases/download';

const confUrl = new URL('../src-tauri/tauri.conf.json', import.meta.url);
const conf = readFileSync(confUrl, 'utf8');

const cur = conf.match(/"version":\s*"(\d+)\.(\d+)\.(\d+)"/);
if (!cur) {
  console.error('tauri-bump: no semver "version" in tauri.conf.json');
  process.exit(1);
}
let [major, minor, patch] = [Number(cur[1]), Number(cur[2]), Number(cur[3])];
if (level === 'major') [major, minor, patch] = [major + 1, 0, 0];
else if (level === 'minor') [minor, patch] = [minor + 1, 0];
else patch += 1;
const version = `${major}.${minor}.${patch}`;

// 1) tauri.conf.json — replace only the first top-level version, preserve style.
writeFileSync(
  confUrl,
  conf.replace(/("version":\s*")\d+\.\d+\.\d+(")/, `$1${version}$2`),
);

console.log(version);
