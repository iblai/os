#!/usr/bin/env node
// Record an app release in README.md + docs/DOWNLOADS.md — but only the
// platforms that actually shipped.
//
// Usage:  gh release view "$TAG" --json assets --jq '.assets[].name' \
//           | node scripts/tauri-record-download.mjs "$TAG"
//
// This used to live in tauri-bump.mjs, which runs BEFORE the build: the links
// were written and tagged first, and the release either followed or did not.
// When notarization and the Windows build broke, app-v0.95.34 .. .36 were
// tagged and linked from the README while no release was ever published, so
// every download button 404'd. Reading the release's real asset list means a
// platform that failed simply does not move: its link keeps pointing at the
// last version a user can actually download.
//
// Takes the asset names on stdin rather than calling the API, so it is pure
// and testable. Prints what it changed; exits non-zero only on a bad argument.
import { readFileSync, writeFileSync } from 'node:fs';

const tag = process.argv[2];
if (!tag || !/^app-v\d+\.\d+\.\d+$/.test(tag)) {
  console.error('tauri-record-download: expected an app-v<x.y.z> tag');
  process.exit(1);
}
const version = tag.slice('app-v'.length);
const RELEASES_BASE = 'https://github.com/iblai/os/releases/download';

const assets = new Set(
  readFileSync(0, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean),
);

/** The asset Tauri produces for each platform, matched by shape so a
 *  productName rename (ibl.ai -> iblai) does not silently stop matching. */
const PLATFORMS = [
  {
    key: 'mac',
    label: 'macOS (Universal)',
    suffix: `_${version}_universal.dmg`,
  },
  { key: 'winX64', label: 'Windows x64', suffix: `_${version}_x64-setup.exe` },
  {
    key: 'winArm64',
    label: 'Windows arm64',
    suffix: `_${version}_arm64-setup.exe`,
  },
];

const shipped = new Map();
for (const p of PLATFORMS) {
  const name = [...assets].find((a) => a.endsWith(p.suffix));
  if (name)
    shipped.set(p.key, {
      ...p,
      url: `${RELEASES_BASE}/${tag}/${encodeURIComponent(name)}`,
    });
}

if (shipped.size === 0) {
  console.log(
    `::warning::${tag} published no installers — docs left unchanged`,
  );
  process.exit(0);
}

const changed = [];

// docs/DOWNLOADS.md — one row per release, newest first, listing only what shipped.
const downloadsUrl = new URL('../docs/DOWNLOADS.md', import.meta.url);
const lines = readFileSync(downloadsUrl, 'utf8').split('\n');
const headerIdx = lines.findIndex(
  (l) =>
    /^\s*\|/.test(l) &&
    /Version/.test(l) &&
    /Date/.test(l) &&
    /Download/.test(l),
);
const sepIdx = headerIdx + 1;
if (headerIdx < 0 || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[sepIdx] ?? '')) {
  console.log(
    '::warning::Downloads table not found in docs/DOWNLOADS.md — row not added',
  );
} else if (lines.some((l) => l.startsWith(`| ${tag} `))) {
  console.log(`${tag} already recorded in docs/DOWNLOADS.md`);
} else {
  const date = new Date().toISOString().slice(0, 10);
  const cells = [...shipped.values()]
    .map((p) => `[${p.label}](${p.url})`)
    .join(' · ');
  lines.splice(sepIdx + 1, 0, `| ${tag} | ${date} | ${cells} |`);
  writeFileSync(downloadsUrl, lines.join('\n'));
  changed.push('docs/DOWNLOADS.md');
}

// README.md — repoint each shipped platform's button. Matched by shape, never
// by productName, so a rename cannot silently skip (which left it stale at
// app-v0.95.8). A platform that did not ship is left exactly as it was.
const readmeUrl = new URL('../README.md', import.meta.url);
const before = readFileSync(readmeUrl, 'utf8');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const product = `[^/"'\\s)]+`;
const patternFor = (tail) =>
  new RegExp(
    `${esc(RELEASES_BASE)}/app-v\\d+\\.\\d+\\.\\d+/${product}_\\d+\\.\\d+\\.\\d+_${tail}`,
    'g',
  );
const TAILS = { mac: 'universal\\.dmg', winX64: 'x64-setup\\.exe' };

let after = before;
for (const [key, tail] of Object.entries(TAILS)) {
  const p = shipped.get(key);
  if (!p) {
    console.log(
      `::notice::${tag} shipped no ${key} installer — its README link is left where it was`,
    );
    continue;
  }
  // Test for a match rather than comparing before/after: a link already at
  // this version replaces to itself, which is success, not a missing link.
  if (!patternFor(tail).test(after)) {
    console.log(
      `::warning::${key} download link not found in README.md — README left stale`,
    );
    continue;
  }
  after = after.replace(patternFor(tail), p.url);
}
if (after !== before) {
  writeFileSync(readmeUrl, after);
  changed.push('README.md');
}

console.log(
  changed.length
    ? `updated ${changed.join(', ')} for ${tag}`
    : `nothing to change for ${tag}`,
);
