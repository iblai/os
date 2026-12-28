import { test, expect } from '../fixtures/mentor-test';
import type { Page } from '@playwright/test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

/**
 * Journey 122: more than one agent on screen at once.
 *
 * The agent in the URL is the main window — leftmost, never closed, and the
 * only one the address bar names. Other agents open beside it as panels, each
 * one the app's own chat embedded (`lib/agent-panels.ts` builds the address).
 * A panel is a frame rather than a second `<Chat>` because the SDK chat reads
 * its session from one place in the store: two on this page would share a
 * conversation.
 *
 * Conversations need no bookkeeping of their own — the app already keeps a
 * session per `tenant:mentor` — so maximizing is only a change of URL, and
 * these checkpoints assert exactly that: the URL swaps, the old main window
 * takes the panel's slot, and nothing in the session map moves.
 *
 * Desktop-width only for the panel checkpoints: below the width in
 * `capacityFor` nothing is shown beside the main window, which pn-07 pins.
 */

const DESKTOP = { width: 1600, height: 900 };
/**
 * Wide enough for the main window and exactly one panel.
 *
 * The row is measured, not the window: the sidebar and the page's own padding
 * come off first, so a viewport near the threshold can leave no slot at all
 * and take the dock and the picker with it. The tests that use this assert the
 * slot count they expect rather than trusting the arithmetic.
 */
const ONE_SLOT = { width: 1040, height: 844 };

/** The panels the app has stored for this platform, as the app reads them. */
async function storedPanels(page: Page): Promise<unknown> {
  return page.evaluate(() => {
    try {
      return JSON.parse(localStorage.getItem('agent_panels') ?? 'null');
    } catch {
      return null;
    }
  });
}

interface SessionMaps {
  /** What a top-level page reads — the main window's conversations. */
  top: Record<string, string>;
  /** What a same-origin frame reads — each panel's conversations. */
  framed: Record<string, string>;
}

async function storedSessions(page: Page): Promise<SessionMaps> {
  return page.evaluate(() => {
    const read = (key: string): Record<string, string> => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? '{}');
      } catch {
        return {};
      }
    };
    return { top: read('session_id'), framed: read('session_id:framed') };
  });
}

/** `/platform/<org>/<agent>` — the platform this page is on. */
function platformOf(page: Page): string {
  return page.url().split('/')[4] ?? '';
}

/**
 * Opens the first agent the picker still offers, and returns its name — or ''
 * where this platform has none left, which the callers skip on.
 *
 * The picker fetches its list when it opens, so waiting for that to settle is
 * what tells "no agent left to open" from "it has not arrived yet". Asserting
 * a choice is visible instead would make the '' unreachable and every skip
 * behind it dead, failing on a slow or short list after a 30s timeout; trusting
 * the empty line alone would skip on a failed request, with the ledger still
 * claiming the checkpoint. A request that failed says so separately and is
 * raised here rather than read as an answer.
 */
async function waitForPickerList(page: Page): Promise<void> {
  await page.waitForSelector(
    '[data-testid^="agent-picker-choice-"], [data-testid="agent-picker-empty"], [data-testid="agent-picker-error"]',
  );
  if (await page.getByTestId('agent-picker-error').isVisible()) {
    throw new Error('the agent picker could not load its list');
  }
}

async function openAgent(page: Page): Promise<string> {
  await page.getByTestId('agent-picker-open').click();
  await waitForPickerList(page);
  const choice = page.getByTestId(/^agent-picker-choice-/).first();
  if ((await choice.count()) === 0) {
    await page.keyboard.press('Escape');
    return '';
  }
  const name = (await choice.textContent())?.trim() ?? '';
  await choice.click();
  return name;
}

test.describe('Journey 122: agent panels', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await navigateToMentorApp(page);
    await waitForPageReady(page);
  });

  // pn-01
  test('the chat offers to open another agent beside the one in the URL', async ({
    page,
  }) => {
    await expect(page.getByTestId('main-window')).toBeVisible();
    await expect(page.getByTestId('agent-picker-open')).toBeVisible();
  });

  // pn-02 — the agent in the URL is never offered: its conversation is keyed
  // by agent, so a second view of it would be one thread shown twice.
  test('the picker leaves out the agent already in the URL', async ({
    page,
  }) => {
    const mainId = page.url().split('/').pop()?.split('?')[0] ?? '';
    test.skip(!mainId, 'no agent in the URL');
    await page.getByTestId('agent-picker-open').click();
    // Counted only once the list is on screen: before it arrives every choice
    // is absent, so this passed with the agent in the URL offered like any
    // other.
    await waitForPickerList(page);
    await expect(page.getByTestId(`agent-picker-choice-${mainId}`)).toHaveCount(
      0,
    );
    await expect(
      page.getByTestId(/^agent-picker-choice-/).first(),
    ).toBeVisible();
  });

  // pn-03
  test('an opened agent appears beside the main window and is remembered', async ({
    page,
  }) => {
    const name = await openAgent(page);
    test.skip(!name, 'this platform has only one agent');

    const panel = page.getByTestId(/^agent-panel-[^f]/).first();
    await expect(panel).toBeVisible();
    // The app's own chat, embedded — not a second chat in this page.
    await expect(
      page.getByTestId(/^agent-panel-frame-/).first(),
    ).toHaveAttribute('src', /\/platform\/.+\?embed=true/);

    await page.reload();
    await waitForPageReady(page);
    await expect(page.getByTestId(/^agent-panel-[^f]/).first()).toBeVisible();
  });

  // pn-04 — minimizing parks a conversation; only Close ends one.
  test('minimizing moves an agent to the dock and restoring brings it back', async ({
    page,
  }) => {
    const name = await openAgent(page);
    test.skip(!name, 'this platform has only one agent');

    await page
      .getByTestId(/^agent-panel-minimize-/)
      .first()
      .click();
    const pill = page.getByTestId(/^agent-dock-pill-/).first();
    await expect(pill).toBeVisible();
    // Hidden, still loaded: minimizing parks a conversation rather than
    // ending it, so the frame keeps running.
    await expect(page.getByTestId(/^agent-panel-[^f]/).first()).toBeHidden();

    await page
      .getByTestId(/^agent-dock-restore-/)
      .first()
      .click();
    await expect(page.getByTestId(/^agent-panel-frame-/).first()).toBeVisible();
  });

  // pn-05 — the swap: the panel takes the URL, the old main takes its slot.
  test('maximizing a panel gives it the URL and demotes the old main window', async ({
    page,
  }) => {
    const mainId = page.url().split('/').pop()?.split('?')[0] ?? '';
    const name = await openAgent(page);
    test.skip(!name || !mainId, 'need two agents and an agent in the URL');

    // The panel's conversation, as the panel's own frame stored it. Snapshotting
    // `session_id` alone proved nothing: a panel writes to `session_id:framed`,
    // so the map this read could stay identical while both conversations were
    // quietly replaced.
    const panelId = await page
      .getByTestId(/^agent-panel-[^f]/)
      .first()
      .getAttribute('data-testid');
    const agent = (panelId ?? '').replace('agent-panel-', '');
    const before = await storedSessions(page);
    test.skip(!agent, 'no panel to maximize');

    await page
      .getByTestId(/^agent-panel-maximize-/)
      .first()
      .click();

    await expect(page).not.toHaveURL(new RegExp(`/${mainId}(\\?|$)`));
    // The agent that held the URL is now a panel.
    await expect(page.getByTestId(`agent-panel-${mainId}`)).toBeVisible();

    // Each agent's conversation moved with it: the one taking the main window
    // is now in the top-level map, and the one demoted is in the frame's.
    // Without the move each would look in the map it was never written to and
    // open a new chat, losing BOTH conversations.
    const key = `${platformOf(page)}:${agent}`;
    const after = await storedSessions(page);
    // Only meaningful once the panel actually has a conversation; a fresh
    // agent has none to carry.
    if (before.framed[key] !== undefined) {
      expect(after.top[key]).toBe(before.framed[key]);
    }
  });

  // pn-06
  test('closing an agent removes it and forgets it', async ({ page }) => {
    const name = await openAgent(page);
    test.skip(!name, 'this platform has only one agent');

    await page
      .getByTestId(/^agent-panel-close-/)
      .first()
      .click();
    await expect(page.getByTestId(/^agent-panel-frame-/)).toHaveCount(0);
    await expect(page.getByTestId(/^agent-dock-pill-/)).toHaveCount(0);

    const stored = (await storedPanels(page)) as Record<string, unknown[]>;
    const open = Object.values(stored ?? {}).flat();
    expect(open).toStrictEqual([]);
  });

  // pn-08 — a phone has no row to restore into at all, so the pill takes the
  // main window instead; before this it changed a flag nothing could act on
  // and the tap did nothing. A window that has a row restores into it,
  // raising it above the others — pn-10.
  test('a parked agent takes the main window where there is no row', async ({
    page,
  }) => {
    const mainId = page.url().split('/').pop()?.split('?')[0] ?? '';
    const name = await openAgent(page);
    test.skip(!name || !mainId, 'need two agents and an agent in the URL');

    await page.setViewportSize({ width: 390, height: 844 });
    const pill = page.getByTestId(/^agent-dock-restore-/).first();
    await expect(pill).toBeVisible();
    await pill.click();

    // It holds the URL now, and the agent that did is in the dock.
    await expect(page).not.toHaveURL(new RegExp(`/${mainId}(\\?|$)`));
    await expect(page.getByTestId(`agent-dock-pill-${mainId}`)).toBeVisible();
  });

  // pn-09 — an embed runs the agent's own CSS and JavaScript because it is a
  // host page's frame, usually on another origin. A panel is this page's own
  // frame, signed in as this person: the same script could read their token
  // and reach into their main window, so a panel says which it is and the
  // app skips it.
  test('a panel asks the app not to run the agent’s own scripts', async ({
    page,
  }) => {
    const name = await openAgent(page);
    test.skip(!name, 'this platform has only one agent');

    const frame = page.getByTestId(/^agent-panel-frame-/).first();
    expect(await frame.getAttribute('src')).toContain('agent-panel=true');
    // Carries the marker through a navigation that drops the query string.
    expect(await frame.getAttribute('name')).toBe('ibl-agent-panel');

    // Both markers are checked on the frame rather than inside it: asserting
    // `#mentor-custom-js` is absent would prove nothing, since that node
    // exists only for an agent that has custom JS at all. That the guard
    // actually withholds the agent's code is pinned in
    // providers/__tests__/index.test.tsx.
  });

  // pn-07 — a chat squeezed into a third of a phone is worse than one in the
  // dock, so narrowing parks rather than closing.
  test('a phone-width window keeps the main window alone and parks the rest', async ({
    page,
  }) => {
    const name = await openAgent(page);
    test.skip(!name, 'this platform has only one agent');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId(/^agent-panel-frame-/)).toHaveCount(0);
    await expect(page.getByTestId('main-window')).toBeVisible();
    await expect(page.getByTestId(/^agent-dock-pill-/).first()).toBeVisible();

    // Parked, not closed: widening brings the conversation back.
    await page.setViewportSize(DESKTOP);
    await expect(page.getByTestId(/^agent-panel-frame-/).first()).toBeVisible();
  });

  // pn-10 — a panel pushed off a full row to make space for another is NOT
  // parked: it keeps its place, so widening brings it back. It used to be
  // flagged exactly as a panel the person had minimized, which no resize
  // clears, so the displaced agent was gone for good.
  test('an agent displaced from a full row comes back when the window widens', async ({
    page,
  }) => {
    // Opened wide, where the picker is certainly there to open them with.
    const first = await openAgent(page);
    const second = await openAgent(page);
    test.skip(!first || !second, 'this platform has fewer than three agents');

    // Frames stay mounted while off screen — that is what keeps a parked
    // conversation alive — so count the ones actually shown.
    const shown = page.locator('[data-testid^="agent-panel-frame-"]:visible');
    await expect(shown).toHaveCount(2);

    // One slot now, so one of the two is pushed off the row.
    await page.setViewportSize(ONE_SLOT);
    await expect(shown).toHaveCount(1);

    await page
      .getByTestId(/^agent-dock-restore-/)
      .first()
      .click();
    await expect(shown).toHaveCount(1);

    await page.setViewportSize(DESKTOP);
    await expect(shown).toHaveCount(2);
  });

  // pn-11 — the agent that was the main window a moment ago keeps a slot when
  // a row appears. A phone maximizes straight from the dock, so nothing raised
  // the panel it replaced: inheriting that standing left it behind the panel
  // ahead of it as soon as the window grew a row.
  test('an agent demoted on a phone holds the slot once a row appears', async ({
    page,
  }) => {
    const mainId = page.url().split('/').pop()?.split('?')[0] ?? '';
    const first = await openAgent(page);
    // Two panels, so the arriving agent has to win its slot rather than being
    // the only one left to fill it.
    const second = await openAgent(page);
    test.skip(
      !first || !second || !mainId,
      'need three agents and an agent in the URL',
    );

    await page.setViewportSize({ width: 390, height: 844 });
    // The second pill, so the agent arriving takes the second slot and has to
    // beat the panel ahead of it to be the one shown.
    await page
      .getByTestId(/^agent-dock-restore-/)
      .nth(1)
      .click();
    await expect(page).not.toHaveURL(new RegExp(`/${mainId}(\\?|$)`));

    // One slot, and the agent that just held the main window is the one in it.
    await page.setViewportSize(ONE_SLOT);
    const shown = page.locator('[data-testid^="agent-panel-frame-"]:visible');
    await expect(shown).toHaveCount(1);
    await expect(page.getByTestId(`agent-panel-frame-${mainId}`)).toBeVisible();
  });

  // pn-12 — a list that failed to arrive is not an answer about how many
  // agents there are. Saying "none to open" sent anyone reading it looking for
  // agents they have, and the checkpoints that skip on that line would have
  // recorded a refused request as covered.
  test('a list that failed to load says so, not that there are none', async ({
    page,
  }) => {
    // The data layer retries a 5xx five times with exponential backoff from a
    // second — about 31 seconds — and the query stays loading the whole time,
    // so the refusal cannot land inside the default 5 s expect budget. A 4xx
    // would fail fast (`NEVER_RETRY_STATUSES`), but a server error is the
    // failure this checkpoint is named for, so the wait is the honest way to
    // assert it. Above the config's 120 s default rather than equal to it:
    // this test spends a slow navigate, then the backoff, then the wait on
    // top of each other, and a number equal to the default would also clamp a
    // deliberately raised TEST_TIMEOUT back down.
    test.setTimeout(180_000);

    await page.route(
      (url) => /\/mentors\/$/.test(url.pathname),
      (route) =>
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: '{}',
        }),
    );

    await page.getByTestId('agent-picker-open').click();

    // Anchored to the mounted list: asked any earlier, "there is no empty
    // state" is merely true of a popover that has not rendered yet, and would
    // pass with the loading branch deleted. (The flash itself is pinned by the
    // unit test in components/chat/__tests__/agent-panel-picker.test.tsx.)
    await expect(page.getByTestId('agent-picker-list')).toBeVisible();
    await expect(page.getByTestId('agent-picker-empty')).toHaveCount(0);

    await expect(page.getByTestId('agent-picker-error')).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByTestId('agent-picker-empty')).toHaveCount(0);
  });
});
