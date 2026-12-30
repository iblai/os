/**
 * Journey 135: A sign-in that goes bad, embedded and not (#3079)
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { AUTH_HOST, EMBED_HARNESS_URL } from '../fixtures/test-data';
import { HOST_SESSION_KEYS } from '../utils/embed-harness-client';

const HOST_URL = `${EMBED_HARNESS_URL}/__e2e-dead-sign-in`;

// A customer's page that answers every message from the chat with the sign-in
// it holds, which it never refreshes.
function hostPage(chatUrl: string, session: Record<string, string>): string {
  return `<!doctype html><title>Customer Page</title>
<style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style>
<iframe id="app"></iframe>
<script>
  window.__tokenRequests = 0;
  const session = ${JSON.stringify(session)};
  const frame = document.getElementById('app');
  addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow) return;
    if (e.data && e.data.authExpired) window.__tokenRequests++;
    frame.contentWindow.postMessage(session, '*');
  });
  frame.src = ${JSON.stringify(chatUrl)};
</script>`;
}

async function readSession(page: Page) {
  return page.evaluate((keys) => {
    const out: Record<string, string> = {};
    for (const key of keys) {
      const value = localStorage.getItem(key);
      if (value !== null) out[key] = value;
    }
    return out;
  }, HOST_SESSION_KEYS);
}

async function refuseSignIn(page: Page) {
  await page.route(
    (url) => url.pathname.startsWith('/dm/'),
    (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ detail: 'Invalid Token' }),
      }),
  );
}

test.describe('Journey 135: A sign-in that goes bad', () => {
  test.setTimeout(300_000);

  test('a host page that keeps sending the same dead sign-in gets Sign In Again, no reload loop, and the typed text stays', async ({
    page,
  }) => {
    await navigateToMentorApp(page);
    const chatUrl = `${page.url().split('?')[0]}?embed=true`;
    const session = await readSession(page);
    expect(session.dm_token).toBeTruthy();
    await page.route(HOST_URL, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: hostPage(chatUrl, session),
      }),
    );
    let loads = 0;
    page.on('request', (request) => {
      if (
        request.isNavigationRequest() &&
        request.frame() !== page.mainFrame()
      ) {
        loads += 1;
      }
    });
    await page.clock.install();
    await page.goto(HOST_URL);
    const app = page.frameLocator('#app');
    const composer = app.locator('#chat-input-textarea');
    await expect(composer).toBeEnabled({ timeout: 90_000 });
    await composer.fill('a draft I do not want to lose');
    await expect(app.getByRole('alertdialog')).toHaveCount(0);

    await refuseSignIn(page);
    const loadsBefore = loads;
    const chat = page.frames().find((f) => f.url().startsWith(chatUrl))!;
    const setVisibility = (state: 'hidden' | 'visible') =>
      chat.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => value,
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
    // Coming back to the tab after a while is what makes the chat call out.
    await page.clock.runFor(61_000);
    await setVisibility('hidden');
    await setVisibility('visible');
    await page.clock.runFor(5_000);

    const dialog = app.getByRole('alertdialog', { name: 'Sign In Again' });
    await expect(dialog).toBeVisible({ timeout: 30_000 });
    await expect(dialog.getByRole('button', { name: 'Sign In' })).toBeVisible();

    for (let minute = 0; minute < 3; minute++) {
      await page.clock.runFor(60_000);
      await page.waitForTimeout(3_000);
    }
    await expect(dialog).toBeVisible();
    expect(loads - loadsBefore, 'the chat never reloads').toBe(0);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __tokenRequests: number }).__tokenRequests,
      ),
    ).toBeLessThanOrEqual(3);
    await expect(composer).toHaveValue('a draft I do not want to lose');
  });

  test('in the app outside an embed the person is sent to sign in once', async ({
    page,
  }) => {
    await navigateToMentorApp(page);
    const authOrigin = new URL(AUTH_HOST).origin;
    let signInVisits = 0;
    await page.route(
      (url) => url.origin === authOrigin,
      (route) => {
        if (route.request().isNavigationRequest()) signInVisits += 1;
        return route.fulfill({
          contentType: 'text/html',
          body: '<title>Sign in</title><h1>Sign in here</h1>',
        });
      },
    );
    await refuseSignIn(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Sign in here' }),
    ).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(20_000);
    expect(signInVisits).toBe(1);
    expect(new URL(page.url()).origin).toBe(authOrigin);
  });
});
