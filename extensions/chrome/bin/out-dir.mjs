import { isAbsolute, relative, sep } from 'node:path';

/**
 * Why `--out <dir>` cannot be used, or null when it can.
 *
 * Its own module, and pure, so the rule can be tested without running it:
 * `--clean` deletes this directory outright, and a test that proved the guard
 * by invoking the CLI would — the moment the guard regressed — delete the
 * caller's tree rather than fail. The check that matters is whether the caller
 * sits inside the target, which catches `.`, `..` and `/` alike; a string
 * prefix test does not, because nothing starts with "//".
 *
 * @param {string} outDir resolved output directory
 * @param {string} cwd the directory the caller ran in
 * @returns {string | null}
 */
export function outDirRefusal(outDir, cwd) {
  const toHere = relative(outDir, cwd);
  // By segment, not by prefix: a cwd inside a directory named `..staging`
  // starts with ".." without being outside anything. An absolute result means
  // separate roots (another Windows drive, a UNC share), which is as outside
  // as it gets — the `.`, `..` and `/` cases this guards always stay relative.
  const outside =
    toHere === '..' || toHere.startsWith(`..${sep}`) || isAbsolute(toHere);
  if (outside) return null;
  return (
    `resolves to ${outDir}, which contains the directory you are in. ` +
    'Give it a subdirectory of its own.'
  );
}
