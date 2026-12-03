import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';

// The CLI is the one front door for both kinds of build, so it is tested by
// running it — the thing a client runs, not a stand-in for it. The unit tests
// for what it decides are in src/__tests__/brand-build.test.ts.
// Every test here spawns a node process, and two of them run real vite
// builds. The repo's 15s default is a budget for rendering a component; under
// the contention of the full suite these timed out on the spawn alone.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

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
  });

  it('refuses an option it does not know, and says so', () => {
    const { status, stderr } = run('build', '--brand', 'acme');
    expect(status).toBe(2);
    expect(stderr).toContain('unknown option --brand');
  });

  it('refuses an option with no value', () => {
    const { status, stderr } = run('build', '--profile');
    expect(status).toBe(2);
    expect(stderr).toContain('--profile needs a value');
  });

  it('fails with the profile it could not find', () => {
    const { status, stderr, stdout } = run('build', '--profile', 'nope');
    expect(status).toBe(1);
    expect(`${stdout}${stderr}`).toContain('no profile at');
  });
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
