import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { safeWaitForURL } from '../utils/navigation';
import { waitForPageReady } from '../utils/resilient';
import {
  AUTH_HOST,
  MENTOR_NEXTJS_HOST,
  SECOND_TENANT_MENTOR_URL,
} from '../fixtures/test-data';

/**
 * Journey 127: a tab signed into one organization opens another organization's
 * agent URL.
 *
 * Journey 32 covers the same navigation, but only on the shared-storage path:
 * `NEXT_PUBLIC_IBL_PER_TAB_AUTH` ships false, so there it is TenantProvider's
 * handleTenantSwitch that moves the user. With per-tab auth on, AuthProvider's
 * own wrong-tenant check owns the redirect instead, and that path had its
 * redirect swallowed by the login-ahead guard in redirectToAuthSpa — a live
 * token for the organization being LEFT is exactly what made the guard misfire
 * — leaving the app on its loader for good.
 */
test.describe('Journey 127: Cross-organization navigation (per-tab auth)', () => {
  /** Per-tab auth keeps this tab's tokens in sessionStorage; shared keeps them in localStorage. */
  const perTabAuthIsOn = (page: import('@playwright/test').Page) =>
    page.evaluate(() =>
      ['dm_token', 'axd_token'].some(
        (key) => window.sessionStorage.getItem(key) !== null,
      ),
    );

  test('lands on the requested organization instead of hanging on the loader', async ({
    page,
  }) => {
    test.skip(
      !SECOND_TENANT_MENTOR_URL,
      'Set SECOND_TENANT_MENTOR_URL to enable the cross-organization tests',
    );

    // Sign in on the user's own organization first — the precondition is a tab
    // holding a VALID session for a different organization than it asks for.
    await navigateToMentorApp(page);
    expect(await perTabAuthIsOn(page), {
      message:
        'per-tab auth must be on for this journey — start the app with NEXT_PUBLIC_IBL_PER_TAB_AUTH=true',
    }).toBe(true);

    const requestedPath = new URL(SECOND_TENANT_MENTOR_URL).pathname;
    expect(new URL(page.url()).pathname).not.toBe(requestedPath);

    await page.goto(SECOND_TENANT_MENTOR_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 80_000,
    });

    // The regression: the redirect was skipped, so the URL never moved and the
    // loader never cleared. Reaching the requested path at all is the fix.
    await safeWaitForURL(page, (url) => url.pathname === requestedPath, {
      timeout: 80_000,
    });
    await waitForPageReady(page);

    expect(new URL(page.url()).pathname).toBe(requestedPath);

    // Authenticated on the organization that was asked for, not merely routed
    // to its URL: the chat only renders once AuthProvider stops authenticating.
    await expect(
      page.getByRole('textbox', { name: 'Ask anything', exact: true }),
    ).toBeVisible({ timeout: 30_000 });
  });

  // The case @conradmugabe's video showed: a tab opened fresh on the link has no
  // session of its own, only the last login's seed, and the first fix read only
  // the session — so the guard still applied and the loader never cleared.
  test('a tab opened fresh on the link lands there too, with only a seed to go on', async ({
    browser,
  }) => {
    test.skip(
      !SECOND_TENANT_MENTOR_URL,
      'Set SECOND_TENANT_MENTOR_URL to enable the cross-organization tests',
    );

    // Sign in on the user's own organization, then open the other
    // organization's link in a tab of its own — the email/bookmark path.
    const context = await browser.newContext({
      storageState: 'playwright/.auth/user-chrome.json',
    });
    try {
      const signedIn = await context.newPage();
      await navigateToMentorApp(signedIn);
      expect(await perTabAuthIsOn(signedIn), {
        message:
          'per-tab auth must be on for this journey — start the app with NEXT_PUBLIC_IBL_PER_TAB_AUTH=true',
      }).toBe(true);

      const fresh = await context.newPage();
      // Its own tab: no sessionStorage of its own, only the shared seed.
      expect(await fresh.evaluate(() => window.sessionStorage.length)).toBe(0);

      const requestedPath = new URL(SECOND_TENANT_MENTOR_URL).pathname;
      await fresh.goto(SECOND_TENANT_MENTOR_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 80_000,
      });

      await safeWaitForURL(fresh, (url) => url.pathname === requestedPath, {
        timeout: 80_000,
      });
      await waitForPageReady(fresh);

      await expect(
        fresh.getByRole('textbox', { name: 'Ask anything', exact: true }),
      ).toBeVisible({ timeout: 30_000 });
    } finally {
      await context.close();
    }
  });

  test('re-visiting the organization it is already on never detours through auth', async ({
    page,
  }) => {
    // The other half of the fix: the login-ahead guard still has to suppress a
    // SAME-organization redirect, which is the loop it exists to prevent.
    await navigateToMentorApp(page);
    expect(await perTabAuthIsOn(page), {
      message:
        'per-tab auth must be on for this journey — start the app with NEXT_PUBLIC_IBL_PER_TAB_AUTH=true',
    }).toBe(true);

    const ownPath = new URL(page.url()).pathname;

    await page.goto(`${MENTOR_NEXTJS_HOST}${ownPath}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await safeWaitForURL(page, (url) => url.pathname === ownPath, {
      timeout: 30_000,
    });

    expect(page.url()).not.toContain(AUTH_HOST);
    await waitForPageReady(page);
    await expect(
      page.getByRole('textbox', { name: 'Ask anything', exact: true }),
    ).toBeVisible({ timeout: 30_000 });
  });
});
