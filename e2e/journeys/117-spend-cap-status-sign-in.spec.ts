import type { Page, Request } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

/**
 * Journey 117 — Spend-limit status reads and an expired sign-in
 * (iblai/iblai-platform#3074).
 *
 * The chat read the user's spend-limit status every 60 seconds. With a sign-in
 * the server no longer accepted, every read failed, forever, and in the
 * embedded app nothing asked the user to sign in again: the app asked the page
 * around it for new tokens, that page never answered, and the user stayed on
 * the refused token. Now the status is read on open, after a reply and on
 * returning to the tab, never on a timer; a failed read is made once; and an
 * unanswered request for new tokens shows a "Sign In Again" dialog.
 *
 * `page.clock` fast-forwards the minutes a timer would have fired in.
 *
 * scs-04 (iblai-platform#3147): returning to the tab after a minute reads the
 * status after a 3 second wait, never while the browser is offline, and once
 * when it is back online. Before, the read fired at once, offline, and failed
 * with a logged network error.
 */

const STATUS = '/spend-caps/status/';
const THREE_MINUTES = 3 * 60_000;
const HOST_ANSWER_TIMEOUT = 10_000;
const STALE_AFTER = 61_000;
const TAB_RETURN_DELAY = 3_500;

function recordStatusReads(page: Page): Request[] {
  const reads: Request[] = [];
  page.on('request', (request) => {
    if (request.url().includes(STATUS)) reads.push(request);
  });
  return reads;
}

// A page that embeds the chat like a customer's site does, and never answers
// the chat's request for new tokens.
function embeddingPage(chatUrl: string): string {
  return `<!doctype html><title>Embedding Page</title>
<style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style>
<script>
  window.__tokenRequests = 0;
  addEventListener('message', (e) => {
    if (JSON.stringify(e.data).includes('authExpired')) window.__tokenRequests++;
  });
</script>
<iframe id="app" src="${chatUrl}"></iframe>`;
}

test.describe.configure({ mode: 'serial', timeout: 300_000 });

test.describe('Journey 117: Spend-limit status and expired sign-in', () => {
  test('scs-01: user opens a chat and the spend-limit status is read once on open and once after a reply, never on a timer', async ({
    page,
    chatPage,
  }) => {
    await page.clock.install();
    const reads = recordStatusReads(page);
    await navigateToMentorApp(page);
    await expect.poll(() => reads.length, { timeout: 120_000 }).toBe(1);

    await page.clock.runFor(THREE_MINUTES);
    expect(reads).toHaveLength(1);

    await chatPage.sendMessage('Reply with the single word: ok');
    await chatPage.waitForStreamingComplete();
    await expect.poll(() => reads.length).toBe(2);
  });

  test('scs-02: user in an embedded chat whose sign-in has expired gets one refused status read and a Sign In Again dialog when the embedding page never answers', async ({
    page,
  }) => {
    await navigateToMentorApp(page);
    const chatUrl = page.url().split('?')[0];
    const hostUrl = `${new URL(chatUrl).origin}/__e2e-embedding-page`;
    await page.route(hostUrl, (route) =>
      route.fulfill({ contentType: 'text/html', body: embeddingPage(chatUrl) }),
    );
    await page.route(`**${STATUS}**`, (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Invalid Token' }),
      }),
    );
    const reads = recordStatusReads(page);
    await page.clock.install();

    await page.goto(hostUrl);
    await expect.poll(() => reads.length, { timeout: 120_000 }).toBe(1);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __tokenRequests: number }).__tokenRequests,
        ),
      )
      .toBe(1);

    await page.clock.runFor(HOST_ANSWER_TIMEOUT);
    const dialog = page
      .frameLocator('#app')
      .getByRole('alertdialog', { name: 'Sign In Again' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button')).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: 'Sign In' })).toBeVisible();
    // toBeVisible ignores what covers the dialog, and a click passes through
    // the startup loader (the open dialog turns off pointer events on the rest
    // of the page), so check the loader itself.
    await expect(
      page.frameLocator('#app').locator('#initial-loader'),
    ).toBeHidden();

    await page.clock.runFor(THREE_MINUTES);
    expect(reads).toHaveLength(1);
  });

  test('scs-03: user opens a chat while the spend-limit service fails with a 502 and the status is read once, not retried', async ({
    page,
  }) => {
    await page.route(`**${STATUS}**`, (route) =>
      route.fulfill({
        status: 502,
        contentType: 'text/html',
        body: '<html>502 Bad Gateway</html>',
      }),
    );
    await page.clock.install();
    const reads = recordStatusReads(page);
    await navigateToMentorApp(page);
    await expect.poll(() => reads.length, { timeout: 120_000 }).toBe(1);

    await page.clock.runFor(THREE_MINUTES);
    expect(reads).toHaveLength(1);
  });

  test('scs-04: user hides and shows the tab while offline and the spend-limit status is not read until the browser is back online, then once, with no error logged', async ({
    page,
    context,
  }) => {
    await page.clock.install();
    const reads = recordStatusReads(page);
    const responses: number[] = [];
    page.on('response', (response) => {
      if (response.url().includes(STATUS)) responses.push(response.status());
    });
    const errors: string[] = [];
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        `${message.text()} ${message.location().url}`.includes(STATUS)
      ) {
        errors.push(message.text());
      }
    });
    page.on('requestfailed', (request) => {
      if (request.url().includes(STATUS))
        errors.push(request.failure()?.errorText ?? 'failed');
    });

    await navigateToMentorApp(page);
    await expect.poll(() => reads.length, { timeout: 120_000 }).toBe(1);
    await expect.poll(() => responses.length).toBe(1);

    await page.clock.runFor(STALE_AFTER);
    await context.setOffline(true);
    const setVisibility = (state: 'hidden' | 'visible') =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => value,
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
    await setVisibility('hidden');
    await setVisibility('visible');

    await page.clock.runFor(TAB_RETURN_DELAY);
    expect(reads, 'no status read while the browser is offline').toHaveLength(
      1,
    );

    await context.setOffline(false);
    await expect.poll(() => reads.length).toBe(2);
    await page.clock.runFor(TAB_RETURN_DELAY);
    await expect.poll(() => responses.length).toBe(2);
    expect(reads, 'exactly one read after coming back online').toHaveLength(2);
    expect(responses[1]).toBe(200);
    expect(errors).toEqual([]);
  });
});
