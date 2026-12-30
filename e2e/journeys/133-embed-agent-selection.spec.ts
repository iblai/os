/**
 * Journey 133: Switching agents inside an embed (#2659)
 */
import type { FrameLocator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { getPlatformContext } from '../utils/auth';
import { EMBED_HARNESS_URL, MENTOR_NEXTJS_HOST } from '../fixtures/test-data';
import {
  HOST_WIDGET_SELECTOR,
  iblDataParam,
  postRealSnippetUrl,
  rewriteSnippetOrigin,
} from '../utils/embed-harness-client';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';

async function createSnippet(
  editMentorPage: EditMentorPage,
  allow: boolean,
  anonymous = false,
) {
  await editMentorPage.open('Embed');
  // Only an agent that requires signing in asks for a website.
  if (!anonymous) {
    await editMentorPage.embed.fillWebsiteUrl(EMBED_HARNESS_URL);
  }
  const toggle = editMentorPage.dialog.getByTestId(
    'embed-allow-mentor-selection-switch',
  );
  await expect(toggle).toBeVisible();
  if (((await toggle.getAttribute('aria-checked')) === 'true') !== allow) {
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute('aria-checked', String(allow));
  const snippet = await editMentorPage.embed.createEmbedAndReadCode();
  await editMentorPage.close();
  return snippet;
}

/** The real snippet on a customer page, signed in, with the chat panel open. */
async function openSnippet(
  page: Page,
  snippet: string,
  signedIn = true,
): Promise<FrameLocator> {
  const { rewritten } = rewriteSnippetOrigin(snippet, MENTOR_NEXTJS_HOST);
  const url = await postRealSnippetUrl(
    page.request,
    EMBED_HARNESS_URL,
    rewritten,
  );
  const session = signedIn ? `&ibl-data=${await iblDataParam(page)}` : '';
  await page.goto(`${url}${session}`, { waitUntil: 'domcontentloaded' });
  const bubble = page.locator('.ibl-chat-bubble');
  await bubble.click();
  await expect(bubble).toHaveAttribute('aria-expanded', 'true');
  const frame = page.locator(HOST_WIDGET_SELECTOR).frameLocator('iframe');
  await expect(frame.locator('#chat-input-textarea')).toBeVisible({
    timeout: 60_000,
  });
  return frame;
}

async function frameUrl(page: Page): Promise<URL> {
  const handle = await page
    .locator(HOST_WIDGET_SELECTOR)
    .locator('iframe')
    .elementHandle();
  const content = await handle!.contentFrame();
  return new URL(content!.url());
}

/** The sidebar is off-canvas at widget width. */
async function openSidebar(frame: FrameLocator) {
  await frame.getByRole('button', { name: 'Open sidebar' }).click();
  const sidebar = frame.getByRole('dialog');
  await expect(
    sidebar.getByRole('button', { name: 'New Chat', exact: true }),
  ).toBeVisible({ timeout: 15_000 });
}

async function expectNoCreateOrOwnAgents(frame: FrameLocator) {
  await expect(
    frame.getByRole('button', { name: /^(New Agent|My Agents|Create Agent)$/ }),
  ).toHaveCount(0);
}

test.describe('Journey 133: Embed agent selection', () => {
  test.setTimeout(300_000);
  test.use({ viewport: { width: 1280, height: 900 } });

  test('the switch adds the option to the embed code, and a signed-in person picks another agent in the embed which keeps its settings', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    const { mentorId } = await getPlatformContext(page);

    const without = await createSnippet(editMentorPage, false);
    expect(without).not.toContain('allowmentorselection');
    const withOption = await createSnippet(editMentorPage, true);
    expect(withOption).toContain('allowmentorselection');

    const frame = await openSnippet(page, withOption);
    const before = await frameUrl(page);
    expect(before.searchParams.get('allow-mentor-selection')).toBe('true');

    await openSidebar(frame);
    await expectNoCreateOrOwnAgents(frame);
    await frame.getByTestId('sidebar-explore-agents').click();
    const other = frame
      .locator(`[data-agent-id]:not([data-agent-id="${mentorId}"])`)
      .first();
    await expect(other).toBeVisible({ timeout: 60_000 });
    await expectNoCreateOrOwnAgents(frame);
    const otherId = (await other.getAttribute('data-agent-id'))!;
    await other.click();

    await expect
      .poll(async () => (await frameUrl(page)).pathname.split('/')[3], {
        timeout: 60_000,
      })
      .toBe(otherId);
    await expect(frame.locator('#chat-input-textarea')).toBeVisible({
      timeout: 60_000,
    });
    const after = await frameUrl(page);
    for (const key of [
      'embed',
      'allow-mentor-selection',
      'extra-body-classes',
      'mode',
    ]) {
      expect(after.searchParams.get(key), key).toBe(
        before.searchParams.get(key),
      );
    }
    expect(after.searchParams.get('embed')).toBe('true');
    await expect(
      frame.getByRole('button', { name: 'Close chat', exact: true }),
    ).toBeVisible();
  });

  test('with the option off a signed-in person sees no Agents button', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    const snippet = await createSnippet(editMentorPage, false);
    const frame = await openSnippet(page, snippet);
    await openSidebar(frame);
    await expect(frame.getByTestId('sidebar-explore-agents')).toHaveCount(0);
    await expectNoCreateOrOwnAgents(frame);
  });

  test('a signed-out person sees no Agents button even with the option on', async ({
    page,
    browser,
    editMentorPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibilityAnyone();
    await editMentorPage.settings.setChatAccessAnyone();
    await editMentorPage.settings.saveAndCaptureField('mentor_visibility');
    await editMentorPage.close();
    const snippet = await createSnippet(editMentorPage, true, true);
    expect(snippet).toContain('allowmentorselection');

    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    try {
      const visitor = await context.newPage();
      const frame = await openSnippet(visitor, snippet, false);
      expect(
        (await frameUrl(visitor)).searchParams.get('allow-mentor-selection'),
      ).toBe('true');
      const agents = frame
        .getByTestId('sidebar-explore-agents')
        .or(frame.getByRole('button', { name: 'Agents', exact: true }));
      await visitor.waitForTimeout(5_000);
      await expect(agents).toHaveCount(0);
      // A visitor may get no sidebar at all.
      const toggle = frame.getByRole('button', { name: 'Open sidebar' });
      if (await toggle.isVisible()) {
        await openSidebar(frame);
        await expect(agents).toHaveCount(0);
      }
    } finally {
      await context.close();
    }
  });
});
