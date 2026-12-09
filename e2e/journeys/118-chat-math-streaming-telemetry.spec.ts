import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, getPlatformContext } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';
import { ChatPage } from '../page-objects/chat.page';

/**
 * Journey 118: Chat maths while a reply streams (iblai-platform#3083)
 *
 * While an AI reply streams, a formula is cut at an arbitrary character
 * (`\df`, `\dfr`, `\(v=\df`...). The chat Markdown used to report every such
 * partial token to Sentry (`MarkdownLatexResidueError` /
 * `MarkdownMathRenderError`) although the finished reply was fine. Now
 * nothing is reported while a reply is streaming, and reasoning text never
 * reports. Common model slips are repaired and render as maths: double-escaped
 * `\\(...\\)`, a `$` price inside a formula, `^` / `%` inside `\text{}`.
 *
 * Chat is a raw WebSocket, so `ChatPage.mockChatWebSocket()` scripts the
 * frames (no model quota is spent, no agent is created). Sentry is observed
 * by intercepting its envelope requests (`/api/<project>/envelope/`) and
 * answering them locally, so nothing reaches the real project either.
 */

const REPORTED_MATH_ERRORS =
  /MarkdownLatexResidueError|MarkdownMathRenderError/;

test.describe('Journey 118: Chat maths while a reply streams', () => {
  let tenantKey = '';
  let mentorId = '';
  let envelopeBodies: string[] = [];

  test.beforeEach(async ({ page }) => {
    envelopeBodies = [];
    await page.route(
      (url) =>
        /\/envelope\/?$/.test(url.pathname) ||
        url.search.includes('sentry_key='),
      async (route: Route) => {
        const request = route.request();
        if (request.method() === 'POST') {
          envelopeBodies.push(request.postData() ?? '');
        }
        await route.fulfill({ status: 200, json: {} });
      },
    );
    if (!tenantKey || !mentorId) {
      await navigateToMentorApp(page);
      await waitForPageReady(page);
      ({ tenantKey, mentorId } = await getPlatformContext(page));
    }
  });

  /**
   * Text the reader sees. KaTeX also emits a hidden MathML copy that carries
   * the LaTeX source in an annotation, which a plain text match would read.
   */
  const visibleText = (locator: Locator) =>
    locator.evaluate((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.katex-mathml').forEach((n) => n.remove());
      return clone.textContent ?? '';
    });

  /**
   * Positive control: sends a real message through the app's Sentry client and
   * waits until its envelope reaches the route above. Without it an empty
   * "no math errors reported" result could simply mean nothing was intercepted.
   */
  async function expectSentryInterceptionWorks(page: Page) {
    const marker = `e2e-control-${Date.now()}`;
    const sent = await page.evaluate((message) => {
      const carrier = (
        window as unknown as {
          __SENTRY__?: Record<string, unknown> & { version?: string };
        }
      ).__SENTRY__;
      const internals = carrier?.[carrier.version ?? ''] as
        | {
            defaultCurrentScope?: {
              getClient?: () => { captureMessage?: (m: string) => void };
            };
          }
        | undefined;
      const client = internals?.defaultCurrentScope?.getClient?.();
      if (!client?.captureMessage) return false;
      client.captureMessage(message);
      return true;
    }, marker);
    expect(sent, 'the app exposes a Sentry client').toBe(true);
    await expect
      .poll(() => envelopeBodies.some((body) => body.includes(marker)), {
        timeout: 15_000,
        message: 'the control message reached the intercepted Sentry route',
      })
      .toBe(true);
  }

  const reportedMathErrors = () =>
    envelopeBodies.filter((body) => REPORTED_MATH_ERRORS.test(body));

  async function gotoReadyChat(page: Page, chatPage: ChatPage) {
    await chatPage.gotoChat(MENTOR_NEXTJS_HOST, tenantKey, mentorId);
    await expect(
      page.getByRole('button', { name: 'Selected agent dropdown button' }),
    ).toBeVisible({ timeout: 30_000 });
    await chatPage.startNewChat();
  }

  /** Sends `prompt` over the mocked socket and returns the client's session id. */
  async function sendAndCaptureSession(
    chatPage: ChatPage,
    ws: Awaited<ReturnType<ChatPage['mockChatWebSocket']>>,
    prompt: string,
  ): Promise<string> {
    const composer = chatPage.getComposerTextarea();
    await expect(composer).toBeVisible({ timeout: 15_000 });
    await composer.fill(prompt);
    await expect(chatPage.sendButton).toBeEnabled({ timeout: 10_000 });
    // Same settle as `chatPage.sendMessage()`: an early click is not dispatched.
    await chatPage.page.waitForTimeout(5_000);
    await chatPage.sendButton.click();
    const clientMessage = await ws.waitForClientMessage();
    expect(clientMessage.prompt).toBe(prompt);
    const sid =
      typeof clientMessage.session_id === 'string'
        ? clientMessage.session_id
        : '';
    expect(sid).not.toBe('');
    return sid;
  }

  // ── cmst-01: partial formulas while streaming are never reported ──────────

  test('a reply streamed in tiny chunks, split inside its formulas, renders the maths and reports nothing to Sentry', async ({
    page,
    chatPage,
  }) => {
    await chatPage.mockShowReasoning();
    const ws = await chatPage.mockChatWebSocket();
    await gotoReadyChat(page, chatPage);

    const sid = await sendAndCaptureSession(
      chatPage,
      ws,
      'Explain speed with formulas.',
    );
    ws.send({ generation_id: `e2e-gen-${Date.now()}`, session_id: sid });

    // Reasoning text carries raw, half-written LaTeX; it must never report.
    for (const text of [
      'Plan: show \\(v=\\df',
      'Plan: show \\(v=\\dfrac{d}{t}\\) then \\[\\dfr',
    ]) {
      ws.send({
        data: '',
        annotations: [{ type: 'reasoning', text }],
        session_id: sid,
      });
      await page.waitForTimeout(250);
    }

    // Cuts land mid-command (`\disp|laystyle`, `\dfr|ac`, `\df|rac`) and
    // between the delimiter and its body.
    const chunks = [
      'Distance over time gives a ratio:\n\n\\[\\disp',
      'laystyle\\dfr',
      'ac{a}{b}\\]\n\n',
      'And speed is \\(v=\\df',
      'rac{d}',
      '{t}\\) in motion.',
    ];
    const aiMessage = chatPage.getLastAiMessage();
    for (const chunk of chunks) {
      ws.send({ data: chunk, session_id: sid });
      await page.waitForTimeout(300);
      // Nothing is reported at any point while the reply is still streaming.
      expect(reportedMathErrors()).toEqual([]);
    }
    await expect(aiMessage).toContainText('in motion.', { timeout: 15_000 });

    ws.send({ eos: true, session_id: sid });
    await expect(
      page.getByRole('button', { name: /stop streaming/i }),
    ).toHaveCount(0, { timeout: 15_000 });

    // Both formulas rendered; neither is a KaTeX error or raw source.
    await expect(aiMessage.locator('.katex')).toHaveCount(2, {
      timeout: 15_000,
    });
    await expect(aiMessage.locator('.katex-display')).toHaveCount(1);
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);
    const streamedText = await visibleText(aiMessage);
    expect(streamedText).not.toContain('\\dfrac');
    expect(streamedText).not.toContain('\\displaystyle');

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });

  // ── cmst-02: common model slips are repaired and render ───────────────────

  test('a finished reply with a dollar price inside a formula and a double-escaped formula renders both as maths', async ({
    page,
    chatPage,
  }) => {
    const ws = await chatPage.mockChatWebSocket();
    await gotoReadyChat(page, chatPage);

    const sid = await sendAndCaptureSession(
      chatPage,
      ws,
      'What do two licences cost, and what is half?',
    );
    ws.send({ generation_id: `e2e-gen-${Date.now()}`, session_id: sid });
    ws.send({
      data:
        'Two licences cost \\($1,080 \\times 2\\) in total, and half of one is ' +
        '\\\\(\\\\dfrac{1}{2}\\\\) of a licence.',
      session_id: sid,
    });
    ws.send({ eos: true, session_id: sid });

    const aiMessage = chatPage.getLastAiMessage();
    await expect(aiMessage.locator('.katex')).toHaveCount(2, {
      timeout: 15_000,
    });
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);

    // The price keeps its dollar sign and its thousands comma with no gap
    // (a bare comma in maths mode is followed by a space).
    const price = aiMessage.locator('.katex-html').first();
    await expect(price).toContainText('$1,080');
    const gapPx = await price.evaluate((el) => {
      const comma = Array.from(el.querySelectorAll('.mord, .mpunct')).find(
        (node) => node.textContent === ',',
      );
      const next = comma?.nextElementSibling;
      if (!comma || !next) return -1;
      return (
        next.getBoundingClientRect().left - comma.getBoundingClientRect().right
      );
    });
    expect(gapPx).toBeGreaterThanOrEqual(0);
    expect(gapPx).toBeLessThan(2);

    // The double-escaped formula is maths, not the literal text `\\(`.
    const finishedText = await visibleText(aiMessage);
    expect(finishedText).not.toContain('\\\\(');
    expect(finishedText).not.toContain('\\dfrac');

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });
});
