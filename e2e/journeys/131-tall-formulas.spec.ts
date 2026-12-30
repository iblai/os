import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, getPlatformContext } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

/**
 * Journey 131: Tall formulas in a reply (iblai-platform#3376)
 *
 * The message body hides vertical overflow on display maths, so anything drawn
 * below the formula box (an integral's lower limit) would be cut off. The reply
 * comes from a mocked history, so no model quota is spent.
 */

const REPLY = [
  'Integral with limits:',
  '$$\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}$$',
  'Stacked limits:',
  '$$\\int\\limits_{a_{1}}^{b_{2}} \\sum\\limits_{i=1}^{n} \\frac{\\displaystyle\\frac{x_i}{y_i}}{\\displaystyle\\frac{z}{w}}\\,dx$$',
  'End of reply.',
].join('\n\n');

/**
 * Screenshots the formula and a margin above and below it, as drawn and then
 * with clipping switched off. The two differ exactly when ink is cut off.
 */
async function paintedPixels(page: Page, display: Locator) {
  const box = (await display.boundingBox())!;
  const clip = {
    x: box.x,
    y: box.y - 14,
    width: box.width,
    height: box.height + 28,
  };
  const shoot = () => page.screenshot({ clip, animations: 'disabled' });
  const asDrawn = await shoot();
  await display.evaluate((el) => {
    for (let n: HTMLElement | null = el as HTMLElement; n; ) {
      n.style.overflow = 'visible';
      if (n.dataset.testid === 'ai-message-body') break;
      n = n.parentElement;
    }
  });
  const unclipped = await shoot();
  await display.evaluate((el) => {
    for (let n: HTMLElement | null = el as HTMLElement; n; ) {
      n.style.overflow = '';
      if (n.dataset.testid === 'ai-message-body') break;
      n = n.parentElement;
    }
  });
  return { asDrawn, unclipped };
}

test.describe('Journey 131: Tall formulas', () => {
  test.setTimeout(180_000);

  for (const [label, viewport] of [
    ['desktop', { width: 1440, height: 900 }],
    ['390 px', { width: 390, height: 844 }],
  ] as const) {
    test(`an integral with limits is fully visible in a chat reply on ${label}`, async ({
      page,
      chatPage,
    }) => {
      await navigateToMentorApp(page);
      const url = page.url();
      const { tenantKey, mentorId } = await getPlatformContext(page);
      const sessionId = crypto.randomUUID();
      await chatPage.mockChatWebSocket();
      await chatPage.mockSessionHistory(sessionId, [
        { type: 'human', content: 'Show me an integral.' },
        { type: 'ai', content: REPLY },
      ]);
      await chatPage.seedCachedSessionId(mentorId, sessionId, tenantKey);
      await page.setViewportSize(viewport);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await waitForPageReady(page);

      const reply = await chatPage.waitForAiMessageWithText('End of reply.');
      const formulas = reply.locator('.katex-display');
      await expect(formulas).toHaveCount(2);
      await expect(reply.locator('.katex-error')).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      for (const formula of await formulas.all()) {
        await formula.scrollIntoViewIfNeeded();
        const { asDrawn, unclipped } = await paintedPixels(page, formula);
        expect(
          asDrawn.equals(unclipped),
          'part of the formula is cut off by its box',
        ).toBe(true);
      }
    });
  }
});
