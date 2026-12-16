import type { Page, Request } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';

/**
 * Journey 123: Time tracking while offline or failing (iblai-platform#3119)
 *
 * The app sends the seconds a user spends on a page to
 * `POST .../analytics/orgs/{org}/time/update/` every 30 seconds
 * (`MentorTimeTrackingProvider intervalSeconds={30}`). Offline, that request
 * used to be sent anyway and failed (a `Failed to fetch` report each time).
 * Now nothing is sent while the browser is offline: the time is kept in
 * localStorage (`time_tracking_pending:<user>`) and, once the browser is back
 * online, ONE request carries the summed `count` and the ORIGINAL timestamp.
 * A refused send (502) keeps the time too, and the retry carries it.
 *
 * The tracker's 30-second interval is real time here (the hook reads
 * `Date.now` and `setInterval`; faking the page clock would also freeze the
 * app's own timers), so these tests wait out real intervals. The time-update
 * endpoint is answered locally so nothing reaches the backend.
 */

const TIME_UPDATE = /\/analytics\/orgs\/[^/]+\/time\/update\/?(\?.*)?$/;
const PENDING_PREFIX = 'time_tracking_pending:';

interface TimePayload {
  count: number;
  timestamp: string;
  url: string;
  org: string;
}

interface PendingEntry {
  count: number;
  timestamp: string;
}

test.describe('Journey 123: Time tracking offline and on failure', () => {
  test.setTimeout(240_000);

  let sent: TimePayload[] = [];
  let status = 200;

  test.beforeEach(async ({ page }) => {
    sent = [];
    status = 200;
    await page.route(TIME_UPDATE, async (route) => {
      const request = route.request();
      if (request.method() !== 'POST') return route.continue();
      sent.push(request.postDataJSON() as TimePayload);
      if (status === 200) {
        return route.fulfill({ status: 200, json: {} });
      }
      return route.fulfill({
        status,
        contentType: 'text/html',
        body: '<html><body>Bad Gateway</body></html>',
      });
    });
    await navigateToMentorApp(page);
    await waitForPageReady(page);
    await page.evaluate((prefix) => {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .forEach((key) => localStorage.removeItem(key));
    }, PENDING_PREFIX);
    sent = [];
  });

  /** Every pending entry, across users, as the hook stored it. */
  const pendingEntries = (page: Page) =>
    page.evaluate((prefix) => {
      const entries: PendingEntry[] = [];
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .forEach((key) => {
          const stored = JSON.parse(localStorage.getItem(key) || '{}');
          entries.push(...(Object.values(stored) as PendingEntry[]));
        });
      return entries;
    }, PENDING_PREFIX);

  const pendingSeconds = async (page: Page) =>
    (await pendingEntries(page)).reduce((sum, entry) => sum + entry.count, 0);

  test('a user goes offline for two tracking intervals and no time update is sent until the browser is back online', async ({
    page,
  }) => {
    const offlineRequests: Request[] = [];
    page.on('request', (request) => {
      if (TIME_UPDATE.test(request.url())) offlineRequests.push(request);
    });

    await page.context().setOffline(true);
    sent = [];
    offlineRequests.length = 0;

    // Two intervals of 30 seconds each are banked as pending time.
    await expect
      .poll(() => pendingSeconds(page), {
        timeout: 120_000,
        intervals: [1_000],
        message: 'two tracking intervals of time are kept while offline',
      })
      .toBeGreaterThanOrEqual(50);

    expect(
      offlineRequests,
      'no time update is even attempted while offline',
    ).toHaveLength(0);
    expect(sent).toHaveLength(0);

    const [entry, ...others] = await pendingEntries(page);
    expect(others, 'the seconds are kept as one pending entry').toHaveLength(0);
    const pendingCount = entry.count;
    const originalTimestamp = entry.timestamp;

    await page.context().setOffline(false);

    await expect
      .poll(() => sent.length, {
        timeout: 20_000,
        message: 'one time update goes out when the browser is back online',
      })
      .toBeGreaterThanOrEqual(1);
    // Give a wrongly split send time to show up.
    await page.waitForTimeout(3_000);

    expect(
      sent,
      'exactly one request carries all the offline time',
    ).toHaveLength(1);
    expect(sent[0].count).toBeGreaterThanOrEqual(pendingCount);
    expect(sent[0].timestamp).toBe(originalTimestamp);

    await expect
      .poll(() => pendingSeconds(page), { timeout: 10_000 })
      .toBeLessThan(10);
  });

  test('a time update the server refuses with a 502 keeps the time and the next send carries all of it', async ({
    page,
  }) => {
    status = 502;
    await expect
      .poll(() => sent.length, {
        timeout: 60_000,
        intervals: [1_000],
        message: 'the first interval sends a time update, answered with a 502',
      })
      .toBeGreaterThanOrEqual(1);
    const refused = sent[0];

    await expect
      .poll(() => pendingSeconds(page), { timeout: 10_000 })
      .toBeGreaterThanOrEqual(refused.count);

    status = 200;
    const before = sent.length;
    await expect
      .poll(() => sent.length, {
        timeout: 90_000,
        intervals: [1_000],
        message: 'the retry or next interval sends the kept time again',
      })
      .toBeGreaterThan(before);

    const next = sent[before];
    // The refused seconds ride along: the next send is at least as large.
    expect(next.count).toBeGreaterThanOrEqual(refused.count);
    expect(next.timestamp, 'the original timestamp is kept').toBe(
      refused.timestamp,
    );

    await expect
      .poll(() => pendingSeconds(page), { timeout: 10_000 })
      .toBeLessThan(10);
  });
});
