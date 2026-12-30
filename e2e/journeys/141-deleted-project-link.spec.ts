/**
 * Journey 141 — Opening the link of a deleted project (#1984)
 *
 * The person must be told, or be taken back to Projects; an ordinary-looking
 * or blank page is not enough.
 */

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { deleteProjectById } from '../utils/project-cleanup';

test.describe('Journey 141: Deleted project link', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
  });

  test.describe.configure({ timeout: 180_000 });

  test('opening the link of a deleted project shows a message or returns to Projects', async ({
    page,
    projectPage,
    testProject,
  }) => {
    expect(testProject.id, 'project id').toBeTruthy();

    await projectPage.navigateViaProjectsSidebarButton();
    const card = page.locator('h3', { hasText: testProject.name });
    await expect(card).toBeVisible({ timeout: 30_000 });
    await card.click();
    await page.waitForURL(new RegExp(`/projects/${testProject.id}/`), {
      timeout: 30_000,
    });
    await expect(page.locator('#chat-input-textarea')).toBeVisible({
      timeout: 45_000,
    });
    const link = page.url();

    await navigateToMentorApp(page);
    await deleteProjectById(page, testProject.id!);
    await page.goto(link);

    const message = page.getByText(
      /project (was |could )?(not |no longer |been )?(found|exists?|available|loaded|deleted)/i,
    );
    await expect
      .poll(
        async () =>
          /\/platform\/[^/]+\/projects\/?$/.test(
            new URL(page.url()).pathname,
          ) || (await message.count()) > 0,
        {
          timeout: 45_000,
          message: 'a message about the project, or a return to Projects',
        },
      )
      .toBe(true);
  });
});
