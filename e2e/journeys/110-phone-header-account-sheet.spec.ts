import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { navigateAndObserveTenantMetadata } from '../utils/tenant-metadata-observed';
import { waitForPageReady } from '../utils/resilient';

/**
 * Journey 110: Phone header and Account sheet (iblai-platform#2765)
 *
 * Below 768px the header holds only the sidebar button, the model selector,
 * the agent picker and the account picture (More options). The credit
 * balance, Assistant and the notification bell moved into a bottom sheet
 * (`account-sheet`) the picture opens. At 768px and up the picture still
 * opens the old dropdown.
 *
 * Counts that move daily (streak, unread, credits) are never asserted. The
 * activity numbers are mocked so the Your Activity row is always there.
 *
 * Checkpoints: pas-01 phone header controls and no sideways scroll, pas-02
 * the old bell/credits/Assistant buttons are gone from the header, pas-03
 * the picture opens the sheet and Close / Escape close it, pas-04 View
 * Profile opens the profile modal, pas-05 Your Activity opens inside the
 * sheet and Back returns, pas-06 Notifications opens the notifications page,
 * pas-07 Assistant opens from the sheet, pas-08 User | Admin switches both
 * ways with the sheet staying open and the Credits row and model selector
 * following, pas-09 Credits opens its own sheet, pas-10 Organizations,
 * Help and Log Out sit in the sheet, Log Out last, pas-11 the page is left
 * clean after every close, pas-12 at 834px the dropdown opens, not the
 * sheet.
 */

const LLM_USAGE = '**/analytics/llm-usage/**';
const CHAT_HISTORY = '**/my-chat-history/**';

function utcDay(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function mockActivity(page: Page) {
  const days = Array.from({ length: 5 }, (_, i) => utcDay(-4 + i));
  await page.route(LLM_USAGE, (route: Route) => {
    const params = new URL(route.request().url()).searchParams;
    if (
      params.get('trace_name') === 'chat' &&
      params.get('granularity') === 'day'
    ) {
      return route.fulfill({
        json: {
          resource: 'metrics',
          data: days.map((date) => ({ time_dimension: date, sum_count: 5 })),
        },
      });
    }
    return route.fallback();
  });
  await page.route(CHAT_HISTORY, (route: Route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('start_date') !== utcDay(-29)) return route.fallback();
    return route.fulfill({
      json: {
        count: 1,
        next: null,
        previous: null,
        results: [{ message_count_human: 7 }],
      },
    });
  });
}

const picture = (page: Page) =>
  page.getByRole('button', { name: /^More options/ });
const sheet = (page: Page) => page.getByTestId('account-sheet');
const adminView = (page: Page) => page.getByTestId('account-sheet-admin-view');
const creditsRow = (page: Page) =>
  sheet(page).getByRole('button', { name: /^Credits/ });
// CSS, not role: the open sheet marks the rest of the page aria-hidden, which
// would hide the selector from a role query even while it is on screen.
const modelSelector = (page: Page) =>
  page.locator('button[aria-label="LLM Model Selector"]');

async function appears(locator: Locator, timeout = 5_000): Promise<boolean> {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function expectBodyClean(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => ({
          pointerEvents: document.body.style.pointerEvents,
          scrollLocked: document.body.hasAttribute('data-scroll-locked'),
        })),
      { timeout: 5_000 },
    )
    .toEqual({
      pointerEvents: expect.not.stringMatching(/none/),
      scrollLocked: false,
    });
}

async function openSheet(page: Page) {
  await expect(picture(page)).toBeVisible({ timeout: 30_000 });
  await picture(page).click();
  await expect(sheet(page)).toBeVisible();
  await expect(sheet(page)).toHaveAccessibleName('Account');
}

async function closeSheet(page: Page) {
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await expect(sheet(page)).toBeHidden();
  await expectBodyClean(page);
}

async function startPhone(page: Page) {
  await mockActivity(page);
  await navigateToMentorApp(page);
  const isAdmin = await checkAdminStatus(page);
  if (!isAdmin) test.skip(true, 'Requires admin access');
  await waitForPageReady(page);
}

test.describe('Journey 110: Phone header and Account sheet', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('pas-01 admin on a phone sees only the four header controls and no sideways scroll', async ({
    page,
    navbarPage,
  }) => {
    await startPhone(page);
    await expect(
      page.getByRole('button', { name: 'Open sidebar' }),
    ).toBeVisible({
      timeout: 30_000,
    });
    await expect(modelSelector(page)).toBeVisible();
    await expect(navbarPage.mentorDropdown).toBeVisible();
    await expect(picture(page)).toBeVisible();
    const metrics = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      view: document.documentElement.clientWidth,
      nav: document.querySelector('nav')!.scrollWidth,
      navClient: document.querySelector('nav')!.clientWidth,
    }));
    expect(metrics.doc).toBeLessThanOrEqual(metrics.view);
    expect(metrics.nav).toBeLessThanOrEqual(metrics.navClient);
  });

  test('pas-02 admin on a phone no longer has the bell, credits or Assistant in the header', async ({
    page,
  }) => {
    await startPhone(page);
    await expect(picture(page)).toBeVisible({ timeout: 30_000 });
    const nav = page.locator('nav').first();
    await expect(
      nav.getByRole('button', { name: /^Notifications/ }),
    ).toBeHidden();
    await expect(nav.getByRole('button', { name: /^Credits/ })).toBeHidden();
    await expect(nav.getByRole('button', { name: /^Assistant/ })).toBeHidden();
  });

  test('pas-03 admin taps the picture and closes the sheet with Close and with Escape', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await closeSheet(page);

    await picture(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expectBodyClean(page);
  });

  test('pas-04 admin taps View Profile and the profile modal opens', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    await sheet(page).getByRole('button', { name: 'View Profile' }).click();
    await expect(sheet(page)).toBeHidden();
    const modal = page.getByRole('dialog').filter({ hasText: /profile/i });
    await expect(modal.first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expectBodyClean(page);
  });

  test('pas-05 admin taps Your Activity inside the sheet and Back returns to Account', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    const row = page.getByTestId('account-sheet-activity');
    await expect(row).toBeVisible();
    await expect(row).toContainText('Your Activity');
    await expect(row).toContainText(/\d+ Days?/);
    await row.click();
    await expect(sheet(page)).toBeVisible();
    await expect(
      sheet(page).getByRole('heading', { name: 'Your Activity' }),
    ).toBeVisible();
    await expect(page.getByTestId('your-activity-panel')).toBeVisible();
    await sheet(page).getByRole('button', { name: 'Back' }).click();
    await expect(sheet(page)).toHaveAccessibleName('Account');
    await expect(row).toBeVisible();
    await closeSheet(page);
  });

  test('pas-06 admin taps Notifications in the sheet and lands on the notifications page', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    await sheet(page)
      .getByRole('button', { name: /^Notifications/ })
      .click();
    await expect(sheet(page)).toBeHidden();
    await expect(page).toHaveURL(/\/notifications/, { timeout: 15_000 });
    await expectBodyClean(page);
  });

  test('pas-07 admin taps Assistant in the sheet and Assistant opens', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    const assistant = sheet(page).getByRole('button', { name: /^Assistant/ });
    if (!(await appears(assistant, 3_000)))
      test.skip(true, 'This tenant does not show the Assistant row');
    await assistant.click();
    await expect(sheet(page)).toBeHidden();
    await expect(page.getByTestId('master-agent-panel')).toBeVisible({
      timeout: 15_000,
    });
    await expectBodyClean(page);
  });

  test('pas-08 admin switches User and Admin in the sheet, which stays open', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    const group = adminView(page);
    if (!(await appears(group, 3_000)))
      test.skip(true, 'Needs an admin who can switch between User and Admin');
    await expect(group).toHaveAccessibleName('User or Admin');
    const userBtn = group.getByRole('button', { name: 'User', exact: true });
    const adminBtn = group.getByRole('button', { name: 'Admin', exact: true });
    try {
      await expect(adminBtn).toHaveAttribute('aria-pressed', 'true');
      if (!(await appears(creditsRow(page), 3_000)))
        test.skip(true, 'Credits row only shows on a paywalled tenant');

      await userBtn.click();
      await expect(userBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(sheet(page)).toBeVisible();
      await expect(creditsRow(page)).toBeHidden();
      await expect(modelSelector(page)).toBeHidden();

      await userBtn.click();
      await expect(userBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(sheet(page)).toBeVisible();

      await adminBtn.click();
      await expect(adminBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(sheet(page)).toBeVisible();
      await expect(modelSelector(page)).toBeVisible();
      await expect(creditsRow(page)).toBeVisible();
    } finally {
      if (await appears(sheet(page), 1_000)) {
        if ((await userBtn.getAttribute('aria-pressed')) === 'true') {
          await adminBtn.click();
        }
      }
    }
    await closeSheet(page);
  });

  test('pas-09 admin taps Credits and a second sheet named Credits opens', async ({
    page,
  }) => {
    await startPhone(page);
    await openSheet(page);
    if (!(await appears(creditsRow(page), 3_000)))
      test.skip(true, 'Credits row only shows on a paywalled tenant');
    await creditsRow(page).click();
    await expect(sheet(page)).toBeHidden();
    const credits = page.getByRole('dialog', { name: 'Credits' });
    await expect(credits).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(credits).toBeHidden();
    await expectBodyClean(page);
  });

  test('pas-10 admin sees Organizations, Help (when the organization shows it) and Log Out last in the sheet', async ({
    page,
  }) => {
    await mockActivity(page);
    const metadata = await navigateAndObserveTenantMetadata(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) test.skip(true, 'Requires admin access');
    await waitForPageReady(page);
    await openSheet(page);
    const s = sheet(page);
    await expect(
      s.getByRole('button', { name: /Organizations/ }),
    ).toBeVisible();
    const help = s.getByRole('link', { name: 'Help' });
    if (metadata.show_help === false) {
      await expect(help).toHaveCount(0);
    } else {
      await expect(help).toBeVisible();
      await expect(help).toHaveAttribute('target', '_blank');
    }
    const logout = s.getByRole('button', { name: 'Log Out' });
    await expect(logout).toBeVisible();
    const lastIsLogout = await s.evaluate((el) => {
      const items = [...el.querySelectorAll('button, a')].filter(
        (n) => (n as HTMLElement).offsetParent !== null,
      );
      return (items[items.length - 1] as HTMLElement).innerText.trim();
    });
    expect(lastIsLogout).toBe('Log Out');
    await closeSheet(page);
  });
});

test.describe('Journey 110: Tablet keeps the dropdown', () => {
  test.use({ viewport: { width: 834, height: 1194 } });

  test('pas-12 admin on a tablet taps the picture and the dropdown opens, not the sheet', async ({
    page,
  }) => {
    await startPhone(page);
    await expect(picture(page)).toBeVisible({ timeout: 30_000 });
    await picture(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(sheet(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });
});
