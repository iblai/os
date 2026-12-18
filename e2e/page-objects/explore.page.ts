import { Page, Locator, expect } from '@playwright/test';
import { isVisibleWithin } from '../utils/resilient';

export class ExplorePage {
  readonly page: Page;

  readonly heading: Locator;
  /**
   * The always-rendered page title/description `<h1>` ("Discover and create
   * agents …"). Unlike `heading` (the "All Agents" `<h2>`, which is
   * a data-conditional SECTION heading that disappears when
   * `DefaultMentorsSection` renders `<EmptyState />`), this `<h1>` renders as
   * soon as `ExplorePageContent` mounts — so it's the correct signal for
   * "page title is shown".
   */
  readonly pageTitle: Locator;
  readonly searchInput: Locator;
  readonly mentorCards: Locator;
  readonly agentCards: Locator;
  readonly defaultToggles: Locator;
  readonly markedDefaultToggles: Locator;
  readonly seeMoreButton: Locator;
  readonly featuredSection: Locator;
  readonly favoritesSection: Locator;
  readonly createCustomMentorButton: Locator;
  readonly llmFilterTrigger: Locator;
  readonly subjectFilterTrigger: Locator;
  readonly typeFilterTrigger: Locator;
  readonly createdByFilterTrigger: Locator;
  readonly clearFiltersButton: Locator;
  /** The "×" inside the search box; only rendered once there is a query. */
  readonly clearSearchButton: Locator;
  /** One-click Featured filter chip (`aria-pressed` reflects its state). */
  readonly featuredToggle: Locator;
  /** Page-header "Create Agent" CTA (only for users allowed to create). */
  readonly headerCreateAgentButton: Locator;
  /**
   * `DefaultMentorsSection` short-circuits to `<EmptyState />` (rendered by
   * `app/.../explore/_components/empty-state.tsx`) when the mentors query
   * returns zero results AND is not loading. Test environments with no
   * seeded mentors hit this path and should not be treated as a code bug.
   */
  readonly emptyState: Locator;
  /**
   * Always-rendered page chrome: the scrollable
   * `<div id="main-content" aria-label="Agent exploration page">` wraps
   * the entire ExplorePageContent tree (the shared `<main>` landmark in
   * app-layout carries no accessible name), so its visibility confirms
   * the page mounted regardless of how the inner data query resolved.
   */
  readonly main: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /all agents/i });
    this.pageTitle = page.getByRole('heading', {
      level: 1,
      name: /discover and create/i,
    });
    this.searchInput = page.getByPlaceholder(/search/i);
    this.mentorCards = page.getByRole('listitem', {
      name: /^explore agent:/i,
    });
    // Every agent card carries this label (mentor-card-with-star.tsx), whereas
    // only the Default Agents section labels its role=listitem wrapper — so
    // `mentorCards` sees that section alone and misses pins in Favorites,
    // Custom and Featured.
    this.agentCards = page.locator('[aria-label^="Explore agent:"]');
    this.defaultToggles = page.locator('[data-default-toggle]');
    // One agent can be listed in several sections (Starred, Featured, Custom,
    // All), so a single default marks one pin per listing, not one in total.
    this.markedDefaultToggles = page.locator(
      '[data-default-toggle][aria-pressed="true"]',
    );
    this.seeMoreButton = page
      .getByRole('button', { name: /load more|see more/i })
      .first();
    this.featuredSection = page.getByRole('region', { name: /featured/i }).or(
      page
        .getByText(/featured/i)
        .locator('..')
        .locator('..'),
    );
    this.favoritesSection = page
      .getByRole('list', { name: 'Favorite agents', exact: true })
      .or(
        page
          .getByText(/favorites/i)
          .locator('..')
          .locator('..'),
      );
    this.createCustomMentorButton = page
      .getByRole('button', { name: 'Create Custom Agent', exact: true })
      .or(page.getByRole('button', { name: /^create\s+custom\s+agent$/i }));
    this.llmFilterTrigger = page
      .getByRole('button', { name: /llm.*provider|provider/i })
      .first();
    this.subjectFilterTrigger = page
      .getByRole('button', { name: /subject/i })
      .first();
    this.typeFilterTrigger = page
      .getByRole('button', { name: /^type$/i })
      .first();
    this.createdByFilterTrigger = page
      .getByRole('button', { name: /created by/i })
      .first();
    this.clearFiltersButton = page.getByRole('button', { name: /clear all/i });
    this.clearSearchButton = page.getByRole('button', {
      name: 'Clear search',
      exact: true,
    });
    this.featuredToggle = page.getByRole('button', {
      name: 'Featured',
      exact: true,
    });
    this.headerCreateAgentButton = page.getByRole('button', {
      name: 'Create new agent',
      exact: true,
    });
    // Empty-state text rendered by `EmptyState` when DefaultMentorsSection
    // has nothing to show.
    this.emptyState = page.getByText(/sorry, no agents found/i);
    this.main = page.getByLabel('Agent exploration page');
  }

  async search(query: string): Promise<void> {
    await expect(this.searchInput).toBeVisible({ timeout: 10_000 });
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(500);
  }

  async starFirstMentor(): Promise<void> {
    const starButton = this.page
      .getByRole('button', { name: 'Add to favorites', exact: true })
      .first();
    await expect(starButton).toBeVisible({ timeout: 10_000 });
    await starButton.click();
  }

  async selectOption(optionName: string | RegExp): Promise<void> {
    const option = this.page.getByRole('option', { name: optionName });
    const menuItem = this.page.getByRole('menuitem', { name: optionName });
    const visible = await isVisibleWithin(option, 3_000);
    if (visible) {
      await option.click();
    } else {
      await expect(menuItem).toBeVisible({ timeout: 3_000 });
      await menuItem.click();
    }
  }

  defaultToggleFor(card: Locator): Locator {
    return card.locator('[data-default-toggle]');
  }

  /**
   * Names of the agents currently marked as the default. One agent listed in
   * several sections contributes its name once per listing, so a correct
   * default yields a single distinct name.
   */
  async markedDefaultAgentNames(): Promise<string[]> {
    const total = await this.agentCards.count();
    const names: string[] = [];
    for (let i = 0; i < total; i++) {
      const card = this.agentCards.nth(i);
      const marked = await card
        .locator('[data-default-toggle][aria-pressed="true"]')
        .count();
      if (marked > 0) {
        const label = await card.getAttribute('aria-label');
        if (label) names.push(label);
      }
    }
    return names;
  }

  async clickFirstMentorCard(): Promise<void> {
    await expect(this.mentorCards.first()).toBeVisible({ timeout: 15_000 });
    await this.mentorCards.first().click();
  }
}
