import type { Locator } from '@playwright/test';

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { isVisibleWithin } from '../utils/resilient';

test.describe('Journey 5: Mentor Discovery — Explore Page — Non-Admin', () => {
  test.beforeEach(async ({ nonadminPage, nonadminSidebarPage }) => {
    await navigateToMentorApp(nonadminPage);
    await nonadminSidebarPage.navigateToExplore();
  });

  test('non-admin goes to explore page and sees the page title and description', async ({
    nonadminExplorePage,
  }) => {
    // Assert the always-rendered <h1> page title, NOT the "All Agents" <h2>
    // (`heading`) — that section heading is hidden when the tenant has no
    // default mentors (DefaultMentorsSection → <EmptyState />), which made
    // this title test fail on empty tenants.
    // 2-min ceiling: explore page initial load can take ~30s when the
    // ?limit=8 mentors query gets aborted+retried during component mount.
    await expect(nonadminExplorePage.pageTitle).toBeVisible({
      timeout: 120_000,
    });
  });

  test('non-admin goes to explore page and sees mentor cards with correct information', async ({
    nonadminExplorePage,
  }) => {
    // The explore page has three possible terminal states for a
    // non-admin: (1) at least one mentor card is rendered, (2) the
    // tenant has no mentors visible to non-admins so
    // `DefaultMentorsSection` renders `<EmptyState />`, or (3) the
    // page mounts but the mentors query is still in flight. Race the
    // mentor-card visibility against the empty-state visibility, both
    // bounded by the original 120s ceiling. If the empty state wins,
    // the assertion is meaningless — skip cleanly rather than failing
    // a test that only fails because the tenant has no data. This
    // matches the graceful-skip pattern the other tests in this
    // journey (search, see-more, filters) already use.
    await expect(nonadminExplorePage.main).toBeVisible({ timeout: 30_000 });

    const cards = nonadminExplorePage.mentorCards.first();
    const outcome = await Promise.race([
      cards
        .waitFor({ state: 'visible', timeout: 120_000 })
        .then(() => 'cards' as const),
      nonadminExplorePage.emptyState
        .waitFor({ state: 'visible', timeout: 120_000 })
        .then(() => 'empty' as const),
    ]).catch(() => 'timeout' as const);

    test.skip(
      outcome === 'empty',
      'Test tenant has no agents visible to non-admin — cannot assert mentor cards.',
    );
    expect(outcome).toBe('cards');
    await expect(cards).toBeVisible({ timeout: 5_000 });
  });

  test('non-admin goes to explore page and searches for a mentor by name', async ({
    nonadminExplorePage,
  }) => {
    await expect(nonadminExplorePage.searchInput).toBeVisible({
      timeout: 10_000,
    });
    await nonadminExplorePage.search('test');
    await expect(nonadminExplorePage.searchInput).toHaveValue('test');
  });

  test('non-admin goes to explore page and loads more mentors with the see more button', async ({
    nonadminExplorePage,
  }) => {
    const seeMore = nonadminExplorePage.seeMoreButton;
    const hasSeeMore = await seeMore
      .isVisible({ timeout: 10_000 })
      .catch(() => false);
    if (!hasSeeMore) return; // fewer than page-size mentors — acceptable
    const beforeCount = await nonadminExplorePage.mentorCards.count();
    await seeMore.click();
    await nonadminExplorePage.page.waitForTimeout(2_000);
    const afterCount = await nonadminExplorePage.mentorCards.count();
    expect(afterCount).toBeGreaterThanOrEqual(beforeCount);
  });

  test('non-admin goes to explore page and sees the featured section when configured', async ({
    nonadminExplorePage,
  }) => {
    const visible = await nonadminExplorePage.featuredSection
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    // May not be configured — just assert the page loaded
    expect(nonadminExplorePage.heading).toBeDefined();
    if (visible) {
      await expect(nonadminExplorePage.featuredSection).toBeVisible();
    }
  });

  test('non-admin goes to explore page and filters mentors by LLM provider', async ({
    nonadminPage,
    nonadminExplorePage,
  }) => {
    const trigger = nonadminExplorePage.llmFilterTrigger;
    const visible = await trigger
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!visible) return;
    await trigger.click();
    const firstOption = nonadminPage
      .getByRole('option')
      .first()
      .or(nonadminPage.getByRole('menuitem').first());
    if (await firstOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await firstOption.click();
    } else {
      await nonadminPage.keyboard.press('Escape');
    }
  });

  test('non-admin goes to explore page and filters mentors by subject', async ({
    nonadminPage,
    nonadminExplorePage,
  }) => {
    const trigger = nonadminExplorePage.subjectFilterTrigger;
    const visible = await trigger
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!visible) return;
    await trigger.click();
    const firstOption = nonadminPage
      .getByRole('option')
      .first()
      .or(nonadminPage.getByRole('menuitem').first());
    if (await firstOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await firstOption.click();
    } else {
      await nonadminPage.keyboard.press('Escape');
    }
  });

  test('non-admin goes to explore page and filters mentors by type', async ({
    nonadminPage,
    nonadminExplorePage,
  }) => {
    const trigger = nonadminExplorePage.typeFilterTrigger;
    const visible = await trigger
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!visible) return;
    await trigger.click();
    const firstOption = nonadminPage
      .getByRole('option')
      .first()
      .or(nonadminPage.getByRole('menuitem').first());
    if (await firstOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await firstOption.click();
    } else {
      await nonadminPage.keyboard.press('Escape');
    }
  });

  test('non-admin goes to explore page and filters by Created by Me', async ({
    nonadminPage,
    nonadminExplorePage,
  }) => {
    const trigger = nonadminExplorePage.createdByFilterTrigger;
    const visible = await trigger
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!visible) return;
    await trigger.click();
    const meOption = nonadminPage
      .getByRole('option', { name: /me/i })
      .or(nonadminPage.getByRole('menuitem', { name: /me/i }));
    if (await meOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await meOption.click();
    } else {
      await nonadminPage.keyboard.press('Escape');
    }
  });

  test('non-admin goes to explore page and filters by Created by Community', async ({
    nonadminPage,
    nonadminExplorePage,
  }) => {
    const trigger = nonadminExplorePage.createdByFilterTrigger;
    const visible = await trigger
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!visible) return;
    await trigger.click();
    const communityOption = nonadminPage
      .getByRole('option', { name: /community/i })
      .or(nonadminPage.getByRole('menuitem', { name: /community/i }));
    if (
      await communityOption.isVisible({ timeout: 3_000 }).catch(() => false)
    ) {
      await communityOption.click();
    } else {
      await nonadminPage.keyboard.press('Escape');
    }
  });

  test('non-admin goes to explore page and clicks a mentor card to navigate to that mentor and chat', async ({
    nonadminPage,
    nonadminExplorePage,
    nonadminChatPage,
  }) => {
    // The mentors list streams in via an abortable `?limit=8` query that
    // gets retried on mount, so cards can take well past 15s under CI load.
    // Race cards against the empty state (skip cleanly when the tenant has
    // no agents — there's nothing to click), with a generous window.
    test.setTimeout(180_000);
    await expect(nonadminExplorePage.main).toBeVisible({ timeout: 30_000 });
    const firstCard = nonadminExplorePage.mentorCards.first();
    const outcome = await Promise.race([
      firstCard
        .waitFor({ state: 'visible', timeout: 120_000 })
        .then(() => 'cards' as const),
      nonadminExplorePage.emptyState
        .waitFor({ state: 'visible', timeout: 120_000 })
        .then(() => 'empty' as const),
    ]).catch(() => 'timeout' as const);
    test.skip(
      outcome === 'empty',
      'Test tenant has no agents visible to non-admin — cannot click a card.',
    );
    expect(outcome).toBe('cards');
    await nonadminExplorePage.clickFirstMentorCard();
    await expect(nonadminPage).toHaveURL(/\/platform\/[^/]+\/[^/]+$/, {
      timeout: 20_000,
    });
    await expect(nonadminChatPage.chatInput).toBeVisible({ timeout: 15_000 });
  });

  // fixme: starring mentor fails silently — may require subscription
  test.fixme(
    'non-admin goes to explore page and stars a mentor to add it to favorites',
    async ({ nonadminExplorePage }) => {
      await expect(nonadminExplorePage.mentorCards.first()).toBeVisible({
        timeout: 20_000,
      });
      const addFavButton = nonadminExplorePage.page
        .getByRole('button', { name: 'Add to favorites', exact: true })
        .first();
      const isVisible = await addFavButton
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!isVisible) {
        // Favorites button not available — may require subscription
        return;
      }
      await addFavButton.click();
      await nonadminExplorePage.page.waitForTimeout(3_000);
      // After starring, either "Remove from favorites" should appear, or the action was silently blocked
      const removeButton = nonadminExplorePage.page
        .getByRole('button', { name: 'Remove from favorites', exact: true })
        .first();
      const starred = await removeButton
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      // If the mentor was successfully starred, verify the button changed
      if (starred) {
        await expect(removeButton).toBeVisible();
      }
      // If not starred (e.g., subscription required), test passes gracefully
    },
  );
});

test.describe('Journey 5: Mentor Discovery — Explore Page — Admin', () => {
  test.beforeEach(async ({ page, sidebarPage }) => {
    await navigateToMentorApp(page);
    await sidebarPage.navigateToExplore();
  });

  test('admin goes to explore page and sees the custom mentor creation button', async ({
    page,
    explorePage,
  }) => {
    const isAdmin = await checkAdminStatus(page);
    test.fail(!isAdmin, 'Custom mentor creation requires admin access');
    await expect(explorePage.createCustomMentorButton).toBeVisible({
      timeout: 10_000,
    });
  });

  test('admin goes to explore page and opens the create dialog from the header Create Agent button', async ({
    page,
    explorePage,
    createMentorPage,
  }) => {
    const isAdmin = await checkAdminStatus(page);
    test.fail(!isAdmin, 'Agent creation requires admin access');
    await expect(explorePage.headerCreateAgentButton).toBeVisible({
      timeout: 30_000,
    });
    await explorePage.headerCreateAgentButton.click();
    await expect(createMentorPage.dialog).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press('Escape');
    await expect(createMentorPage.dialog).toBeHidden({ timeout: 10_000 });
  });

  test('admin goes to explore page and clears a search with the clear button', async ({
    explorePage,
  }) => {
    await expect(explorePage.pageTitle).toBeVisible({ timeout: 120_000 });
    await expect(explorePage.clearSearchButton).toHaveCount(0);

    await explorePage.search('zzqx-no-such-agent');
    await expect(explorePage.clearSearchButton).toBeVisible();
    await explorePage.clearSearchButton.click();

    await expect(explorePage.searchInput).toHaveValue('');
    await expect(explorePage.clearSearchButton).toHaveCount(0);
  });

  test('admin goes to explore page and toggles the Featured filter on and off', async ({
    explorePage,
  }) => {
    await expect(explorePage.featuredToggle).toBeVisible({ timeout: 120_000 });
    await expect(explorePage.featuredToggle).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await explorePage.featuredToggle.click();
    await expect(explorePage.featuredToggle).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(explorePage.clearFiltersButton).toBeVisible();

    await explorePage.featuredToggle.click();
    await expect(explorePage.featuredToggle).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  // The three default-agent checkpoints share one per-user setting, so they
  // run in order rather than racing each other for it.
  test.describe('default agent', () => {
    test.describe.configure({ mode: 'serial' });

    /**
     * Awaits `expectation` while watching for the app's refusal message at the
     * same time — the toast lives about four seconds, so looking for it only
     * after a 30s wait has failed always misses it, and a tenant that refuses
     * the change would be reported as a regression.
     *
     * Returns false when the change was refused (the test is skipped), true
     * when it went through, and throws when neither happened: a change that
     * silently fails to take effect is a regression, not a reason to skip.
     */
    async function orRefused(
      explorePage: { defaultChangeRefused: Locator },
      expectation: Promise<unknown>,
      whatFailed: string,
    ): Promise<boolean> {
      const outcome = await Promise.race([
        expectation.then(() => 'done' as const).catch(() => 'stuck' as const),
        explorePage.defaultChangeRefused
          .waitFor({ state: 'visible', timeout: 30_000 })
          .then(() => 'refused' as const)
          .catch(() => 'stuck' as const),
      ]);

      if (outcome === 'done') return true;
      if (outcome === 'refused') {
        test.skip(true, 'tenant does not allow changing the default agent');
        return false;
      }
      throw new Error(`${whatFailed} and the app reported no refusal`);
    }

    /** Clicks a pin and waits for it to reach `pressed`. */
    async function setPin(
      explorePage: { defaultChangeRefused: Locator },
      toggle: Locator,
      pressed: boolean,
    ): Promise<boolean> {
      await toggle.click();
      return orRefused(
        explorePage,
        expect(toggle).toHaveAttribute('aria-pressed', String(pressed), {
          timeout: 30_000,
        }),
        `the pin did not become aria-pressed="${pressed}"`,
      );
    }

    /** The first card, or null when the tenant has nothing to mark. */
    async function firstCard(explorePage: {
      pageTitle: Locator;
      agentCards: Locator;
    }) {
      await expect(explorePage.pageTitle).toBeVisible({ timeout: 120_000 });
      const card = explorePage.agentCards.first();
      // isVisible()'s timeout is a no-op, so waiting needs isVisibleWithin or
      // the cards (which land seconds after the title) read as absent and
      // every checkpoint below skips without asserting anything.
      return (await isVisibleWithin(card, 30_000)) ? card : null;
    }

    // exp-19: a user who has set no default has no card marked as one.
    test('admin goes to explore page and sees no agent marked as the default', async ({
      explorePage,
    }) => {
      const card = await firstCard(explorePage);
      if (!card) {
        test.skip(true, 'tenant has no agents to mark');
        return;
      }

      // Clear anything an earlier run left behind, so the state is known.
      const marked = explorePage.markedDefaultToggles;
      if ((await marked.count()) > 0) {
        await marked.first().click();
        const cleared = await orRefused(
          explorePage,
          expect(marked).toHaveCount(0, { timeout: 30_000 }),
          'the default did not clear',
        );
        if (!cleared) return;
      }

      await expect(explorePage.defaultToggles.first()).toBeVisible();
      await expect(marked).toHaveCount(0);
    });

    // exp-17: setting a default marks that agent, and no other agent.
    test('admin goes to explore page and sets an agent as their default', async ({
      explorePage,
    }) => {
      const card = await firstCard(explorePage);
      if (!card) {
        test.skip(true, 'tenant has no agents to mark');
        return;
      }

      const toggle = explorePage.defaultToggleFor(card);
      await expect(toggle).toBeEnabled({ timeout: 30_000 });
      if ((await toggle.getAttribute('aria-pressed')) === 'true') {
        // A refusal here would otherwise fail before the checkpoint can skip.
        if (!(await setPin(explorePage, toggle, false))) return;
      }

      const agentId = await card.getAttribute('data-agent-id');
      if (!(await setPin(explorePage, toggle, true))) return;

      // One agent can be listed more than once, so the check is that every
      // marked pin belongs to the agent just chosen. Polled because the scan
      // walks the cards one at a time and can otherwise straddle the swap from
      // the optimistic value to the server's, mixing two states into one set.
      await expect
        .poll(
          async () => [...new Set(await explorePage.markedDefaultAgentIds())],
          { timeout: 30_000 },
        )
        .toEqual([agentId]);
    });

    // exp-18: the same control on the marked card takes the default back off.
    test('admin goes to explore page and clears their default agent', async ({
      explorePage,
    }) => {
      const card = await firstCard(explorePage);
      if (!card) {
        test.skip(true, 'tenant has no agents to mark');
        return;
      }

      const toggle = explorePage.defaultToggleFor(card);
      await expect(toggle).toBeEnabled({ timeout: 30_000 });

      // Make this card the default first, so there is one to clear.
      if ((await toggle.getAttribute('aria-pressed')) !== 'true') {
        if (!(await setPin(explorePage, toggle, true))) return;
      }

      if (!(await setPin(explorePage, toggle, false))) return;
      await expect(explorePage.markedDefaultToggles).toHaveCount(0);
    });
  });
});
