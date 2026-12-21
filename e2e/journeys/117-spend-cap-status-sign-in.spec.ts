import http from 'http';
import type { AddressInfo } from 'net';
import type { Browser, Page, Request } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { MENTOR_NEXTJS_HOST, generateMentorName } from '../fixtures/test-data';
import {
  checkAdminStatus,
  getPlatformContext,
  navigateToMentorApp,
} from '../utils/auth';
import { putMentorSettings } from '../utils/mentor-settings-api';
import { waitForPageReady } from '../utils/resilient';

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
 *
 * scs-05 / scs-06 (expired sign-in on an embed whose host never answers): an
 * agent anyone may open shows the chat to a visitor instead of "Sign In
 * Again" and the frame drops the dead sign-in; an agent that needs a sign-in
 * still shows the prompt. The host page is a different origin from the app (a
 * same-origin parent is an agent panel, which keeps the prompt).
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

// Another site's page that frames the chat and never answers it. Chromium
// refuses a page it counts as public (even a routed fake one) that frames a
// localhost app (local network access), so against a local app the page is
// served from a real loopback port, a different origin from the app.
async function serveHostPage(
  host: Page,
  chatUrl: string,
): Promise<{ url: string; close: () => Promise<void> }> {
  const body = embeddingPage(chatUrl);
  if (new URL(chatUrl).hostname !== 'localhost') {
    const url = 'https://host.example.test/';
    await host.route(url, (route) =>
      route.fulfill({ contentType: 'text/html', body }),
    );
    return { url, close: async () => {} };
  }
  const server = http.createServer((_req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}/`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

// The settings endpoint sometimes takes longer than the helper's 20 s limit.
async function putSettingsWithRetry(
  page: Page,
  mentorId: string,
  body: Record<string, unknown>,
): Promise<void> {
  await expect(async () => putMentorSettings(page, mentorId, body)).toPass({
    intervals: [1_000],
    timeout: 90_000,
  });
}

async function newDeadSignInContext(browser: Browser, page: Page) {
  const state = await page.context().storageState();
  for (const origin of state.origins) {
    for (const item of origin.localStorage) {
      if (item.name === 'dm_token' || item.name === 'axd_token') {
        item.value = item.value.replace(/[0-9a-f]/gi, '0');
      }
    }
  }
  return browser.newContext({ storageState: state });
}

async function openEmbedWithDeadSignIn(
  browser: Browser,
  page: Page,
  chatUrl: string,
) {
  const context = await newDeadSignInContext(browser, page);
  const refused: string[] = [];
  context.on('response', (response) => {
    if (response.status() === 401) refused.push(response.url());
  });
  const host = await context.newPage();
  const hostPage = await serveHostPage(host, chatUrl);
  await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
  return {
    host,
    refused,
    frame: host.frameLocator('#app'),
    close: async () => {
      await context.close();
      await hostPage.close();
    },
  };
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
  test.describe('an embedded chat whose saved sign-in is dead', () => {
    let mentorId = '';
    let chatUrl = '';

    test('scs-05: on an agent anyone may use, after the server refuses the dead sign-in the chat opens and answers a visitor with no Sign In Again dialog, and the dead sign-in is gone from the frame', async ({
      page,
      browser,
      createMentorPage,
    }) => {
      await navigateToMentorApp(page);
      test.skip(!(await checkAdminStatus(page)), 'Requires admin access');
      await createMentorPage.openAndCreate(generateMentorName());
      await waitForPageReady(page);
      const ctx = await getPlatformContext(page);
      mentorId = ctx.mentorId;
      await putSettingsWithRetry(page, mentorId, {
        mentor_visibility: 'viewable_by_anyone',
        allow_anonymous: true,
      });
      chatUrl = `${MENTOR_NEXTJS_HOST}/platform/${ctx.tenantKey}/${mentorId}?embed=true&mode=anonymous&extra-body-classes=iframed-externally`;

      const { close, host, frame, refused } = await openEmbedWithDeadSignIn(
        browser,
        page,
        chatUrl,
      );
      try {
        // 10 s for the host to answer, then the frame reloads as a visitor.
        const input = frame.getByPlaceholder('Ask anything');
        await expect(input).toBeVisible({ timeout: 120_000 });
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);
        // The server really refused the dead sign-in: without a 401 the
        // visitor fallback was never exercised.
        expect(refused.length).toBeGreaterThan(0);

        await input.fill('Hi! Reply with one short sentence.');
        await input.press('Enter');
        await expect(frame.getByTestId('ai-message-body').first()).toHaveText(
          /\S/,
          { timeout: 90_000 },
        );
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);

        const appFrame = host.frames().find((f) => f !== host.mainFrame());
        const kept = await appFrame!.evaluate(() => ({
          dm: localStorage.getItem('dm_token'),
          user: localStorage.getItem('userData'),
        }));
        expect(kept).toEqual({ dm: null, user: null });
      } finally {
        await close();
      }
    });

    test('scs-06: on an agent that needs a sign-in, the Sign In Again dialog still shows when the host never answers', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page, chatUrl.split('?')[0]);
      await putSettingsWithRetry(page, mentorId, {
        mentor_visibility: 'viewable_by_tenant_admins',
        allow_anonymous: false,
      });

      const { close, frame } = await openEmbedWithDeadSignIn(
        browser,
        page,
        chatUrl,
      );
      try {
        await expect(frame.getByTestId('sign-in-again-prompt')).toBeVisible({
          timeout: 120_000,
        });
      } finally {
        await close();
      }
    });
  });
});
