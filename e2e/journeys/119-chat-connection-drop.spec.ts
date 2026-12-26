import type { ConsoleMessage } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

/**
 * Journey 119: Chat connection drop (iblai-platform#3106)
 *
 * The chat socket can drop while idle or in the middle of an answer. An idle
 * drop is routine (it only logs a warning); a drop while an answer streams
 * ends that turn, keeps the partial answer, tells the user to send again, and
 * the next message goes out on a new socket instead of being refused as busy.
 *
 * The socket is mocked with `page.routeWebSocket`, so nothing reaches the
 * agent and the drops are exact.
 *
 * Checkpoints: ccd-01 a drop mid-answer keeps the partial answer and shows the
 * "Connection lost" toast, ccd-02 the next message opens a new socket and its
 * answer renders, ccd-03 an idle drop shows no toast, logs no `[ws-error]`/`[ws-close]`
 * console error and the next send works, ccd-04 a message the server fails on
 * never appears in a console log (iblai-platform#3075).
 */

const SERVER_DROP = { code: 1011, reason: 'e2e server drop' };

function sessionOf(frame: Record<string, unknown>): string {
  return typeof frame.session_id === 'string' ? frame.session_id : '';
}

function collectWsConsole(page: import('@playwright/test').Page) {
  const wsErrors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    const text = msg.text();
    if (!/\[ws-(error|close)\]/.test(text)) return;
    if (msg.type() === 'error') wsErrors.push(text);
  });
  return { wsErrors };
}

test.describe('Journey 119: Chat connection drop', () => {
  test('ccd-01/02 user whose connection drops mid-answer keeps the partial answer, sees Connection lost, and the next message goes out on a new socket', async ({
    page,
    chatPage,
  }) => {
    const ws = await chatPage.mockChatWebSocket();
    await navigateToMentorApp(page);

    await chatPage.sendMessage('Explain photosynthesis briefly');
    const first = await ws.waitForClientMessage(30_000);
    const sid = sessionOf(first);
    ws.send({ generation_id: 'e2e-drop-1', session_id: sid });
    ws.send({
      data: 'Photosynthesis turns light into sugar and',
      session_id: sid,
    });
    await expect(
      chatPage.aiMessages.filter({ hasText: 'Photosynthesis turns light' }),
    ).toBeVisible({ timeout: 15_000 });

    const socketsBefore = ws.connectionCount();
    ws.close(SERVER_DROP);

    await expect(page.getByText(/Connection lost/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      chatPage.aiMessages.filter({ hasText: 'Photosynthesis turns light' }),
    ).toBeVisible();

    // ccd-02: the composer is free again and the next message is accepted on
    // a new socket rather than refused as busy.
    await expect(chatPage.getComposerTextarea()).toBeEnabled({
      timeout: 15_000,
    });
    // The toast sits over the Send button, so send with Enter.
    await chatPage.getComposerTextarea().fill('Try again please');
    await chatPage.getComposerTextarea().press('Enter');
    const second = await ws.waitForClientMessage(30_000);
    expect(ws.connectionCount()).toBeGreaterThan(socketsBefore);
    const sid2 = sessionOf(second);
    ws.send({ generation_id: 'e2e-drop-2', session_id: sid2 });
    ws.send({
      data: 'It happens in the chloroplasts.',
      session_id: sid2,
    });
    ws.send({ eos: true, session_id: sid2 });
    await expect(
      chatPage.aiMessages.filter({ hasText: 'happens in the chloroplasts' }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('ccd-03 user whose connection drops while idle sees no toast, no ws-error console error, and can still send', async ({
    page,
    chatPage,
  }) => {
    const { wsErrors } = collectWsConsole(page);
    const ws = await chatPage.mockChatWebSocket();
    await navigateToMentorApp(page);

    await expect
      .poll(() => ws.connectionCount(), { timeout: 30_000 })
      .toBeGreaterThanOrEqual(1);

    ws.close(SERVER_DROP);
    // A mocked server close reaches the page as a close event only (no
    // `error` event), so nothing is logged at all; what matters is that an
    // idle drop is never an error or a toast.
    await page.waitForTimeout(2_000);
    await expect(page.getByText(/Connection lost/i)).toHaveCount(0);
    expect(wsErrors).toEqual([]);

    await chatPage.sendMessage('Hello after an idle drop');
    const frame = await ws.waitForClientMessage(30_000);
    const sid = sessionOf(frame);
    ws.send({ generation_id: 'e2e-idle-1', session_id: sid });
    ws.send({ data: 'Welcome back.', session_id: sid });
    ws.send({ eos: true, session_id: sid });
    await expect(
      chatPage.aiMessages.filter({ hasText: 'Welcome back.' }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Connection lost/i)).toHaveCount(0);
    expect(wsErrors).toEqual([]);
  });

  test('ccd-04 user whose message fails on the server never has that message written to the console log (iblai-platform#3075)', async ({
    page,
    chatPage,
  }) => {
    // Every console.error goes to Sentry, so the user's words must not be in one.
    const secret = `private words ${Date.now()}`;
    const logged: string[] = [];
    page.on('console', async (msg: ConsoleMessage) => {
      const args = await Promise.all(
        msg.args().map((a) => a.jsonValue().catch(() => '')),
      );
      logged.push(`${msg.text()} ${JSON.stringify(args)}`);
    });
    const ws = await chatPage.mockChatWebSocket();
    await navigateToMentorApp(page);

    await chatPage.sendMessage(secret);
    const first = await ws.waitForClientMessage(30_000);
    expect(JSON.stringify(first)).toContain(secret);
    ws.send({
      error: 'e2e server failure',
      status_code: 500,
      session_id: sessionOf(first),
    });

    await expect
      .poll(
        () => logged.some((l) => l.includes('[ws-message] Error received')),
        {
          timeout: 15_000,
        },
      )
      .toBe(true);
    expect(logged.filter((l) => l.includes(secret))).toEqual([]);
  });
});
