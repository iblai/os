/**
 * Journey 139 — A role change locks the user's row (#2384)
 *
 * Management > Users. The user list and every save are answered by the test,
 * so no real user's role, policies or status is ever touched.
 */

import type { Page, Route } from '@playwright/test';

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

type MockUser = {
  user_id: number;
  name: string;
  email: string;
  username: string;
  is_admin: boolean;
  active: boolean;
  policies: string[];
  platform_key: string;
};

function gate() {
  let open!: () => void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { open, opened };
}

async function mockUsers(page: Page) {
  const users: MockUser[] = ['Alpha', 'Bravo'].map((name, i) => ({
    user_id: 990001 + i,
    name: `E2E ${name}`,
    email: `e2e-${name.toLowerCase()}@example.invalid`,
    username: `e2e-${name.toLowerCase()}`,
    is_admin: false,
    active: true,
    policies: [],
    platform_key: 'e2e-mock',
  }));
  const state = {
    users,
    roleSaves: 0,
    statusSaves: 0,
    listLoads: 0,
    failRoleSave: false,
    holdSave: null as null | ReturnType<typeof gate>,
    holdList: null as null | ReturnType<typeof gate>,
  };

  await page.route(/\/api\/core\/platform\/users\/(\?|$)/, async (route) => {
    if (route.request().method() !== 'GET') return route.abort();
    state.listLoads += 1;
    await state.holdList?.opened;
    await route.fulfill({
      json: {
        count: users.length,
        results: {
          data: users.map((u) => ({ ...u })),
          allowed_policies: ['Analytics Viewer'],
        },
      },
    });
  });
  await page.route(/\/api\/core\/platform\/users\/policies\//, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(/\/api\/core\/users\/platforms\/$/, async (route: Route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    const body = route.request().postDataJSON();
    const user = users.find((u) => u.user_id === body.user_id);
    // Anything that is not one of the two made-up users never leaves the test.
    if (!user) return route.abort();
    if ('active' in body) {
      state.statusSaves += 1;
      user.active = body.active;
      return route.fulfill({ json: body });
    }
    state.roleSaves += 1;
    await state.holdSave?.opened;
    if (state.failRoleSave) {
      return route.fulfill({ status: 400, json: { error: 'no' } });
    }
    user.is_admin = body.is_admin;
    await route.fulfill({ json: body });
  });
  return state;
}

async function openUsers(page: Page) {
  await navigateToMentorApp(page);
  await waitForPageReady(page);
  await page
    .getByRole('button', { name: 'Management', exact: true })
    .first()
    .click({ timeout: 30_000 });
  const dialog = page.getByRole('dialog', { name: 'Organization settings' });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  return dialog;
}

function rowOf(dialog: ReturnType<Page['getByRole']>, name: string) {
  const row = dialog.locator('tbody tr', { hasText: `e2e-${name}@` });
  return {
    row,
    role: row.getByRole('combobox', { name: /role/i }),
    policies: row.getByRole('combobox', { name: /polic/i }),
    status: row.getByRole('switch'),
    spinner: row.getByTestId('role-update-spinner'),
  };
}

test.describe('Journey 139: Role change row lock', () => {
  test.setTimeout(150_000);

  test('a held save locks only that row with a spinner, sends one save, and stays locked with the new role until a slow new list arrives', async ({
    page,
  }) => {
    const state = await mockUsers(page);
    const dialog = await openUsers(page);
    const alpha = rowOf(dialog, 'alpha');
    const bravo = rowOf(dialog, 'bravo');
    await expect(alpha.role).toHaveText('User', { timeout: 20_000 });

    state.holdSave = gate();
    await alpha.role.click();
    await page.getByRole('option', { name: 'Admin' }).click();

    const expectLocked = async () => {
      await expect(alpha.role).toBeDisabled();
      await expect(alpha.policies).toBeDisabled();
      await expect(alpha.status).toBeDisabled();
      await expect(alpha.spinner).toBeVisible();
      await expect(alpha.role).toHaveText('Admin');
    };
    await expectLocked();

    // The other row still works.
    await expect(bravo.role).toBeEnabled();
    await expect(bravo.policies).toBeEnabled();
    await bravo.status.click();
    await expect(bravo.status).toHaveAttribute('aria-checked', 'false');
    expect(state.statusSaves).toBe(1);

    // Clicking the locked controls saves nothing more.
    for (const control of [alpha.role, alpha.policies, alpha.status]) {
      await control.click({ force: true });
    }
    await expect(page.getByRole('option')).toHaveCount(0);
    expect(state.roleSaves).toBe(1);
    expect(state.statusSaves).toBe(1);

    // The save succeeds but the new list is slow.
    const loadsBeforeSave = state.listLoads;
    state.holdList = gate();
    state.holdSave.open();
    await expect
      .poll(() => state.listLoads, { timeout: 20_000 })
      .toBeGreaterThan(loadsBeforeSave);
    await page.waitForTimeout(3_000);
    await expectLocked();

    state.holdList.open();
    await expect(alpha.spinner).toHaveCount(0, { timeout: 20_000 });
    await expect(alpha.role).toBeEnabled();
    await expect(alpha.status).toBeEnabled();
    await expect(alpha.role).toHaveText('Admin');
  });

  test('a failed save shows a message, puts the old role back and unlocks the row', async ({
    page,
  }) => {
    const state = await mockUsers(page);
    const dialog = await openUsers(page);
    const alpha = rowOf(dialog, 'alpha');
    await expect(alpha.role).toHaveText('User', { timeout: 20_000 });

    state.failRoleSave = true;
    state.holdSave = gate();
    await alpha.role.click();
    await page.getByRole('option', { name: 'Admin' }).click();
    await expect(alpha.role).toBeDisabled();
    state.holdSave.open();

    await expect(
      page.locator('[data-sonner-toast]', { hasText: /role/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(alpha.role).toHaveText('User');
    await expect(alpha.role).toBeEnabled();
    await expect(alpha.policies).toBeEnabled();
    await expect(alpha.status).toBeEnabled();
    await expect(alpha.spinner).toHaveCount(0);
  });
});
