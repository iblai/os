/**
 * Journey 145 — A normal user on a share link, and refused from an agent
 * (iblai-platform#3376)
 *
 * #14   A user without access to an agent opens its share link: file upload,
 *       voice record, voice call and tools are all there, and picking a
 *       suggested prompt sends it and gets a reply.
 * #2154 A signed-in user without permission sees the message, stays signed in
 *       and is not sent to the login page.
 */

import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { MENTOR_NEXTJS_HOST, AUTH_HOST } from '../fixtures/test-data';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { parsePlatformUrl } from '../utils/navigation';
import { waitForPageReady } from '../utils/resilient';

const RBAC_PLACEHOLDER = /do not have permission|don't have permission/i;

const agentUrl = (page: Page) => {
  const { platformKey, mentorId } = parsePlatformUrl(page.url());
  return `${MENTOR_NEXTJS_HOST}/platform/${platformKey}/${mentorId}`;
};

test.describe('Journey 145: A normal user on a share link', () => {
  test.setTimeout(420_000);

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
  });

  test('a user without access opens the share link, has upload, voice record, voice call and tools, and a suggested prompt gets a reply', async ({
    page,
    editMentorPage,
    nonadminPage,
    nonadminChatPage,
  }) => {
    const url = agentUrl(page);
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibility('Administrators');
    await editMentorPage.settings.setChatAccess('Authenticated Users');
    await editMentorPage.settings.saveConfirmingAdminVisibility();
    await editMentorPage.close();
    await editMentorPage.open('Settings');
    await editMentorPage.capabilities.openAndSet('web-search', true);
    await editMentorPage.close();
    await editMentorPage.open('Embed');
    await waitForPageReady(page);
    await editMentorPage.embed.enableShareableLink();
    const token = await editMentorPage.embed.getShareableLinkToken();
    expect(token.length).toBeGreaterThan(0);
    await editMentorPage.close();

    await nonadminPage.goto(`${url}?token=${token}`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(nonadminChatPage.chatInput).toBeEnabled({ timeout: 90_000 });
    expect(await checkAdminStatus(nonadminPage)).toBe(false);

    await expect(nonadminChatPage.voiceInputButton).toBeEnabled({
      timeout: 30_000,
    });
    await expect(nonadminChatPage.voiceCallButton).toBeEnabled();
    await nonadminChatPage.openPlusMenu();
    await expect(
      nonadminPage.getByRole('menuitem', { name: 'Upload File' }),
    ).toBeVisible();
    await nonadminChatPage.openToolsMenu();
    await expect(nonadminChatPage.getToolButton('Web Search')).toBeVisible();
    await nonadminPage.keyboard.press('Escape');
    await nonadminPage.keyboard.press('Escape');

    const chip = nonadminPage.getByTestId('starter-prompt-chip').first();
    await expect(chip).toBeEnabled({ timeout: 90_000 });
    const prompt = (await chip.getAttribute('title'))!;
    await chip.click();
    await expect(nonadminChatPage.userMessages.first()).toContainText(
      prompt.slice(0, 30),
      { timeout: 30_000 },
    );
    await nonadminChatPage.waitForAIResponse(120_000);
    await expect(nonadminChatPage.aiMessages.first()).not.toBeEmpty();
  });

  test('a signed-in user without permission sees the message, stays signed in and is not sent to the login page', async ({
    page,
    editMentorPage,
    nonadminPage,
    nonadminChatPage,
  }) => {
    const url = agentUrl(page);
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibility('Administrators');
    await editMentorPage.settings.saveConfirmingAdminVisibility();
    await editMentorPage.close();

    await navigateToMentorApp(nonadminPage);
    const token = await nonadminPage.evaluate(() =>
      localStorage.getItem('dm_token'),
    );
    expect(token).toBeTruthy();
    const visited: string[] = [];
    nonadminPage.on('framenavigated', (frame) => {
      if (frame === nonadminPage.mainFrame()) visited.push(frame.url());
    });

    await nonadminPage.goto(url, { waitUntil: 'domcontentloaded' });
    await expect(nonadminChatPage.chatInput).toBeDisabled({ timeout: 90_000 });
    await expect(nonadminChatPage.chatInput).toHaveAttribute(
      'placeholder',
      RBAC_PLACEHOLDER,
    );
    await nonadminPage.waitForTimeout(8_000);

    expect(visited.filter((u) => u.startsWith(AUTH_HOST))).toEqual([]);
    expect(nonadminPage.url()).toContain(new URL(url).pathname);
    expect(
      await nonadminPage.evaluate(() => localStorage.getItem('dm_token')),
    ).toBe(token);
  });
});
