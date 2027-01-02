import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

const root = path.resolve(__dirname, '.');
dotenv.config({ path: path.join(root, '.env.local'), override: true });
dotenv.config({ path: path.join(root, '.env') });

// One token per run, inherited by every worker and by globalTeardown: names
// the residue ledger (e2e/.residue/<runId>.jsonl) and the count snapshots.
process.env.E2E_RUN_ID = process.env.E2E_RUN_ID || String(Date.now());

const testTimeout = process.env.TEST_TIMEOUT
  ? parseInt(process.env.TEST_TIMEOUT, 10)
  : process.env.CI
    ? 120_000
    : 120_000;

const testRetries = process.env.TEST_RETRIES
  ? parseInt(process.env.TEST_RETRIES, 10)
  : process.env.CI
    ? 2
    : 1;

const config = defineConfig({
  testDir: './journeys',
  globalTeardown: ['./utils/mentor-sweeper', './utils/project-sweeper'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: testRetries,
  workers: process.env.CI ? 1 : 4,
  timeout: testTimeout,
  reporter: [
    ['html', { open: 'never' }],
    process.env.CI ? ['list', { printSteps: true }] : ['list'],
    ['json', { outputFile: 'test-results.json' }],
    ...(process.env.PLAYWRIGHT_VIDEO ? [['./video-reporter.ts'] as const] : []),
  ],
  use: {
    baseURL: process.env.MENTOR_NEXTJS_HOST || 'http://localhost:3000',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: process.env.CI ? 'only-on-failure' : 'off',
    actionTimeout: 30_000,
    navigationTimeout: 30_000,
    // Keep the Chromium sandbox on, which Playwright otherwise leaves off by
    // default. Disabled only in CI, where the Microsoft Playwright image runs
    // as root and the sandbox helper cannot initialize; that run loads only our
    // own app on localhost, so it stays low risk. See e2e/mcp.config.ts for the
    // agent-driven browser, which is sandboxed everywhere.
    launchOptions: { chromiumSandbox: !process.env.CI },
  },
  projects: [
    // ── Admin auth setup: runs once per browser, saves storage state ──────────
    {
      name: 'setup-chrome',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'setup-firefox',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Firefox'] },
    },
    // Safari/WebKit disabled: Next.js chunks fail to load in Playwright's WebKit engine
    // causing ChunkLoadError timeouts. See: https://mentorai.iblai.org/_next/static/chunks/
    // Re-enable once the app's WebKit chunk-loading compatibility is resolved.
    {
      name: 'setup-safari',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'setup-edge',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Edge'] },
    },

    // ── Non-admin auth setup: runs once per browser ──────────────────────────
    {
      name: 'setup-nonadmin-chrome',
      testMatch: /auth-nonadmin\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'setup-nonadmin-firefox',
      testMatch: /auth-nonadmin\.setup\.ts/,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'setup-nonadmin-safari',
      testMatch: /auth-nonadmin\.setup\.ts/,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'setup-nonadmin-edge',
      testMatch: /auth-nonadmin\.setup\.ts/,
      use: { ...devices['Desktop Edge'] },
    },

    // ── Residue guard: count snapshot before the journeys, reap + assert after ─
    // `snapshot-<browser>` needs the admin storageState (depends on setup) and
    // registers `residue-<browser>` as its teardown, which Playwright runs once
    // every project depending on the snapshot has finished.
    {
      name: 'snapshot-chrome',
      testMatch: /residue\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user-chrome.json',
      },
      dependencies: ['setup-chrome'],
      teardown: 'residue-chrome',
    },
    {
      name: 'residue-chrome',
      testMatch: /residue\.teardown\.ts/,
      use: { storageState: 'playwright/.auth/user-chrome.json' },
    },
    {
      name: 'snapshot-firefox',
      testMatch: /residue\.setup\.ts/,
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'playwright/.auth/user-firefox.json',
      },
      dependencies: ['setup-firefox'],
      teardown: 'residue-firefox',
    },
    {
      name: 'residue-firefox',
      testMatch: /residue\.teardown\.ts/,
      use: { storageState: 'playwright/.auth/user-firefox.json' },
    },
    {
      name: 'snapshot-safari',
      testMatch: /residue\.setup\.ts/,
      use: {
        ...devices['Desktop Safari'],
        storageState: 'playwright/.auth/user-safari.json',
      },
      dependencies: ['setup-safari'],
      teardown: 'residue-safari',
    },
    {
      name: 'residue-safari',
      testMatch: /residue\.teardown\.ts/,
      use: { storageState: 'playwright/.auth/user-safari.json' },
    },
    {
      name: 'snapshot-edge',
      testMatch: /residue\.setup\.ts/,
      use: {
        ...devices['Desktop Edge'],
        storageState: 'playwright/.auth/user-edge.json',
      },
      dependencies: ['setup-edge'],
      teardown: 'residue-edge',
    },
    {
      name: 'residue-edge',
      testMatch: /residue\.teardown\.ts/,
      use: { storageState: 'playwright/.auth/user-edge.json' },
    },

    // ── Test projects: each depends on the residue snapshot (→ admin setup) +
    //    non-admin setup ─────────────────────────────────────────────────────
    {
      name: 'mentor-desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user-chrome.json',
      },
      dependencies: ['snapshot-chrome', 'setup-nonadmin-chrome'],
    },
    {
      name: 'mentor-desktop-firefox',
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'playwright/.auth/user-firefox.json',
      },
      dependencies: ['snapshot-firefox', 'setup-nonadmin-firefox'],
    },
    {
      name: 'mentor-desktop-safari',
      use: {
        ...devices['Desktop Safari'],
        storageState: 'playwright/.auth/user-safari.json',
      },
      dependencies: ['snapshot-safari', 'setup-nonadmin-safari'],
    },
    {
      name: 'mentor-desktop-edge',
      use: {
        ...devices['Desktop Edge'],
        storageState: 'playwright/.auth/user-edge.json',
      },
      dependencies: ['snapshot-edge', 'setup-nonadmin-edge'],
    },
  ],
  webServer: [
    // The mentor app itself — dev-served only when MENTOR_NEXTJS_HOST isn't
    // already pointing at an externally-managed server (e.g. `pnpm start`).
    ...(process.env.MENTOR_NEXTJS_HOST
      ? []
      : [
          {
            command: 'pnpm dev',
            url: 'http://localhost:3000',
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
            // Journey 118 drives the app's own Sentry client, which `next dev`
            // otherwise leaves unstarted.
            env: { NEXT_PUBLIC_IBL_SENTRY_DEV: 'true' },
          },
        ]),
    // Second-origin embed test harness (issue #2586) — always started,
    // independent of MENTOR_NEXTJS_HOST, since embed specs need a page on a
    // genuinely different origin to iframe the app from.
    {
      command: `node ${path.join(root, 'utils/embed-harness-server.mjs')}`,
      url: `${process.env.EMBED_HARNESS_URL || 'http://127.0.0.1:4599'}/`,
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
});

// Enable video recording when PLAYWRIGHT_VIDEO env var is set
if (process.env.PLAYWRIGHT_VIDEO && config.projects) {
  config.projects = config.projects.map((project) => {
    // Only add video to journey projects
    if (project.name?.startsWith('mentor-desktop-')) {
      return {
        ...project,
        use: {
          ...project.use,
          video: 'on' as const,
        },
      };
    }
    return project;
  });
}

export default config;
