import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// The CLI is the one front door for both kinds of build, so it is tested by
// running it — the thing a client runs, not a stand-in for it. The unit tests
// for what it decides are in src/__tests__/brand-build.test.ts.
const PANEL_DIR = resolve(__dirname, '..', '..');
const CLI = join(PANEL_DIR, 'bin', 'ibl-panel.mjs');
const OUT = 'dist-cli-test';
const outDir = join(PANEL_DIR, OUT);

// cwd is part of the contract: --out, --zip and --profile paths all resolve
// against the directory the customer runs this in.
const run = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    cwd: PANEL_DIR,
  });

afterAll(() => rmSync(outDir, { recursive: true, force: true }));

describe('the arguments', () => {
  it('prints what it takes', () => {
    const { status, stdout } = run('--help');
    expect(status).toBe(0);
    expect(stdout).toContain('--profile');
    expect(stdout).toContain("package's\nREADME");
  }, 30_000);

  it('refuses an option it does not know, and says so', () => {
    const { status, stderr } = run('build', '--brand', 'acme');
    expect(status).toBe(2);
    expect(stderr).toContain('unknown option --brand');
  }, 30_000);

  it('refuses an option with no value', () => {
    const { status, stderr } = run('build', '--profile');
    expect(status).toBe(2);
    expect(stderr).toContain('--profile needs a value');
  }, 30_000);

  it('fails with the profile it could not find', () => {
    const { status, stderr, stdout } = run('build', '--profile', 'nope');
    expect(status).toBe(1);
    expect(`${stdout}${stderr}`).toContain('no profile at');
    // Loads the vite config to resolve the profile, unlike the cases above.
  }, 60_000);
});

// A shape pin, like the repo's other load-bearing-line tests: by the time the
// build runs, `--clean` has emptied the output directory, so a vite that fails
// to load must read as this CLI's one line and exit 1 — not an unhandled
// rejection with a stack. Hoisting the import above the `try` restores that,
// and no behavioural test can see it without breaking the module system.
describe('the vite import', () => {
  it('stays inside the try that reports a build failure', () => {
    const cli = readFileSync(join(PANEL_DIR, 'bin', 'ibl-panel.mjs'), 'utf8');
    const body = cli.slice(cli.indexOf('async function viteBuild'));
    expect(body.indexOf('try {')).toBeLessThan(
      body.indexOf("await import('vite')"),
    );
  });
});

// Driven through the real CLI, unlike the --out cases: a regression here
// deletes this temp directory rather than the caller's tree, and the decision
// lives in the .mjs where a unit test on the message string cannot see it.
describe('--zip onto a directory', () => {
  it('refuses before anything is built, leaving both trees alone', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ibl-zip-'));
    const target = join(tmp, 'builds');
    mkdirSync(join(target, 'keepme'), { recursive: true });
    writeFileSync(join(target, 'keepme', 'file.txt'), 'hi');
    const out = join(tmp, 'out');
    mkdirSync(out);
    writeFileSync(join(out, 'stale.txt'), 'present');

    const { status, stderr } = run(
      'build',
      '--out',
      out,
      '--zip',
      target,
      '--clean',
    );

    expect(status).toBe(2);
    expect(stderr).toContain('is a directory');
    expect(existsSync(join(target, 'keepme', 'file.txt'))).toBe(true);
    // --clean did not run: the refusal is decided before anything is removed.
    expect(existsSync(join(out, 'stale.txt'))).toBe(true);
    rmSync(tmp, { recursive: true, force: true });
  }, 30_000);
});

describe('building a client profile', () => {
  it('writes their hosts, their name and a zip', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ibl-cli-'));
    const profile = join(tmp, 'acme.json');
    const zip = join(tmp, 'acme.zip');
    writeFileSync(
      profile,
      JSON.stringify({
        mentorUrl: 'https://assistant.acme.com',
        name: 'Acme Assistant',
        platformDomain: 'acme.com',
        authUrl: 'https://login.acme.com',
        lmsUrl: 'https://learn.acme.com',
        apiBases: ['https://platform.acme.com/dm'],
        completionsBase: 'https://platform.acme.com',
      }),
    );

    const { status, stdout, stderr } = run(
      'build',
      '--profile',
      profile,
      '--out',
      OUT,
      '--zip',
      zip,
      '--clean',
    );
    expect(`${status} ${stdout} ${stderr}`).toContain('0 building');

    const manifest = JSON.parse(
      readFileSync(join(outDir, 'manifest.json'), 'utf8'),
    );
    const csp = manifest.content_security_policy.extension_pages;
    expect(csp).toContain('frame-src https://assistant.acme.com');
    expect(csp).not.toContain('iblai.app');
    expect(manifest.host_permissions[0]).toBe('https://*.acme.com/*');

    const fr = JSON.parse(
      readFileSync(join(outDir, '_locales', 'fr', 'messages.json'), 'utf8'),
    );
    expect(fr.actionTitle.message).toBe('Ouvrir Acme Assistant');

    // Both bundles, not just the panel: the worker reads the same hosts and
    // would otherwise still be calling ibl.ai.
    const worker = readFileSync(join(outDir, 'background.js'), 'utf8');
    expect(worker).toContain('https://platform.acme.com/dm');
    expect(worker).not.toContain('asgi.data.iblai.app');

    expect(existsSync(zip)).toBe(true);
    rmSync(tmp, { recursive: true, force: true });
  }, 120_000);
});
