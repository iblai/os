import type { Page, Route } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

/**
 * Journey 109: Your Activity (iblai-platform#2765)
 *
 * A trophy button in the header, just left of Incognito, opens the user's
 * activity: their current chat streak in a ring beside their best one, and
 * three numbers for the last 30 days (Active Days, Messages, Tokens). The days
 * come from llm-usage (`trace_name=chat`, one row per day); Messages and
 * Tokens load only when the panel is first opened, from my-chat-history (every
 * page, summed) and llm-usage (`total_tokens`).
 *
 * Every request is mocked so the streak and numbers are known exactly; the
 * test account's real history changes daily. Needs the @iblai/iblai-js
 * release that ships `YourActivityButton`.
 *
 * Checkpoints: ya-01 trophy sits left of Incognito with the header's gap,
 * ya-02 tooltip and name, ya-03 the panel shows the streak and the 30-day
 * numbers, ya-04 the 30-day numbers load on first open only, ya-05 the best
 * streak shows beside a shorter one and alone when none is running, ya-06
 * Escape and an outside click close it, ya-07 no trophy without a chat in the
 * last 30 days, ya-08 the header's buttons are evenly spaced.
 */

const LLM_USAGE = '**/analytics/llm-usage/**';
const CHAT_HISTORY = '**/my-chat-history/**';

function utcDay(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

const run = (from: number, length: number) =>
  Array.from({ length }, (_, i) => utcDay(from + i));

/** A 16-day streak ending today (the best one), plus an older 3-day run. */
const ACTIVE_DAYS = [...run(-15, 16), ...run(-25, 3)];
/** A 5-day streak ending today, under an older 12-day best. */
const UNDER_BEST_DAYS = [...run(-27, 12), ...run(-4, 5)];
/** A 14-day run that ended a week ago: no streak is running. */
const ENDED_DAYS = run(-20, 14);

type Mocks = { chatHistoryCalls: number; days: string[] };

async function mockActivity(page: Page, days = ACTIVE_DAYS): Promise<Mocks> {
  const mocks: Mocks = { chatHistoryCalls: 0, days };
  await page.route(LLM_USAGE, (route: Route) => {
    const params = new URL(route.request().url()).searchParams;
    if (
      params.get('trace_name') === 'chat' &&
      params.get('granularity') === 'day'
    ) {
      return route.fulfill({
        json: {
          resource: 'metrics',
          data: mocks.days.map((date, i) => ({
            time_dimension: date,
            sum_count: 10 + i,
          })),
        },
      });
    }
    return route.fulfill({
      json: {
        resource: 'metrics',
        data: [
          { sum_totalCost: 1.5, sum_totalTokens: 131_200_000, sum_count: 2201 },
        ],
      },
    });
  });
  await page.route(CHAT_HISTORY, async (route: Route) => {
    const params = new URL(route.request().url()).searchParams;
    // The sidebar reads my-chat-history too; only the panel's 30-day range is ours.
    if (params.get('start_date') !== utcDay(-29)) return route.fallback();
    mocks.chatHistoryCalls++;
    const pageNo = Number(params.get('page') ?? 1);
    // Held back a moment so the placeholders are on screen when checked.
    await new Promise((r) => setTimeout(r, 800));
    const results =
      pageNo === 1
        ? [{ message_count_human: 200 }, { message_count_human: 100 }]
        : [{ message_count_human: 11 }];
    return route.fulfill({
      json: { count: 3, next: null, previous: null, results },
    });
  });
  return mocks;
}

const trophy = (page: Page) => page.getByTestId('your-activity-trigger');
const panel = (page: Page) => page.getByTestId('your-activity-panel');

async function openApp(page: Page) {
  await navigateToMentorApp(page);
  await waitForPageReady(page);
  await expect(trophy(page)).toBeVisible({ timeout: 30_000 });
}

test.describe('Journey 109: Your Activity', () => {
  test('ya-01 user sees the trophy just left of Incognito', async ({
    page,
  }) => {
    await mockActivity(page);
    await openApp(page);
    const a = (await trophy(page).boundingBox())!;
    expect(a.width).toBe(40);
    expect(a.height).toBe(40);
    // The privacy toggle shows only where the tenant allows Incognito; the
    // trophy always sits right before whatever comes next in the header.
    const next = await trophy(page).evaluate((el) => {
      const n = el.nextElementSibling as HTMLElement;
      const r = n.getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        height: r.height,
        hasPrivacy: !!n.querySelector('[data-testid="chat-privacy-toggle"]'),
      };
    });
    expect(Math.round(next.x - (a.x + a.width))).toBe(8);
    expect(Math.round(a.y + a.height / 2)).toBe(
      Math.round(next.y + next.height / 2),
    );
    expect(next.hasPrivacy).toBe(
      (await page.getByTestId('chat-privacy-toggle').count()) > 0,
    );
  });

  test('ya-02 user hovers the trophy and reads its name', async ({ page }) => {
    await mockActivity(page);
    await openApp(page);
    await expect(trophy(page)).toHaveAccessibleName('Your Activity');
    await trophy(page).hover();
    await expect(page.getByRole('tooltip')).toHaveText('Your Activity');
  });

  test('ya-03 user opens the trophy and sees the streak and the 30-day numbers', async ({
    page,
  }) => {
    await mockActivity(page);
    await openApp(page);
    await trophy(page).click();
    const p = panel(page);
    await expect(p).toBeVisible();
    await expect(p).toContainText('Current Streak');
    await expect(p.getByTestId('your-activity-streak')).toHaveText('16 Days');
    await expect(p).toContainText('Today Is Counted');
    // The running streak is the best one, so it is marked instead of repeated.
    await expect(p.getByTestId('your-activity-best')).toHaveCount(0);
    await p.getByTestId('your-activity-best-mark').hover();
    await expect(page.getByRole('tooltip')).toHaveText(
      'This is your best streak',
    );
    await expect(p).toContainText('Last 30 Days');
    const stats = p.getByTestId('your-activity-stats');
    await expect(stats).toContainText('Active Days19 / 30');
    await expect(stats).toContainText('Messages311');
    await expect(stats).toContainText('Tokens131.2M');
    await expect(p).not.toContainText('$');
  });

  test('ya-04 the 30-day numbers load only when the panel is first opened', async ({
    page,
  }) => {
    const mocks = await mockActivity(page);
    await openApp(page);
    expect(mocks.chatHistoryCalls).toBe(0);
    await trophy(page).click();
    await expect(
      panel(page).locator('[data-slot="skeleton"]').first(),
    ).toBeVisible();
    await expect(panel(page).getByTestId('your-activity-stats')).toContainText(
      '311',
    );
    expect(mocks.chatHistoryCalls).toBe(2);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await trophy(page).click();
    await expect(panel(page).getByTestId('your-activity-stats')).toContainText(
      '311',
    );
    await expect(panel(page).locator('[data-slot="skeleton"]')).toHaveCount(0);
  });

  test('ya-05 the best streak shows beside a shorter one, and alone when none is running', async ({
    page,
  }) => {
    const mocks = await mockActivity(page, UNDER_BEST_DAYS);
    await openApp(page);
    await trophy(page).click();
    const p = panel(page);
    await expect(p.getByTestId('your-activity-streak')).toHaveText('5 Days');
    await expect(p.getByTestId('your-activity-best')).toHaveText(
      'Best Streak12 Days',
    );
    await expect(p.getByTestId('your-activity-best-mark')).toHaveCount(0);

    mocks.days = ENDED_DAYS;
    await page.reload();
    await waitForPageReady(page);
    await trophy(page).click();
    await expect(p.getByTestId('your-activity-streak')).toHaveText('14 Days');
    await expect(p).toContainText('Best Streak');
    await expect(p).not.toContainText('Current Streak');
    await expect(p).not.toContainText('Today Is Counted');
    // A streak is never shown as 0 days.
    await expect(p).not.toContainText(/\b0 Days?\b/);
  });

  test('ya-06 Escape and a click outside close the panel', async ({ page }) => {
    await mockActivity(page);
    await openApp(page);
    await trophy(page).click();
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(trophy(page)).toBeFocused();
    await trophy(page).click();
    await expect(panel(page)).toBeVisible();
    await page.mouse.click(200, 600);
    await expect(panel(page)).toBeHidden();
  });

  test('ya-07 no trophy without a chat in the last 30 days', async ({
    page,
  }) => {
    await mockActivity(page, [utcDay(-60), utcDay(-59)]);
    const answered = page.waitForResponse(
      (r) =>
        r.url().includes('/analytics/llm-usage/') &&
        r.url().includes('trace_name=chat'),
    );
    await navigateToMentorApp(page);
    await waitForPageReady(page);
    await answered;
    await expect(
      page
        .getByTestId('credit-balance-trigger')
        .or(page.getByRole('button', { name: /notification/i }))
        .first(),
    ).toBeVisible();
    // The trophy would render right after this answer; give React a beat.
    await page.waitForTimeout(1_500);
    await expect(trophy(page)).toHaveCount(0);
  });

  test('ya-08 the header buttons are evenly spaced', async ({ page }) => {
    await mockActivity(page);
    await openApp(page);
    const gaps = await page.locator('[data-tour="profile"]').evaluate((el) => {
      const boxes = [...el.parentElement!.children]
        .map((c) => c.getBoundingClientRect())
        .filter((r) => r.width > 0);
      return boxes.slice(1).map((r, i) => Math.round(r.left - boxes[i].right));
    });
    expect(gaps.length).toBeGreaterThanOrEqual(3);
    expect(new Set(gaps).size, `header gaps: ${gaps}`).toBe(1);
  });
});
