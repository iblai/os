/**
 * Journey 144 — What a normal user may do on an agent (iblai-platform#3376)
 *
 * #972  A person with the Viewer role on an agent sees its datasets and never
 *       an Add Resource button, not even while the list loads. The role is a
 *       real one, given through the Access tab of a throwaway agent.
 * #1539 A non-admin who may use API keys creates and deletes one, and has no
 *       delete button on a key they may not delete. The permissions and the
 *       key endpoints are mocked: no real user's organization role changes.
 */

import type { Page, Route } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { ApiTab } from '../page-objects/edit-mentor/api-tab';

const modalLink = (mentorUrl: string, tab: string) =>
  `${mentorUrl}?modal=${encodeURIComponent(
    JSON.stringify([{ name: 'edit_mentor', tab }]),
  )}`;

async function ownAgentUrl(page: Page): Promise<string> {
  const url = new URL(page.url());
  return url.origin + url.pathname;
}

test.describe('Journey 144: What a normal user may do on an agent', () => {
  test.setTimeout(300_000);

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
  });

  test('a Viewer sees the datasets list and no Add Resource button, also while it loads', async ({
    page,
    editMentorPage,
    nonadminPage,
    nonadminEditMentorPage,
  }) => {
    const mentorUrl = await ownAgentUrl(page);
    await navigateToMentorApp(nonadminPage);
    const email = await nonadminPage.evaluate(
      () => JSON.parse(localStorage.getItem('userData')!).user_email as string,
    );
    expect(email).toBeTruthy();

    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibility('Users');
    await editMentorPage.settings.saveConfirmingAdminVisibility();
    await editMentorPage.close();

    await editMentorPage.open('Access');
    const create = await editMentorPage.access.openCreateRoleAccessDialog();
    await create.getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'Viewer', exact: true }).click();
    await create.getByRole('button', { name: /^create/i }).click();
    await expect(create).toBeHidden({ timeout: 30_000 });
    await editMentorPage.dialog
      .getByRole('button', { name: /^Edit Viewer access$/i })
      .click();
    const manage = page
      .getByRole('dialog')
      .filter({ hasText: /Manage .+ access/i })
      .last();
    await manage
      .getByPlaceholder('Search by name, username, or email')
      .fill(email);
    const saved = page.waitForResponse(
      (r) => r.request().method() !== 'GET' && /rbac/.test(r.url()),
    );
    await manage.getByRole('option', { name: email }).click();
    expect((await saved).ok()).toBe(true);
    await expect(manage.getByText(email).first()).toBeVisible();

    // Every Add Resource button that is ever in the page is recorded, so one
    // that only flashes during loading still fails the test.
    await nonadminPage.addInitScript(() => {
      new MutationObserver(() => {
        for (const button of document.querySelectorAll('button')) {
          if (/add resource/i.test(button.textContent ?? '')) {
            sessionStorage.setItem('e2e_add_resource_seen', '1');
          }
        }
      }).observe(document, { subtree: true, childList: true });
    });
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await nonadminPage.route(/\/documents\//, async (route) => {
      await held;
      await route.continue();
    });

    await nonadminPage.goto(modalLink(mentorUrl, 'datasets'));
    const { dialog } = nonadminEditMentorPage;
    await expect(dialog).toBeVisible({ timeout: 60_000 });
    const addResource = dialog.getByRole('button', { name: /add resource/i });
    await nonadminPage.waitForTimeout(3_000);
    await expect(addResource).toHaveCount(0);
    release();
    await expect(dialog.getByRole('table')).toBeVisible({ timeout: 30_000 });
    await expect(addResource).toHaveCount(0);
    expect(
      await nonadminPage.evaluate(() =>
        sessionStorage.getItem('e2e_add_resource_seen'),
      ),
    ).toBeNull();
  });

  test('a non-admin allowed to use API keys creates and deletes one, and cannot delete a key that is not theirs', async ({
    page,
    editMentorPage,
    nonadminPage,
    nonadminEditMentorPage,
  }) => {
    const mentorUrl = await ownAgentUrl(page);
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibility('Users');
    await editMentorPage.settings.saveConfirmingAdminVisibility();
    await editMentorPage.close();

    const key = (name: string, mayDelete: boolean) => ({
      name,
      key: 'hidden',
      created: new Date().toISOString(),
      expires: null,
      permissions: { object: { read: true, write: false, delete: mayDelete } },
    });
    let keys = [key('e2e-someone-elses-key', false)];
    const deleted: string[] = [];
    await nonadminPage.route(
      (url) => url.pathname.includes('/api/core/platform/api-tokens/'),
      async (route: Route) => {
        const request = route.request();
        if (request.method() === 'POST') {
          const { name } = request.postDataJSON();
          keys = [key(name, true), ...keys];
          await route.fulfill({
            status: 201,
            json: { ...keys[0], key: 'e2e-secret' },
          });
          return;
        }
        if (request.method() === 'DELETE') {
          const name = decodeURIComponent(
            new URL(request.url()).pathname.split('/').filter(Boolean).pop()!,
          );
          deleted.push(name);
          keys = keys.filter((k) => k.name !== name);
          await route.fulfill({ status: 204 });
          return;
        }
        await route.fulfill({ json: keys });
      },
    );
    await nonadminPage.route(
      (url) => url.pathname.includes('/api/core/rbac/permissions/check'),
      async (route) => {
        const response = await route.fetch();
        const json = await response.json();
        json['/apitokens/'] = { list: true, create: true };
        await route.fulfill({ response, json });
      },
    );

    await navigateToMentorApp(nonadminPage, mentorUrl);
    await nonadminPage.goto(modalLink(mentorUrl, 'api'));
    await expect(nonadminEditMentorPage.dialog).toBeVisible({
      timeout: 60_000,
    });
    const { api } = nonadminEditMentorPage;
    await expect(api.rowByName('e2e-someone-elses-key')).toBeVisible({
      timeout: 30_000,
    });
    await expect(api.deleteButtonFor('e2e-someone-elses-key')).toHaveCount(0);

    const name = ApiTab.uniqueName();
    await api.createKey({ name });
    await api.dismissCreateFlow();
    await expect(api.rowByName(name)).toBeVisible({ timeout: 10_000 });
    await api.openDeleteDialogFor(name);
    await api.confirmDelete();
    await expect(api.rowByName(name)).toHaveCount(0, { timeout: 10_000 });
    expect(deleted).toEqual([name]);
    await expect(api.rowByName('e2e-someone-elses-key')).toBeVisible();
  });
});
