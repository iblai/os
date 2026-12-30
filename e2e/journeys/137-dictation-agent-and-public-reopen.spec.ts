/**
 * Journey 137: Dictation names the agent (#2413) and a public agent reopens
 * the last conversation (#2629)
 */
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  },
});

test.describe('Journey 137: Dictation and public agents', () => {
  test.setTimeout(240_000);

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
  });

  test('the recording sent to the server names the agent', async ({ page }) => {
    const { mentorId } = await getPlatformContext(page);
    const bodies: string[] = [];
    await page.route(
      (url) => /\/audio[-_]to[-_]text\/?$/.test(url.pathname),
      async (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        bodies.push(route.request().postDataBuffer()!.toString('latin1'));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ text: 'dictated words' }),
        });
      },
    );

    await page
      .getByRole('button', { name: 'Voice input', exact: true })
      .click();
    const stop = page.getByRole('button', { name: 'Stop voice input' });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(2_000);
    await stop.click();

    await expect(page.locator('#chat-input-textarea')).toHaveValue(
      'dictated words',
      { timeout: 30_000 },
    );
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatch(
      new RegExp(`name="mentor"\\r\\n\\r\\n${mentorId}\\r\\n`),
    );
  });

  test('with Reopen Last Conversation on and the agent visible to anyone, a signed-in person gets their last conversation back', async ({
    page,
    chatPage,
    editMentorPage,
  }) => {
    const { mentorId } = await getPlatformContext(page);
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibilityAnyone();
    await editMentorPage.settings.setChatAccessAnyone();
    await editMentorPage.settings.saveAndCaptureField('mentor_visibility');
    await editMentorPage.close();
    await editMentorPage.open('Settings');
    const saved = await editMentorPage.settings.setShowLastConversation(true);
    expect(saved?.ok, 'the switch is saved').toBe(true);
    await editMentorPage.close();

    const text = `Reply with the single word: echo ${Date.now()}`;
    await chatPage.sendMessage(text);
    await expect(chatPage.aiMessages.last()).toContainText(/echo/i, {
      timeout: 120_000,
    });

    await chatPage.forgetCachedSession(mentorId);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    await expect(chatPage.userMessages.filter({ hasText: text })).toBeVisible({
      timeout: 60_000,
    });
    await expect(chatPage.aiMessages.last()).toContainText(/echo/i);
  });
});
