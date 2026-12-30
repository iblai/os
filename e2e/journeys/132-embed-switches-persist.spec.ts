/**
 * Journey 132: Embed switches survive a save and a reload (#2592)
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';

function switches(editMentorPage: EditMentorPage) {
  return [
    editMentorPage.dialog.getByRole('switch', {
      name: /^Context awareness (enabled|disabled)$/,
    }),
    editMentorPage.dialog.getByRole('switch', {
      name: /^Open by default (enabled|disabled)$/,
    }),
  ];
}

async function saveEmbed(page: Page, editMentorPage: EditMentorPage) {
  const saved = page.waitForResponse(
    (res) =>
      res.request().method() === 'PUT' &&
      /\/mentors\/[^/]+\/settings\/?$/.test(new URL(res.url()).pathname),
    { timeout: 30_000 },
  );
  await editMentorPage.embed.submit();
  expect((await saved).ok(), 'the embed settings save is accepted').toBe(true);
}

// A switch that loads as "off" looks the same before and after the settings
// arrive, so the server's answer is read first.
async function reloadAndReadSettings(
  page: Page,
  editMentorPage: EditMentorPage,
) {
  await editMentorPage.close();
  const loaded = page.waitForResponse(
    async (res) =>
      res.request().method() === 'GET' &&
      /\/mentors\/[^/]+\/settings\/?$/.test(new URL(res.url()).pathname) &&
      res.ok(),
    { timeout: 60_000 },
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForPageReady(page);
  await editMentorPage.open('Embed');
  return (await (await loaded).json()) as Record<string, unknown>;
}

test.describe('Journey 132: Embed switches persist', () => {
  test.setTimeout(240_000);

  test('Context Aware and Open by Default stay on after save and reload, then stay off', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    await editMentorPage.open('Embed');
    await editMentorPage.embed.fillWebsiteUrl('https://example.com');

    for (const toggle of switches(editMentorPage)) {
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
    }
    await saveEmbed(page, editMentorPage);

    let settings = await reloadAndReadSettings(page, editMentorPage);
    expect(settings.embed_is_context_aware).toBe(true);
    expect(settings.embed_open_by_default).toBe(true);
    for (const toggle of switches(editMentorPage)) {
      await expect(toggle).toHaveAttribute('aria-checked', 'true', {
        timeout: 30_000,
      });
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
    }
    // The website is not saved with the settings; Create Embed asks again.
    await editMentorPage.embed.fillWebsiteUrl('https://example.com');
    await saveEmbed(page, editMentorPage);

    settings = await reloadAndReadSettings(page, editMentorPage);
    expect(settings.embed_is_context_aware).toBe(false);
    expect(settings.embed_open_by_default).toBe(false);
    await page.waitForTimeout(2_000);
    for (const toggle of switches(editMentorPage)) {
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
    }
  });
});
