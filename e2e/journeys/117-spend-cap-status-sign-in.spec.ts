import http from 'http';
import type { AddressInfo } from 'net';
import type { Browser, FrameLocator, Page, Request } from '@playwright/test';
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
 * scs-05 / scs-06 (expired sign-in on an embed whose host never answers): on an
 * agent anyone may use the Sign In Again dialog can be closed, and only then is
 * the sign-in dropped and the chat opened for a visitor; an agent that needs a
 * sign-in shows the same dialog with no way to close it. The host page is a
 * different origin from the app (a same-origin parent is an agent panel).
 *
 * scs-07 to scs-11 (who may not go on as a visitor, review of iblai/os#766):
 * Sign In brings the person back; the Chrome extension's panel, a page on the
 * app's own domain, and an agent whose settings never loaded show the dialog
 * with no way to close it; a sign-in the server still accepts is never dropped.
 * scs-12: a visitor who never signed in never sees the dialog.
 * scs-13: an older backend answers a dead sign-in with 403, not 401.
 * scs-14: the agent's settings arrive after the dialog is already up.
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

type HostSite = 'another-site' | 'app-domain';

// A page that frames the chat and never answers it, on another site or on the
// app's own domain (browsers share the app's storage with a frame there).
// Chromium refuses a page it counts as public (even a routed fake one) that
// frames a localhost app (local network access), so against a local app the
// page is served from a real loopback port, a different origin from the app.
async function serveHostPage(
  host: Page,
  chatUrl: string,
  site: HostSite,
): Promise<{ url: string; close: () => Promise<void> }> {
  const body = embeddingPage(chatUrl);
  const { hostname } = new URL(chatUrl);
  if (hostname !== 'localhost') {
    const domain = hostname.split('.').slice(-2).join('.');
    const url =
      site === 'app-domain'
        ? `https://e2e-host-page.${domain}/`
        : 'https://host.example.test/';
    await host.route(url, (route) =>
      route.fulfill({ contentType: 'text/html', body }),
    );
    return { url, close: async () => {} };
  }
  const server = http.createServer((_req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end(body);
  });
  const address = site === 'app-domain' ? 'localhost' : '127.0.0.1';
  await new Promise<void>((resolve) => server.listen(0, address, resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://${address}:${port}/`,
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
  site: HostSite = 'another-site',
) {
  const context = await newDeadSignInContext(browser, page);
  const refused: string[] = [];
  context.on('response', (response) => {
    if (response.status() === 401) refused.push(response.url());
  });
  const host = await context.newPage();
  const hostPage = await serveHostPage(host, chatUrl, site);
  await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
  return {
    context,
    host,
    refused,
    frame: host.frameLocator('#app'),
    close: async () => {
      await context.close();
      await hostPage.close();
    },
  };
}

async function readFrameStorage(host: Page, keys: string[]) {
  const appFrame = host.frames().find((f) => f !== host.mainFrame());
  return appFrame!.evaluate(
    (names) =>
      Object.fromEntries(
        names.map((name) => [name, localStorage.getItem(name)]),
      ),
    keys,
  );
}

// The dialog blocks the chat: it has no way past it but Sign In.
async function expectSignInOnly(frame: FrameLocator, host: Page) {
  const dialog = frame.getByTestId('sign-in-again-prompt');
  await expect(dialog).toBeVisible({ timeout: 120_000 });
  await expect(dialog.getByRole('button')).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Sign In' })).toBeVisible();
  await host.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  const kept = await readFrameStorage(host, ['dm_token']);
  expect(Boolean(kept.dm_token)).toBe(true);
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
    // A saved conversation (scs-01 leaves one) shows the usage line, which reads
    // the status itself when the chat's own read has failed. Open a new chat.
    await page.addInitScript(() => {
      if (location.protocol !== 'about:') localStorage.removeItem('session_id');
    });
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

    test("scs-05: on an agent anyone may use, closing the Sign In Again dialog opens the chat for a visitor and gets a reply, and only then are the dead sign-in and the person's conversation gone from the frame", async ({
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

      // The signed-in person's own conversation with this agent, which the
      // frame starts out remembering.
      const readSessions = () =>
        page.evaluate(() => localStorage.getItem('session_id') ?? '');
      await expect.poll(readSessions, { timeout: 60_000 }).toContain(mentorId);
      const personsSession = (
        JSON.parse(await readSessions()) as Record<string, string>
      )[`${ctx.tenantKey}:${mentorId}`];
      expect(personsSession).toBeTruthy();

      const { close, context, host, frame, refused } =
        await openEmbedWithDeadSignIn(browser, page, chatUrl);
      const visitorRequests: string[] = [];
      context.on('request', (request) => {
        if (!request.headers()['authorization'])
          visitorRequests.push(request.url());
      });
      try {
        // 10 s for the host to answer, then the dialog.
        const dialog = frame.getByTestId('sign-in-again-prompt');
        await expect(dialog).toBeVisible({ timeout: 120_000 });
        // Nothing is dropped until the person chooses.
        const before = await readFrameStorage(host, ['dm_token', 'session_id']);
        expect(Boolean(before.dm_token)).toBe(true);
        expect(before.session_id).toContain(personsSession);

        await dialog.getByRole('button', { name: 'Close' }).click();
        const input = frame.getByPlaceholder('Ask anything');
        await expect(dialog).toHaveCount(0);
        await expect(input).toBeVisible({ timeout: 120_000 });
        // The server really refused the dead sign-in: without a 401 the
        // visitor fallback was never exercised.
        expect(refused.length).toBeGreaterThan(0);

        await input.fill('Hi! Reply with one short sentence.');
        // Enter does nothing until the visitor's new session is ready.
        await expect(async () => {
          await input.press('Enter');
          await expect(input).toHaveValue('', { timeout: 3_000 });
        }).toPass({ timeout: 60_000 });
        await expect(frame.getByTestId('ai-message-body').first()).toHaveText(
          /\S/,
          { timeout: 90_000 },
        );
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);

        const kept = await readFrameStorage(host, [
          'dm_token',
          'userData',
          'session_id',
        ]);
        expect(kept.dm_token).toBeNull();
        expect(kept.userData).toBeNull();
        expect(kept.session_id ?? '').not.toContain(personsSession);
        expect(
          visitorRequests.filter((url) => url.includes(personsSession)),
        ).toEqual([]);
      } finally {
        await close();
      }
    });

    test('scs-07: on an agent anyone may use, Sign In in the dialog brings the person back signed in, not as a visitor', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page, chatUrl.split('?')[0]);
      const signedIn = await page.evaluate(() => ({ ...localStorage }));

      const { close, context, host, frame } = await openEmbedWithDeadSignIn(
        browser,
        page,
        chatUrl,
      );
      try {
        const dialog = frame.getByTestId('sign-in-again-prompt');
        await expect(dialog).toBeVisible({ timeout: 120_000 });

        // Stand in for the auth app only: it signs the person in and returns
        // them to the path the chat asked for. The hand-over is the app's own.
        const appOrigin = new URL(chatUrl).origin;
        let askedTenant: string | null = null;
        await context.route('**/login/complete?**', (route) => {
          const asked = new URL(route.request().url()).searchParams;
          askedTenant = asked.get('tenant');
          return route.fulfill({
            contentType: 'text/html',
            body: `<script>location.href=${JSON.stringify(
              `${appOrigin}/__e2e-signed-in?to=`,
            )}+${JSON.stringify(
              encodeURIComponent(asked.get('redirect-path') ?? '/'),
            )}</script>`,
          });
        });
        await context.route('**/__e2e-signed-in?**', (route) =>
          route.fulfill({
            contentType: 'text/html',
            body: `<script>
              const session = ${JSON.stringify(signedIn).replace(/</g, '\\u003c')};
              for (const [k, v] of Object.entries(session)) localStorage.setItem(k, v);
              location.href = new URLSearchParams(location.search).get('to');
            </script>`,
          }),
        );
        const popup = host.waitForEvent('popup');
        await dialog.getByRole('button', { name: 'Sign In' }).click();
        await popup;
        await expect
          .poll(() => askedTenant)
          .toBe(new URL(chatUrl).pathname.split('/')[2]);

        await expect(dialog).toHaveCount(0, { timeout: 120_000 });
        await expect
          .poll(
            async () =>
              (await readFrameStorage(host, ['dm_token'])).dm_token ===
              signedIn.dm_token,
            { timeout: 60_000 },
          )
          .toBe(true);
        // The app loads again for the signed-in person.
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 60_000,
        });
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);
      } finally {
        await close();
      }
    });

    test('scs-08: in the Chrome extension panel, whose sign-in window can take longer than the wait, the Sign In Again dialog shows and the sign-in is kept', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      const { close, host, frame } = await openEmbedWithDeadSignIn(
        browser,
        page,
        `${chatUrl}&client=chrome-extension`,
      );
      try {
        await expectSignInOnly(frame, host);
      } finally {
        await close();
      }
    });

    test('scs-09: framed by a page on the app domain, the Sign In Again dialog shows and an app tab open beside it stays signed in', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      const { close, context, host, frame } = await openEmbedWithDeadSignIn(
        browser,
        page,
        chatUrl,
        'app-domain',
      );
      try {
        await expectSignInOnly(frame, host);
        // An empty page on the app's origin reads what an app tab would.
        const tab = await context.newPage();
        const tabUrl = `${new URL(chatUrl).origin}/__e2e-app-tab`;
        await tab.route(tabUrl, (route) =>
          route.fulfill({
            contentType: 'text/html',
            body: '<title>Tab</title>',
          }),
        );
        await tab.goto(tabUrl);
        expect(
          await tab.evaluate(() => Boolean(localStorage.getItem('dm_token'))),
        ).toBe(true);
      } finally {
        await close();
      }
    });

    test('scs-10: after a move from an agent anyone may use to one whose settings fail to load, an expired sign-in asks to sign in again instead of using the first agent answer', async ({
      page,
      browser,
      createMentorPage,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page);
      const secondName = generateMentorName();
      await createMentorPage.openAndCreate(secondName);
      await waitForPageReady(page);
      const { mentorId: secondId } = await getPlatformContext(page);
      expect(secondId).not.toBe(mentorId);

      const context = await browser.newContext({
        storageState: await page.context().storageState(),
      });
      const host = await context.newPage();
      const hostPage = await serveHostPage(
        host,
        `${chatUrl}&allow-mentor-selection=true`,
        'another-site',
      );
      let expired = false;
      let failedSettings = 0;
      await context.route('**/api/**', (route) => {
        const request = route.request();
        if (!expired || request.method() === 'OPTIONS') return route.fallback();
        const headers = { 'access-control-allow-origin': '*' };
        if (
          request.url().includes(secondId) &&
          request.url().includes('public-settings')
        ) {
          failedSettings++;
          return route.fulfill({ status: 500, headers, json: {} });
        }
        // The search below is sent a moment after typing, which can be after the
        // sign-in ends. Refusing it would empty the list before the click.
        if (request.url().includes('/ai-search/')) return route.fallback();
        if (!request.headers()['authorization']) return route.fallback();
        return route.fulfill({
          status: 401,
          headers,
          json: { detail: 'Invalid Token' },
        });
      });
      try {
        await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
        const frame = host.frameLocator('#app');
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 120_000,
        });
        await frame.getByTestId('sidebar-explore-agents').click();
        await frame.getByPlaceholder(/search/i).fill(secondName);
        const card = frame.locator(`[data-agent-id="${secondId}"]`).first();
        await expect(card).toBeVisible({ timeout: 60_000 });
        expired = true;
        await card.click();

        await expectSignInOnly(frame, host);
        expect(failedSettings).toBeGreaterThan(0);
      } finally {
        await context.close();
        await hostPage.close();
      }
    });

    test('scs-11: when only the requests sent before a new sign-in arrived are refused, the person stays signed in', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page, chatUrl.split('?')[0]);
      const context = await browser.newContext({
        storageState: await page.context().storageState(),
      });
      const host = await context.newPage();
      const hostPage = await serveHostPage(host, chatUrl, 'another-site');
      const tokenRequests = () =>
        host.evaluate(
          () =>
            (window as unknown as { __tokenRequests: number }).__tokenRequests,
        );
      // The saved sign-in works; the first answers are for the one before it.
      let answeringOldRequests = true;
      let refused = 0;
      await context.route('**/api/**', (route) => {
        const request = route.request();
        if (
          !answeringOldRequests ||
          request.method() === 'OPTIONS' ||
          !request.headers()['authorization'] ||
          /token\/verify|public-settings/.test(request.url())
        )
          return route.fallback();
        refused++;
        return route.fulfill({
          status: 401,
          headers: { 'access-control-allow-origin': '*' },
          json: { detail: 'Invalid Token' },
        });
      });
      try {
        await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
        await expect
          .poll(tokenRequests, { timeout: 120_000 })
          .toBeGreaterThan(0);
        answeringOldRequests = false;
        expect(refused).toBeGreaterThan(0);

        // Past the wait for the host, when a dead sign-in would be dropped.
        await host.waitForTimeout(HOST_ANSWER_TIMEOUT + 3_000);
        const frame = host.frameLocator('#app');
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 120_000,
        });
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);
        const kept = await readFrameStorage(host, ['dm_token', 'userData']);
        expect(Boolean(kept.dm_token)).toBe(true);
        expect(Boolean(kept.userData)).toBe(true);
      } finally {
        await context.close();
        await hostPage.close();
      }
    });

    test('scs-12: a visitor who never signed in gets the chat and never the Sign In Again dialog, even when the server refuses a request', async ({
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      const context = await browser.newContext({
        storageState: { cookies: [], origins: [] },
      });
      const host = await context.newPage();
      const hostPage = await serveHostPage(host, chatUrl, 'another-site');
      let refused = 0;
      await context.route('**/guided-prompts/**', (route) => {
        if (route.request().method() === 'OPTIONS') return route.fallback();
        refused++;
        return route.fulfill({
          status: 401,
          headers: { 'access-control-allow-origin': '*' },
          json: { detail: 'Invalid Token' },
        });
      });
      try {
        await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
        const frame = host.frameLocator('#app');
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 120_000,
        });
        await expect
          .poll(() => refused, { timeout: 60_000 })
          .toBeGreaterThan(0);

        // Past the wait for the host, when an expired sign-in shows the dialog.
        await host.waitForTimeout(HOST_ANSWER_TIMEOUT + 3_000);
        await expect(frame.getByTestId('sign-in-again-prompt')).toHaveCount(0);
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible();
      } finally {
        await context.close();
        await hostPage.close();
      }
    });

    test('scs-13: on an agent anyone may use, the Sign In Again dialog can be closed when an older backend answers the dead sign-in with a 403', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page, chatUrl.split('?')[0]);
      const context = await newDeadSignInContext(browser, page);
      let verified = 0;
      await context.route('**/core/token/verify/', (route) => {
        if (route.request().method() === 'OPTIONS') return route.fallback();
        verified++;
        return route.fulfill({
          status: 403,
          headers: { 'access-control-allow-origin': '*' },
          json: { detail: 'Invalid token.' },
        });
      });
      const host = await context.newPage();
      const hostPage = await serveHostPage(host, chatUrl, 'another-site');
      try {
        await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
        const frame = host.frameLocator('#app');
        const dialog = frame.getByTestId('sign-in-again-prompt');
        await expect(dialog).toBeVisible({ timeout: 120_000 });
        expect(verified).toBeGreaterThan(0);

        await dialog.getByRole('button', { name: 'Close' }).click();
        await expect(dialog).toHaveCount(0);
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 120_000,
        });
        const kept = await readFrameStorage(host, ['dm_token']);
        expect(kept.dm_token).toBeNull();
      } finally {
        await context.close();
        await hostPage.close();
      }
    });

    test('scs-14: on an agent anyone may use whose settings load after the Sign In Again dialog is already up, the dialog can then be closed to chat as a guest', async ({
      page,
      browser,
    }) => {
      test.skip(!mentorId, 'scs-05 setup did not run');
      await navigateToMentorApp(page, chatUrl.split('?')[0]);
      const context = await newDeadSignInContext(browser, page);
      let releaseSettings = () => {};
      const settingsHeld = new Promise<void>((resolve) => {
        releaseSettings = resolve;
      });
      await context.route('**/public-settings/**', async (route) => {
        await settingsHeld;
        await route.fallback();
      });
      const host = await context.newPage();
      const hostPage = await serveHostPage(host, chatUrl, 'another-site');
      try {
        await host.goto(hostPage.url, { waitUntil: 'domcontentloaded' });
        const frame = host.frameLocator('#app');
        const dialog = frame.getByTestId('sign-in-again-prompt');
        const close = dialog.getByRole('button', { name: 'Close' });
        await expect(dialog).toBeVisible({ timeout: 120_000 });
        await expect(close).toHaveCount(0);

        // Leave every other request unanswered: one more refusal would make the
        // app ask the host again, and hide a dialog that only changes then.
        const isOtherApiCall = ({ pathname }: URL) =>
          pathname.includes('/api/') &&
          !/\/public-settings\/|\/token\/verify\//.test(pathname);
        await context.route(isOtherApiCall, () => {});
        releaseSettings();
        await expect(close).toBeVisible({ timeout: 60_000 });
        await context.unroute(isOtherApiCall);

        await close.click();
        await expect(dialog).toHaveCount(0);
        await expect(frame.getByPlaceholder('Ask anything')).toBeVisible({
          timeout: 120_000,
        });
      } finally {
        releaseSettings();
        await context.close();
        await hostPage.close();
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

      const { close, host, frame } = await openEmbedWithDeadSignIn(
        browser,
        page,
        chatUrl,
      );
      try {
        await expectSignInOnly(frame, host);
      } finally {
        await close();
      }
    });
  });
});
