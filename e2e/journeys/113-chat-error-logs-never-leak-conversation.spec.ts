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

const UNREADABLE = 'UNREADABLE_CONSOLE_ARGUMENT';

/**
 * Every console message as one string: its text plus each argument, read in
 * the page by a serializer that keeps what JSON drops (an Error's message and
 * stack, a node's HTML, Map and Set entries, BigInts, cycles). An argument
 * that cannot be read becomes UNREADABLE, so the scan can fail on it instead
 * of passing over it.
 */
function collectConsole(page: Page) {
  const entries: { type: string; text: string }[] = [];
  const pending: Promise<void>[] = [];
  let lastMessageAt = Date.now();
  page.on('console', (msg) => {
    lastMessageAt = Date.now();
    const entry = { type: msg.type(), text: msg.text() };
    entries.push(entry);
    const read = Promise.all(
      msg.args().map((arg) =>
        Promise.race([
          arg.evaluate((value) => {
            const seen = new WeakSet();
            return JSON.stringify(value, (_key, v) => {
              if (typeof v === 'bigint') return `${v}n`;
              if (v instanceof Error) {
                return {
                  name: v.name,
                  message: v.message,
                  stack: v.stack,
                  cause: v.cause,
                };
              }
              if (typeof Node !== 'undefined' && v instanceof Node) {
                return v instanceof Element ? v.outerHTML : v.textContent;
              }
              if (v instanceof Map) return Array.from(v.entries());
              if (v instanceof Set) return Array.from(v.values());
              if (typeof v === 'object' && v !== null) {
                if (seen.has(v)) return '[circular]';
                seen.add(v);
              }
              return v;
            });
          }),
          new Promise<string>((resolve) =>
            setTimeout(() => resolve(UNREADABLE), 5_000),
          ),
        ]).catch(() => UNREADABLE),
      ),
    ).then((parts) => {
      entry.text += ` ${parts.join(' ')}`;
    });
    pending.push(read);
  });
  return {
    entries,
    /**
     * Waits until no message has arrived for `quietMs`, then until every
     * message seen by then has had its arguments read.
     */
    async settle(quietMs = 1_500) {
      await expect
        .poll(() => Date.now() - lastMessageAt, { timeout: 30_000 })
        .toBeGreaterThan(quietMs);
      await Promise.all(pending);
    },
  };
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
    const ws = await chatPage.mockChatWebSocket();
    await chatPage.gotoChat(MENTOR_NEXTJS_HOST, tenantKey, mentorId);
    await expect(
      page.getByRole('button', { name: 'Selected agent dropdown button' }),
    ).toBeVisible({ timeout: 30_000 });
    await chatPage.startNewChat();
    // After every navigation, so no message loses its arguments to a page
    // that is gone.
    const consoleLog = collectConsole(page);
    const consoleEntries = consoleLog.entries;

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
    await consoleLog.settle();
    expect(
      consoleEntries.filter((e) => e.text.includes(UNREADABLE)),
      'console arguments that could not be read',
    ).toEqual([]);

    for (const sentinel of [SENTINEL_PROMPT, SENTINEL_REPLY, SENTINEL_PAGE]) {
      const leaks = consoleEntries.filter((e) => e.text.includes(sentinel));
      expect(
        leaks.map((e) => `${e.type}: ${e.text.slice(0, 300)}`),
        `console messages containing ${sentinel}`,
      ).toEqual([]);
    }
  });
});
