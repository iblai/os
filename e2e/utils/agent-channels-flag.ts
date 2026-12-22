/**
 * Turns the agent channels feature flag on (or explicitly off) for one page.
 *
 * `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS` is read from `window.__ENV__` at render
 * time (`lib/config.ts` `getEnv`), and `/env.js`, which fills `window.__ENV__`,
 * loads `afterInteractive`. A page that is already loaded keeps what it read,
 * so the flag only takes effect after a reload: nothing re-renders the user
 * menu, the organization dialog's rail or the Edit Agent tab list when
 * `window.__ENV__` changes later (proven by setting it on a loaded page and
 * opening the user menu: no Channels item).
 *
 * Two things make the reload deterministic:
 *  - the served `/env.js` carries the flag (journey 02's technique), so it is
 *    part of the file the app really loads;
 *  - an init script defines `window.__ENV__` as an accessor that keeps the flag
 *    through `env.js`'s own assignment, so the flag is readable from the first
 *    script of the document, whatever order the scripts load in.
 *
 * Calling from a test, for `page` and for `nonadminPage` alike (both arrive
 * already loaded by `navigateToMentorApp`):
 *
 *   await navigateToMentorApp(page);                 // beforeEach, as usual
 *   await turnAgentChannelsOn(page);                 // route + reload + wait
 *
 * or, to control the reload yourself (for instance to land on another URL):
 *
 *   await enableAgentChannels(page);                 // route + init script only
 *   await page.goto(url, { waitUntil: 'domcontentloaded' });
 *   await waitForAgentChannelsFlag(page);
 *
 * `disableAgentChannels` serves an explicit `'false'`, for a flag-off check on
 * a deployment whose own `/env.js` turns the feature on.
 */

import { expect, type Page } from '@playwright/test';
import { parsePlatformUrl } from './navigation';

const FLAG = 'NEXT_PUBLIC_ENABLE_AGENT_CHANNELS';

async function serveFlag(page: Page, enabled: boolean): Promise<void> {
  const value = enabled ? 'true' : 'false';

  await page.addInitScript(
    ({ flag, flagValue }) => {
      let current: Record<string, unknown> = {
        ...((window as unknown as { __ENV__?: Record<string, unknown> })
          .__ENV__ ?? {}),
        [flag]: flagValue,
      };
      Object.defineProperty(window, '__ENV__', {
        configurable: true,
        get: () => current,
        set: (next: Record<string, unknown>) => {
          current = { ...next, [flag]: flagValue };
        },
      });
    },
    { flag: FLAG, flagValue: value },
  );

  await page.route('**/env.js', async (route) => {
    const response = await route.fetch();
    const original = await response.text();
    await route.fulfill({
      response,
      body: `${original}
window.__ENV__ = Object.assign({}, window.__ENV__, { ${FLAG}: '${value}' });`,
    });
  });
}

/** Serves the flag as `'true'` to every later load of `page`. Reload to apply. */
export async function enableAgentChannels(page: Page): Promise<void> {
  await serveFlag(page, true);
}

/** Serves the flag as `'false'` to every later load of `page`. Reload to apply. */
export async function disableAgentChannels(page: Page): Promise<void> {
  await serveFlag(page, false);
}

/**
 * Returns once the running document reads the flag as `enabled`. This is what
 * "applied" means for the screens: they read it at render, and none of them
 * renders before it is readable on a document that was loaded with it served.
 */
export async function waitForAgentChannelsFlag(
  page: Page,
  enabled = true,
): Promise<void> {
  await page.waitForFunction(
    ({ flag, expected }) =>
      (window as unknown as { __ENV__?: Record<string, string> }).__ENV__?.[
        flag
      ] === expected,
    { flag: FLAG, expected: enabled ? 'true' : 'false' },
    { timeout: 30_000 },
  );
}

async function reloadWithFlag(page: Page, enabled: boolean): Promise<void> {
  const browserName = page.context().browser()?.browserType().name();
  await page.reload({
    waitUntil: browserName === 'webkit' ? 'load' : 'domcontentloaded',
    timeout: 60_000,
  });
  await waitForAgentChannelsFlag(page, enabled);
  await expect(
    page.getByRole('button', { name: /^More options(, .*)?$/ }),
  ).toBeVisible({
    timeout: 60_000,
  });
}

/**
 * The whole sequence for a page that is already loaded: serve the flag,
 * reload, wait until the document reads it and the nav bar's user menu button
 * has rendered.
 */
export async function turnAgentChannelsOn(page: Page): Promise<void> {
  await enableAgentChannels(page);
  await reloadWithFlag(page, true);
}

/** As `turnAgentChannelsOn`, with the flag explicitly off. */
export async function turnAgentChannelsOff(page: Page): Promise<void> {
  await disableAgentChannels(page);
  await reloadWithFlag(page, false);
}

/**
 * Whether the deployment itself has agent channels on, read from the
 * `/env.js` values the running page holds. For tests that follow the
 * deployment's setting instead of serving their own.
 */
export async function areAgentChannelsOn(page: Page): Promise<boolean> {
  await page.waitForFunction(
    () => !!(window as unknown as { __ENV__?: unknown }).__ENV__,
    undefined,
    { timeout: 30_000 },
  );
  return page.evaluate(
    (flag) =>
      (window as unknown as { __ENV__: Record<string, string> }).__ENV__[
        flag
      ] === 'true',
    FLAG,
  );
}

/** The sonner toast that reads exactly `text`. */
export function channelToast(page: Page, text: string) {
  return page
    .locator('[data-sonner-toast]')
    .filter({ has: page.getByText(text, { exact: true }) });
}

export function orgKey(page: Page): string {
  return parsePlatformUrl(page.url()).platformKey;
}
