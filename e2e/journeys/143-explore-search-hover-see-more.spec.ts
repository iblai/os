/**
 * Journey 143 — Explore: searching, the hovered card and See more (#3375)
 *
 * The agent search is answered by the test, the way the server answers it
 * (substring match, offset paging, a 400 for a limit above 100), so the
 * number of agents and the timing of each answer are fixed.
 */

import type { Page } from '@playwright/test';

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

const SEARCH = /\/api\/ai-search\/mentors\/\?/;
const SERVER_LIMIT = 100;
const NOTHING_FOUND = /no agents (match|found)/i;

const agent = (name: string, i: number) => ({
  id: 880000 + i,
  unique_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  name,
  description: `E2E mocked agent ${name}`,
});

async function mockSearch(page: Page, names: string[]) {
  const agents = names.map(agent);
  const state = {
    agents,
    held: new Map<string, { release: () => void; seen: boolean }>(),
    hold(query: string) {
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      const entry = { release, seen: false, released };
      this.held.set(query, entry);
      return entry;
    },
  };
  await page.route(SEARCH, async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const query = (params.get('query') ?? '').toLowerCase();
    const held = state.held.get(query) as
      | { seen: boolean; released: Promise<void> }
      | undefined;
    if (held) {
      held.seen = true;
      await held.released;
    }
    const limit = Number(params.get('limit') ?? 12);
    const offset = Number(params.get('offset') ?? 0);
    if (limit > SERVER_LIMIT) {
      return route.fulfill({
        status: 400,
        json: {
          error: 'Invalid parameters',
          details: {
            limit: ['Ensure this value is less than or equal to 100.'],
          },
        },
      });
    }
    const matches =
      params.get('featured') === 'true'
        ? []
        : agents.filter((a) => a.name.toLowerCase().includes(query));
    await route.fulfill({
      json: {
        count: matches.length,
        next: offset + limit < matches.length ? 'more' : null,
        previous: null,
        results: matches.slice(offset, offset + limit),
        facets: {},
      },
    });
  });
  return state;
}

async function openExplore(page: Page) {
  await navigateToMentorApp(page);
  const [, , tenant, mentor] = new URL(page.url()).pathname.split('/');
  await page.goto(`/platform/${tenant}/${mentor}/explore`);
  const list = page.getByTestId('all-mentors-card-list');
  await expect(list).toBeVisible({ timeout: 45_000 });
  return list;
}

/** Records whether the page ever says nothing matched, however briefly. */
async function watchForNothingFound(page: Page) {
  await page.evaluate((source) => {
    const w = window as unknown as {
      __nothing: boolean;
      __observer?: MutationObserver;
    };
    w.__observer?.disconnect();
    const check = () => {
      const text = document.getElementById('main-content')?.innerText ?? '';
      if (new RegExp(source, 'i').test(text)) w.__nothing = true;
    };
    w.__nothing = false;
    w.__observer = new MutationObserver(check);
    w.__observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    check();
  }, NOTHING_FOUND.source);
  return () =>
    page.evaluate(
      () => (window as unknown as { __nothing: boolean }).__nothing,
    );
}

test.describe('Journey 143: Explore search, card hover and See more', () => {
  test.setTimeout(180_000);

  test('a held search never says no agents match, the results belong to what was typed, and "nothing" is said only after the answer', async ({
    page,
  }) => {
    const search = await mockSearch(page, [
      'Alpha One',
      'Alpha Two',
      'Zulu Tutor',
    ]);
    const list = await openExplore(page);
    const input = page.locator('#mentor-search');
    const cards = list.getByRole('listitem');

    const typeHeld = async (query: string) => {
      const held = search.hold(query);
      const saidNothing = await watchForNothingFound(page);
      await input.fill(query);
      await expect.poll(() => held.seen, { timeout: 15_000 }).toBe(true);
      await page.waitForTimeout(1_500);
      return { held, saidNothing };
    };

    const first = await typeHeld('alpha');
    expect(await first.saidNothing()).toBe(false);
    first.held.release();
    await expect(page.getByText('2 agents match your search.')).toBeVisible();
    await expect(cards).toHaveCount(2);
    await expect(cards.filter({ hasText: 'Alpha' })).toHaveCount(2);

    const none = await typeHeld('qqqq');
    expect(await none.saidNothing()).toBe(false);
    none.held.release();
    await expect(page.getByText(NOTHING_FOUND).first()).toBeVisible();

    // From a "nothing found" answer to a search that does have matches.
    await page.waitForTimeout(500);
    const after = search.hold('zulu');
    await input.fill('zulu');
    await expect.poll(() => after.seen, { timeout: 15_000 }).toBe(true);
    await page.waitForTimeout(1_500);
    await expect(
      page.locator('#main-content').getByText(NOTHING_FOUND),
      'no "nothing found" while this search is unanswered',
    ).toHaveCount(0);
    after.release();
    await expect(page.getByText('1 agent matches your search.')).toBeVisible();
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText('Zulu Tutor');
  });

  test('the mouse resting on the bottom edge of a card leaves it still, and a click opens the agent', async ({
    page,
  }) => {
    const search = await mockSearch(page, ['Edge Agent', 'Other Agent']);
    const list = await openExplore(page);
    const card = list.locator(
      `[data-agent-id="${search.agents[0].unique_id}"]`,
    );
    // Sections above load late and push the card down, so aim until the
    // mouse is still on the card after the layout has had time to change.
    await expect(async () => {
      await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const box = (await card.boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height - 1;
      await page.mouse.move(x, y);
      await page.waitForTimeout(1_500);
      const onCard = await card.evaluate(
        (el, point) => el.contains(document.elementFromPoint(point.x, point.y)),
        { x, y },
      );
      expect(onCard, 'the mouse is on the card').toBe(true);
    }).toPass({ timeout: 30_000 });

    const moved = await card.evaluate(async (el) => {
      const tops: number[] = [];
      const end = performance.now() + 2_000;
      while (performance.now() < end) {
        tops.push(el.getBoundingClientRect().top);
        await new Promise(requestAnimationFrame);
      }
      return Math.max(...tops) - Math.min(...tops);
    });
    expect(moved, 'pixels the card moved while the mouse rested').toBeLessThan(
      0.5,
    );

    await page.mouse.down();
    await page.mouse.up();
    await page.waitForURL(
      (url) => url.href.includes(search.agents[0].unique_id),
      {
        timeout: 15_000,
        waitUntil: 'commit',
      },
    );
  });

  test('with more than 100 agents, See more keeps loading until every agent is listed', async ({
    page,
  }) => {
    const search = await mockSearch(
      page,
      Array.from({ length: 130 }, (_, i) => `Bulk Agent ${i + 1}`),
    );
    const list = await openExplore(page);
    const cards = list.getByRole('listitem');
    const more = page.getByRole('button', { name: 'Load more agents' });
    await expect(cards).toHaveCount(12, { timeout: 30_000 });

    for (let shown = 12; shown < search.agents.length; ) {
      await more.last().click();
      await expect
        .poll(() => cards.count(), {
          timeout: 20_000,
          message: `See more past ${shown} agents`,
        })
        .toBeGreaterThan(shown);
      shown = await cards.count();
    }
    await expect(cards).toHaveCount(search.agents.length);
    await expect(more).toHaveCount(0);
  });
});
