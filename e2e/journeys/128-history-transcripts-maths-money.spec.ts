import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';

/**
 * Journey 128: Maths and money in an agent's History and in Analytics
 * Transcripts (iblai-platform#3376, #154)
 *
 * The chat record is mocked so the exact text is known: a formula next to
 * several dollar amounts, which must not be read as maths.
 */

const QUESTION = 'What does the loan cost?';
const AMOUNTS = ['$62,460', '$75,000', '$1,234.56'];
const REPLY = [
  'You borrow $62,460 and repay $75,000 in total, at $1,234.56 a month.',
  'The payment is \\(P = \\frac{rL}{1-(1+r)^{-n}}\\).',
  '$$I = nP - L$$',
  'End of answer.',
].join('\n\n');

/**
 * History renders KaTeX HTML, Transcripts renders MathML only; both carry a
 * <math> element. This is the text without the hidden copy of the source.
 */
const visibleText = (locator: Locator) =>
  locator.evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll('.katex-mathml, annotation')
      .forEach((n) => n.remove());
    return clone.textContent ?? '';
  });

async function expectMathsAndMoney(reply: Locator) {
  await expect(reply).toBeVisible({ timeout: 30_000 });
  await expect(reply.locator('math')).toHaveCount(2);
  await expect(reply.locator('math[display="block"]')).toHaveCount(1);
  await expect(reply.locator('.katex-error, merror')).toHaveCount(0);
  const text = await visibleText(reply);
  for (const amount of AMOUNTS) expect(text).toContain(amount);
  expect(text).toContain('End of answer.');
  expect(text).not.toMatch(/\\frac|\\\(|\$\$/);
}

/** The smallest element holding the whole reply. */
const replyIn = (page: Page) =>
  page
    .locator('div', { hasText: 'You borrow' })
    .filter({ has: page.locator('math') })
    .filter({ hasText: 'End of answer.' })
    .last();

test.describe('Journey 128: Maths and money in saved chats', () => {
  test.setTimeout(240_000);

  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await waitForPageReady(page);
  });

  test('Edit Agent History shows a formula as maths and every amount in full', async ({
    page,
    editMentorPage,
  }) => {
    await page.route(
      (url) => /\/users\/[^/]+\/chat-history\/$/.test(url.pathname),
      (route) =>
        route.fulfill({
          json: {
            count: 1,
            next: null,
            previous: null,
            results: [
              {
                id: 'e2e-128-history',
                title: 'E2E loan question',
                messages: [{ human: QUESTION, ai: REPLY }],
                topics: [],
                sentiment: 'neutral',
                mentor: 'E2E',
                student: 'e2e-user',
                email: 'e2e@example.com',
                model: 'e2e',
                rating: 0,
                platform: 'e2e',
                lti_email: '',
                lti_username: '',
                inserted_at: new Date().toISOString(),
              },
            ],
          },
        }),
    );
    await editMentorPage.open('History');
    const history = editMentorPage.history;
    await expect(history.conversationRows).toHaveCount(1, { timeout: 30_000 });
    await history.conversationRows.first().click();
    await expectMathsAndMoney(replyIn(page));
  });

  test('Analytics Transcripts shows the same reply with its formula as maths and every amount in full', async ({
    page,
  }) => {
    const { tenantKey, mentorId } = await getPlatformContext(page);
    await page.route(
      (url) => /\/analytics\/messages\/$/.test(url.pathname),
      (route) =>
        route.fulfill({
          json: {
            summary: {
              total_conversations: 1,
              user_queries: 1,
              assistant_responses: 1,
              average_sentiment_score: 0,
            },
            pagination: {
              total_pages: 1,
              total_records: 1,
              current_page: 1,
              has_next: false,
              has_previous: false,
            },
            results: [
              {
                session: 'e2e-128-transcript',
                title: 'E2E loan question',
                topics: [],
                sentiment: 'neutral',
                mentor: 'E2E',
                model: 'e2e',
              },
            ],
          },
        }),
    );
    await page.route(
      (url) => /\/analytics\/messages\/details\/$/.test(url.pathname),
      (route) =>
        route.fulfill({
          json: {
            summary: { username: 'e2e-user', model: 'e2e' },
            messages: [{ human: QUESTION, ai: REPLY }],
          },
        }),
    );
    await page.goto(
      `${MENTOR_NEXTJS_HOST}/platform/${tenantKey}/${mentorId}/analytics/transcripts`,
      { waitUntil: 'domcontentloaded' },
    );
    await waitForPageReady(page);
    await page.getByText('E2E loan question').first().click();
    await expectMathsAndMoney(replyIn(page));
  });
});
