import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import type { ChatPage } from '../page-objects/chat.page';

/**
 * Journey 130: Rating a reply (iblai-platform#3376, #2526 and #2527)
 *
 * Real model and backend: a rating only counts when the server stores it and
 * gives it back with the saved chat.
 */

const FEEDBACK_URL = /\/mentor-feedback\/create\/$/;

const thumb = (page: Page, name: 'Up' | 'Down') =>
  page.getByRole('button', {
    name: `${name === 'Up' ? 'Positive' : 'Negative'} Feedback Thumbs ${name}`,
  });

const chosen = (page: Page, name: 'Up' | 'Down') =>
  thumb(page, name).locator('svg.fill-gray-400');

async function rate(page: Page, name: 'Up' | 'Down') {
  const [response] = await Promise.all([
    page.waitForResponse((r) => FEEDBACK_URL.test(new URL(r.url()).pathname), {
      timeout: 30_000,
    }),
    thumb(page, name).last().click(),
  ]);
  expect(response.ok(), `rating saved (${response.status()})`).toBe(true);
  await expect(chosen(page, name)).toHaveCount(1);
  await expect(page.getByText('Failed to update message feedback')).toHaveCount(
    0,
  );
  return response.request().postDataJSON() as Record<string, unknown>;
}

async function normalReply(page: Page, chatPage: ChatPage) {
  await chatPage.sendMessage('Reply with the single word "ok".');
  await expect(chatPage.sendButton).toBeEnabled({ timeout: 90_000 });
  await expect(thumb(page, 'Up').last()).toBeVisible({ timeout: 90_000 });
}

async function canvasOnlyReply(page: Page, chatPage: ChatPage) {
  await chatPage.enableCanvasTool();
  await chatPage.sendMessage(
    'Create a canvas document titled "Tides" holding one short paragraph about tides. Reply with the document only and write nothing in the chat.',
  );
  await expect(chatPage.canvasMessagePreview).toBeVisible({ timeout: 120_000 });
  await expect(chatPage.sendButton).toBeEnabled({ timeout: 90_000 });
  await expect(thumb(page, 'Up').last()).toBeVisible({ timeout: 30_000 });
}

test.describe('Journey 130: Rating a reply', () => {
  test.setTimeout(300_000);

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
  });

  for (const [label, reply] of [
    ['a normal reply', normalReply],
    ['a reply that is only a canvas', canvasOnlyReply],
  ] as const) {
    test(`thumbs up then thumbs down on ${label} shows the choice with no error`, async ({
      page,
      chatPage,
    }) => {
      await reply(page, chatPage);
      await rate(page, 'Up');
      await rate(page, 'Down');
      await expect(chosen(page, 'Up')).toHaveCount(0);
    });

    test(`the rating of ${label} carries the message id and is still shown after a reload`, async ({
      page,
      chatPage,
    }) => {
      await reply(page, chatPage);
      const body = await rate(page, 'Up');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitForPageReady(page);
      await expect(thumb(page, 'Up').last()).toBeVisible({ timeout: 60_000 });
      expect
        .soft(body.message, 'message id sent with the rating')
        .toEqual(expect.any(Number));
      await expect(chosen(page, 'Up')).toHaveCount(1);
    });
  }
});
