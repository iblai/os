import nodePath from 'node:path';

/**
 * Why `--out <dir>` cannot be used, or null when it can.
 *
 * Its own module, and pure, so the rule can be tested without running it:
 * `--clean` deletes this directory outright, and a test that proved the guard
 * by invoking the CLI would — the moment the guard regressed — delete the
 * caller's tree rather than fail.
 *
 * `path` is injected so the win32 rules can be exercised on a POSIX runner.
 * They are not theoretical: `relative('D:\\', 'C:\\work')` returns an absolute
 * path, because the two have no common root, and reading that as "outside"
 * is what lets `--out D:\ --clean` erase a drive.
 *
 * @param {string} outDir resolved output directory
 * @param {string} cwd the directory the caller ran in
 * @param {typeof nodePath} [path] path flavour, for tests
 * @returns {string | null}
 */
export function outDirRefusal(outDir, cwd, path = nodePath) {
  // A root is its own parent. Checked first and on its own, because the
  // containment test below cannot see it: on another drive or UNC share a root
  // is "outside" the caller by every measure, and still must never be emptied.
  if (path.dirname(outDir) === outDir) {
    return `resolves to ${outDir}, which is a filesystem root. Give it a subdirectory of its own.`;
  }
  const toHere = path.relative(outDir, cwd);
  // By segment, not by prefix: a cwd inside a directory named `..staging`
  // starts with ".." without being outside anything. An absolute result means
  // separate roots, which is outside.
  const outside =
    toHere === '..' ||
    toHere.startsWith(`..${path.sep}`) ||
    path.isAbsolute(toHere);
  if (outside) return null;
  return (
    `resolves to ${outDir}, which contains the directory you are in. ` +
    'Give it a subdirectory of its own.'
  );
}
