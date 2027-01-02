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
  test.setTimeout(240_000);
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
    // `next dev` leaves Sentry unstarted. playwright.config.ts passes
    // NEXT_PUBLIC_IBL_SENTRY_DEV to the server it starts itself, but a dev
    // server already on :3000 is reused as-is (reuseExistingServer), so say how
    // to fix it rather than failing on the control with no explanation.
    expect(
      sent,
      'the app exposes a Sentry client — restart your dev server with ' +
        'NEXT_PUBLIC_IBL_SENTRY_DEV=true, or stop it and let Playwright start one',
    ).toBe(true);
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
    // A new chat that finishes starting after the fill clears the composer.
    if ((await composer.inputValue()) !== prompt) await composer.fill(prompt);
    await expect(composer).toHaveValue(prompt);
    await expect(chatPage.sendButton).toBeEnabled({ timeout: 10_000 });
    await chatPage.sendButton.click();
    const clientMessage = await ws.waitForClientMessage(30_000);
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

  // ── cmst-03..06: maths written without markers (finished replies) ─────────

  /** Sends `prompt`, plays `reply` as one finished answer, returns its element. */
  async function playFinishedReply(
    page: Page,
    chatPage: ChatPage,
    prompt: string,
    reply: string,
  ) {
    const ws = await chatPage.mockChatWebSocket();
    await gotoReadyChat(page, chatPage);
    const sid = await sendAndCaptureSession(chatPage, ws, prompt);
    ws.send({ generation_id: `e2e-gen-${Date.now()}`, session_id: sid });
    ws.send({ data: reply, session_id: sid });
    ws.send({ eos: true, session_id: sid });
    const aiMessage = chatPage.getLastAiMessage();
    await expect(aiMessage).toContainText(/\S/, { timeout: 15_000 });
    await expect(
      page.getByRole('button', { name: /stop streaming/i }),
    ).toHaveCount(0, { timeout: 15_000 });
    return aiMessage;
  }

  test('a finished reply with maths written without markers renders every formula as maths and reports nothing', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Give me quick maths facts.',
      [
        'The angle is 90^\\circ.',
        'Demand \\uparrow, price \\downarrow.',
        'The value \\lambda \\approx 0.5.',
        'The term \\left( x + 1 \\right) doubles.',
        '| Symbol | Meaning |\n|---|---|\n| \\alpha | first |\n| \\beta \\times 2 | second |',
      ].join('\n\n'),
    );

    // One formula at least per paragraph and per table cell that holds one.
    await expect
      .poll(() => aiMessage.locator('.katex').count(), { timeout: 15_000 })
      .toBeGreaterThanOrEqual(6);
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);
    await expect(aiMessage.locator('td .katex')).toHaveCount(2);

    const text = await visibleText(aiMessage);
    for (const command of [
      '\\circ',
      '\\uparrow',
      '\\downarrow',
      '\\lambda',
      '\\approx',
      '\\left',
      '\\right',
      '\\alpha',
      '\\beta',
      '\\times',
    ]) {
      expect(text, `${command} is not shown as raw text`).not.toContain(
        command,
      );
    }
    await expect(aiMessage.locator('.katex', { hasText: '90' })).toHaveCount(1);

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });

  test('a finished reply with brackets that lost their backslash renders each as one formula', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Give me two formulas.',
      'Angle first\n\n( \\theta = 90^\\circ )\n\nThen revenue\n\n[ \\text{Revenue} = 5 \\times 3 ]',
    );

    await expect(aiMessage.locator('.katex')).toHaveCount(2, {
      timeout: 15_000,
    });
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);
    const text = await visibleText(aiMessage);
    expect(text).not.toMatch(/[()[\]]/);
    expect(text).not.toContain('\\');
    expect(text).toContain('Revenue');

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });

  test('a finished reply with # and \\cdot inside \\text{} renders without a KaTeX error and a lone \\text{} shows its words', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Give me text-in-maths formulas.',
      [
        'Boxes: $x = \\frac{1500}{\\text{# small boxes}}$',
        'Heat: $c = 4.18\\ \\text{J/(g\\cdot{}^\\circ C)}$',
        'Next, \\text{Revenue} is the total.',
      ].join('\n\n'),
    );

    await expect(aiMessage.locator('.katex')).toHaveCount(2, {
      timeout: 15_000,
    });
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);
    const text = await visibleText(aiMessage);
    expect(text).toMatch(/small\s+boxes/);
    expect(text).toContain('Revenue is the total.');
    expect(text).not.toContain('\\text');

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });

  test('a finished reply with a code span, a Windows path and ordinary parentheses keeps them literal', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Give me things that look like maths but are not.',
      [
        'Write `\\approx` for "about".',
        'The file is C:\\Users\\to\\file today.',
        'See the note ( page 4 ) for details.',
      ].join('\n\n'),
    );

    await expect(
      aiMessage.locator('code', { hasText: '\\approx' }),
    ).toHaveCount(1, { timeout: 15_000 });
    const text = await visibleText(aiMessage);
    expect(text).toContain('C:\\Users\\to\\file');
    expect(text).toContain('( page 4 )');
    await expect(aiMessage.locator('.katex')).toHaveCount(0);

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });

  test('a finished reply with an unknown command keeps it as written, is not a formula and is still reported', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Say something with a made-up command.',
      'The made-up command \\notarealcommand stays as written.',
    );

    const text = await visibleText(aiMessage);
    expect(text).toContain('\\notarealcommand');
    await expect(aiMessage.locator('.katex')).toHaveCount(0);
    await expectSentryInterceptionWorks(page);
    // A command nobody knows is a real problem, so it is still reported.
    expect(reportedMathErrors().length).toBeGreaterThan(0);
  });

  test('a finished reply with $$ formulas written over several lines renders each one and reports nothing', async ({
    page,
    chatPage,
  }) => {
    const aiMessage = await playFinishedReply(
      page,
      chatPage,
      'Show me the formulas for speed, force and energy.',
      [
        'The speed is\n$$\nv = \\frac{d}{t}\n$$.',
        'We have $$\nF = m a\n$$ for any mass.',
        '$$\nE = m c^2$$',
      ].join('\n\n'),
    );

    await expect(aiMessage.locator('.katex')).toHaveCount(3, {
      timeout: 15_000,
    });
    await expect(aiMessage.locator('.katex-error')).toHaveCount(0);
    const text = await visibleText(aiMessage);
    expect(text).not.toContain('$$');
    expect(text).not.toContain('\\frac');

    await expectSentryInterceptionWorks(page);
    expect(reportedMathErrors()).toEqual([]);
  });
});
