import { relative } from 'node:path';

/**
 * Why `--out <dir>` cannot be used, or null when it can.
 *
 * Its own module, and pure, so the rule can be tested without running it:
 * `--clean` deletes this directory outright, and a test that proved the guard
 * by invoking the CLI would — the moment the guard regressed — delete the
 * caller's tree rather than fail. The check that matters is whether the caller
 * sits inside the target, which catches `.`, `..` and `/` alike; a string
 * prefix test does not, because nothing starts with "//".
 */
export function outDirRefusal(outDir, cwd) {
  const toHere = relative(outDir, cwd);
  if (toHere !== '' && toHere.startsWith('..')) return null;
  return (
    `resolves to ${outDir}, which contains the directory you are in. ` +
    'Give it a subdirectory of its own.'
  );
}
