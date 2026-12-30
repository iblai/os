/**
 * Journey 138 — Help center is on by default (#2610)
 *
 * The other help-link journeys (2, 72) compare the links with whatever the
 * organization has saved, so they never prove the default. Here the three help
 * keys are stripped from the organization's metadata in the browser, which is
 * what a newly created organization looks like. Nothing is written to the
 * organization.
 */

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { forceTenantMetadata } from '../utils/tenant-metadata-observed';

const DEFAULT_HELP = 'https://ibl.ai/support';

test.describe('Journey 138: Help center default', () => {
  test('with nothing saved, the Help Center switch is on, shows ibl.ai/support, and Help in the profile menu opens that address', async ({
    page,
    navbarPage,
  }) => {
    await forceTenantMetadata(page, {
      show_help: undefined,
      support_url: undefined,
      help_center_url: undefined,
    });
    await navigateToMentorApp(page);
    await waitForPageReady(page);

    await page.evaluate(() => {
      const opened: string[] = [];
      (window as unknown as { __opened: string[] }).__opened = opened;
      window.open = (url?: string | URL) => {
        opened.push(String(url ?? ''));
        return null;
      };
    });

    await navbarPage.openProfileDropdown();
    await expect(navbarPage.helpItem).toBeVisible({ timeout: 15_000 });
    await navbarPage.helpItem.click();
    await expect
      .poll(
        () =>
          page.evaluate(
            () => (window as unknown as { __opened: string[] }).__opened,
          ),
        { timeout: 10_000 },
      )
      .toEqual([DEFAULT_HELP]);
    // The menu stays open (no tab really opened), which hides its own trigger.
    await page.keyboard.press('Escape');

    const platformName = await page.evaluate(() => {
      const current = JSON.parse(localStorage.getItem('current_tenant')!);
      const tenants = JSON.parse(localStorage.getItem('tenants') ?? '[]');
      return (
        current.platform_name ??
        tenants.find((t: { key: string }) => t.key === current.key)
          ?.platform_name
      );
    });
    await navbarPage.openProfileDropdown();
    await page
      .getByRole('menu', { name: 'More options' })
      .getByText(platformName, { exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'User Profile' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await dialog
      .getByRole('button', { name: 'Organization', exact: true })
      .click();

    const helpSwitch = dialog.getByRole('switch', {
      name: /help center visibility/i,
    });
    await expect(helpSwitch).toHaveAttribute('aria-checked', 'true', {
      timeout: 15_000,
    });
    await expect(
      dialog.getByText('ibl.ai/support', { exact: true }),
    ).toBeVisible();
  });
});
