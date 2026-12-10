/**
 * Journey: chat error logs never carry the conversation (iblai-platform#3075)
 *
 * The OS forwards `console.error` to Sentry (captureConsoleIntegration), and
 * the SDK's chat socket used to log the last payload it sent with only the
 * token masked, so a user's message (`prompt`) and the host page's HTML
 * (`page_content`) reached Sentry on every chat error. The SDK now logs an
 * allowlisted summary (ids, `promptLength`, `hasPageContent`) and describes
 * error frames / streamed replies instead of passing them on.
 *
 * Everything runs over the mocked chat socket, so no real chat quota is spent.
 *
 * Checkpoints:
 *   cel-01: a turn that streams a reply, errors, and closes logs errors, and
 *           no console message holds the prompt, the reply or the host page.
 */

import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';
import { navigateToMentorApp, getPlatformContext } from '../utils/auth';

const SENTINEL_PROMPT = 'SENTINEL_PROMPT_3075';
const SENTINEL_REPLY = 'SENTINEL_REPLY_3075';
const SENTINEL_PAGE = 'SENTINEL_PAGE_3075';

/** Every console message as one string: its text plus each argument's JSON. */
function collectConsole(page: Page): { type: string; text: string }[] {
  const entries: { type: string; text: string }[] = [];
  page.on('console', (msg) => {
    const entry = { type: msg.type(), text: msg.text() };
    entries.push(entry);
    void Promise.all(
      msg.args().map((arg) =>
        arg
          .jsonValue()
          .then((value) => JSON.stringify(value))
          .catch(() => ''),
      ),
    ).then((parts) => {
      entry.text += ` ${parts.join(' ')}`;
    });
  });
  return entries;
}

test.describe('Chat error logs never carry the conversation', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
  });

  test('a chat turn that errors logs no prompt, reply or page content', async ({
    page,
    chatPage,
  }) => {
    const { tenantKey, mentorId } = await getPlatformContext(page);
    const consoleEntries = collectConsole(page);
    const ws = await chatPage.mockChatWebSocket();
    await chatPage.gotoChat(MENTOR_NEXTJS_HOST, tenantKey, mentorId);
    await expect(
      page.getByRole('button', { name: 'Selected agent dropdown button' }),
    ).toBeVisible({ timeout: 30_000 });
    await chatPage.startNewChat();

    // The host page's context, as an embedding site posts it; it rides on
    // every outbound payload as `page_content`.
    await page.evaluate(
      (pageContent) =>
        window.postMessage(
          {
            type: 'MENTOR:CONTEXT_UPDATE',
            hostInfo: { title: 'Host', href: 'https://host.example/' },
            pageContent,
            metadata: null,
          },
          '*',
        ),
      `<div>${SENTINEL_PAGE}</div>`,
    );

    await chatPage.sendMessage(SENTINEL_PROMPT);
    const sent = await ws.waitForClientMessage(30_000);
    // Proves the sentinels were really on the wire, so a clean log means the
    // SDK withheld them rather than the test never sending them.
    expect(sent.prompt).toBe(SENTINEL_PROMPT);
    expect(String(sent.page_content)).toContain(SENTINEL_PAGE);
    const sessionId = String(sent.session_id);

    ws.send({ generation_id: 'g1', session_id: sessionId });
    ws.send({ data: SENTINEL_REPLY, session_id: sessionId });
    ws.send({
      type: 'error',
      error: 'boom',
      status_code: 500,
      session_id: sessionId,
    });
    ws.close();

    await expect
      .poll(
        () =>
          consoleEntries.filter(
            (e) => e.type === 'error' && e.text.includes('[ws-message]'),
          ).length,
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
    // Argument values resolve asynchronously after each message arrives.
    await page.waitForTimeout(1_000);

    for (const sentinel of [SENTINEL_PROMPT, SENTINEL_REPLY, SENTINEL_PAGE]) {
      const leaks = consoleEntries.filter((e) => e.text.includes(sentinel));
      expect(
        leaks.map((e) => `${e.type}: ${e.text.slice(0, 300)}`),
        `console messages containing ${sentinel}`,
      ).toEqual([]);
    }
  });
});
