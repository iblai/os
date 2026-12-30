/**
 * Journey 136: Messages from untrusted websites (#2590)
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { EMBED_HARNESS_URL } from '../fixtures/test-data';
import { HOST_SESSION_KEYS } from '../utils/embed-harness-client';

// Another address: nothing listens there, the page is served by the test.
const UNTRUSTED_URL = 'http://127.0.0.1:4600/';
const HOST_URL = `${EMBED_HARNESS_URL}/__e2e-real-host`;
const CSS = 'body { outline: 7px solid rgb(255, 0, 0) }';

const framingPage = (chatUrl: string) => `<!doctype html><title>Page</title>
<style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style>
<iframe id="app" src="${chatUrl}"></iframe>`;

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

async function send(page: Page, message: unknown) {
  await page.evaluate((data) => {
    document
      .querySelector<HTMLIFrameElement>('#app')!
      .contentWindow!.postMessage(data, '*');
  }, message);
}

async function serve(page: Page, url: string, chatUrl: string) {
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/html', body: framingPage(chatUrl) }),
  );
  await page.goto(url);
  await expect
    .poll(() => page.frames().some((f) => f.url().startsWith(chatUrl)), {
      timeout: 60_000,
    })
    .toBe(true);
  return page.frames().find((f) => f.url().startsWith(chatUrl))!;
}

test.describe('Journey 136: Messages from untrusted websites', () => {
  test.setTimeout(240_000);

  test('a page on another address cannot sign the chat in or restyle it', async ({
    page,
  }) => {
    await navigateToMentorApp(page);
    const chatUrl = `${page.url().split('?')[0]}?embed=true`;
    const mine = await readSession(page);
    const appOrigin = new URL(chatUrl).origin;
    // The visitor is already signed in inside the frame.
    await page.addInitScript(
      ({ origin, session }) => {
        if (location.origin !== origin || window === window.top) return;
        if (localStorage.getItem('dm_token')) return;
        for (const [key, value] of Object.entries(session)) {
          localStorage.setItem(key, value);
        }
      },
      { origin: appOrigin, session: mine },
    );
    const chat = await serve(page, UNTRUSTED_URL, chatUrl);
    const composer = page.frameLocator('#app').locator('#chat-input-textarea');
    await expect(composer).toBeEnabled({ timeout: 90_000 });

    const theirs = { ...mine, dm_token: 'attacker-token' };
    await send(page, {
      type: 'MENTOR:AUTH_UPDATE',
      authData: JSON.stringify(theirs),
    });
    await send(page, theirs);
    await send(page, { type: 'MENTOR:CSS_INJECT', css: CSS });
    await page.waitForTimeout(3_000);

    expect
      .soft(await chat.evaluate(() => localStorage.getItem('dm_token')))
      .toBe(mine.dm_token);
    await expect
      .soft(page.frameLocator('#app').locator('body'))
      .not.toHaveCSS('outline-width', '7px');
  });

  test('the real host page still signs the chat in and styles it, and no sign-in token reaches the console', async ({
    page,
  }) => {
    const consoleText: string[] = [];
    page.on('console', (message) => consoleText.push(message.text()));
    await navigateToMentorApp(page);
    const chatUrl = `${page.url().split('?')[0]}?embed=true`;
    const session = await readSession(page);
    consoleText.length = 0;

    const chat = await serve(page, HOST_URL, chatUrl);
    const app = page.frameLocator('#app');
    await expect(async () => {
      await send(page, {
        type: 'MENTOR:AUTH_UPDATE',
        authData: JSON.stringify(session),
      });
      await send(page, { type: 'MENTOR:CSS_INJECT', css: CSS });
      await expect(app.locator('#chat-input-textarea')).toBeEnabled({
        timeout: 3_000,
      });
    }).toPass({ timeout: 90_000 });
    await expect(app.locator('body')).toHaveCSS('outline-width', '7px');
    expect(await chat.evaluate(() => localStorage.getItem('dm_token'))).toBe(
      session.dm_token,
    );

    for (const key of ['dm_token', 'axd_token']) {
      const leaked = consoleText.filter((text) => text.includes(session[key]));
      expect(leaked.length, `${key} printed to the console`).toBe(0);
    }
  });
});
