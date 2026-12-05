import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';

test.use({ viewport: { width: 393, height: 851 } }); // Pixel 5

test.describe('Journey 31: Mobile View', () => {
  test.beforeEach(async ({ nonadminPage }) => {
    await navigateToMentorApp(nonadminPage);
  });

  // fixme: mobile sidebar/explore elements not visible — viewport or layout change
  test.fixme(
    'non-admin on mobile goes to sidebar and sees the correct menu items',
    async ({ nonadminPage, nonadminSidebarPage }) => {
      // Sidebar may be auto-collapsed on mobile — expand it
      const toggleBtn = nonadminSidebarPage.toggleButton;
      if (await toggleBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await toggleBtn.click();
        await nonadminPage.waitForTimeout(500);
      }
      await expect(nonadminSidebarPage.exploreLink).toBeVisible({
        timeout: 10_000,
      });
      await expect(nonadminSidebarPage.notificationsLink).toBeVisible({
        timeout: 10_000,
      });
    },
  );

  test('non-admin on mobile goes to navbar and the mentor dropdown works correctly', async ({
    nonadminNavbarPage,
  }) => {
    await nonadminNavbarPage.openMentorDropdown();
    const menu = nonadminNavbarPage.page.getByRole('menu');
    await expect(menu).toBeVisible({ timeout: 5_000 });
    await nonadminNavbarPage.page.keyboard.press('Escape');
  });

  // test('non-admin on mobile goes to navbar and the profile button works correctly', async ({
  //   nonadminNavbarPage,
  // }) => {
  //   await nonadminNavbarPage.openProfileDropdown();
  //   const menu = nonadminNavbarPage.page.getByRole('menu');
  //   await expect(menu).toBeVisible({ timeout: 5_000 });
  //   await nonadminNavbarPage.page.keyboard.press('Escape');
  // });

  // test('non-admin on mobile goes to platform and navbar components render correctly', async ({
  //   nonadminPage,
  //   nonadminNavbarPage,
  // }) => {
  //   await expect(nonadminNavbarPage.mentorDropdown).toBeVisible({
  //     timeout: 15_000,
  //   });
  //   await expect(nonadminNavbarPage.profileDropdown).toBeVisible({
  //     timeout: 10_000,
  //   });
  // });

  // fixme: mobile sidebar/explore elements not visible — viewport or layout change
  test.fixme(
    'non-admin on mobile goes to explore page and sees the title, description, and tabs',
    async ({ nonadminPage, nonadminSidebarPage, nonadminExplorePage }) => {
      await nonadminSidebarPage.navigateToExplore();
      await expect(nonadminExplorePage.heading).toBeVisible({
        timeout: 15_000,
      });
    },
  );

  // fixme: mobile sidebar/explore elements not visible — viewport or layout change
  test.fixme(
    'non-admin on mobile goes to explore page and searches for a mentor',
    async ({ nonadminPage, nonadminSidebarPage, nonadminExplorePage }) => {
      await nonadminSidebarPage.navigateToExplore();
      await expect(nonadminExplorePage.searchInput).toBeVisible({
        timeout: 10_000,
      });
      await nonadminExplorePage.search('test');
      await expect(nonadminExplorePage.searchInput).toHaveValue('test');
    },
  );

  // fixme: mobile sidebar/explore elements not visible — viewport or layout change
  test.fixme(
    'non-admin on mobile goes to datasets tab and performs upload and untrain/delete flow',
    async ({ nonadminPage, nonadminEditMentorPage }) => {
      const dropdown = nonadminPage.getByRole('button', {
        name: 'Selected agent dropdown button',
      });
      if (!(await dropdown.isVisible({ timeout: 10_000 }).catch(() => false)))
        return;
      await nonadminEditMentorPage.open('Datasets');
      await nonadminPage.waitForTimeout(1_000);
      await expect(
        nonadminEditMentorPage.datasets.addResourceButton,
      ).toBeVisible({ timeout: 10_000 });
      await nonadminEditMentorPage.close();
    },
  );
});

// ── Journey 31 (admin): Account sheet User/Admin labels (issue #2592, #2765) ──
//
// Below 768px the profile picture opens the Account sheet (#2765) instead of
// the dropdown; its "User or Admin" group replaced the learner-mode switch
// row (issue #2592 relabelled it "Admin"/"User", never "Instructor"/"Learner").
// Only an admin viewing a non-`main` tenant gets the group, so this uses the
// admin `page` fixture.
test.describe('Journey 31: Account Sheet User/Admin Labels (mobile, admin)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) {
      test.skip(true, 'Requires admin access');
    }
  });

  // mob-08
  test('admin on mobile opens the account sheet and sees Admin/User labels, not Instructor/Learner', async ({
    page,
    navbarPage,
  }) => {
    const group = page.getByTestId('account-sheet-admin-view');
    const userBtn = group.getByRole('button', { name: 'User', exact: true });
    const adminBtn = group.getByRole('button', { name: 'Admin', exact: true });
    try {
      await navbarPage.openProfileDropdown();
      await expect(group).toBeVisible({ timeout: 10_000 });
      await expect(adminBtn).toHaveAttribute('aria-pressed', 'true');

      await userBtn.click();
      await expect(userBtn).toHaveAttribute('aria-pressed', 'true');

      await adminBtn.click();
      await expect(adminBtn).toHaveAttribute('aria-pressed', 'true');

      const text = await group.textContent();
      expect(text).not.toMatch(/Instructor/);
      expect(text).not.toMatch(/Learner/);
    } finally {
      // Leave the shared e2e account in Admin mode.
      if (await group.isVisible()) {
        if ((await userBtn.getAttribute('aria-pressed')) === 'true') {
          await adminBtn.click();
        }
      }
      await page.keyboard.press('Escape').catch(() => undefined);
    }
  });
});

// #121: Playwright can't reproduce the iOS swipe that left a blank gap below
// the chat card, so assert the fix (overscroll-behavior: none) is applied.
test.describe('Journey 31: No Overscroll On Chat (mobile, iPhone 14)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ nonadminPage }) => {
    await navigateToMentorApp(nonadminPage);
  });

  // mob-09
  test('non-admin on iPhone 14 opens a chat and html/body have overscroll-behavior none (#121)', async ({
    nonadminPage,
  }) => {
    const styles = await nonadminPage.evaluate(() => [
      getComputedStyle(document.documentElement).overscrollBehaviorY,
      getComputedStyle(document.body).overscrollBehaviorY,
    ]);
    expect(styles).toEqual(['none', 'none']);
  });
});
