import { randomUUID } from 'crypto';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';
import { getPlatformContext, navigateToMentorApp } from '../utils/auth';

/**
 * Journey 127 — The error page reports each visit once.
 *
 * The app sends every `console.error` to Sentry. A visit to a missing agent
 * used to send five from the error page alone: the default "Page Not Found"
 * twice, "Agent Not Found" once and two empty errors, so one problem looked
 * like several. Nothing is mocked: the server really answers that the agent
 * does not exist.
 */

const EMBED =
  '?embed=true&mode=anonymous&extra-body-classes=iframed-externally';
// Long enough for a late re-render (the organization's details arriving) to
// report again if it is going to.
const SETTLE = 5_000;

function recordErrorPageReports(page: Page): string[] {
  const reports: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (text.includes('client-error-page')) reports.push('empty error');
    const title = text.match(/Error page shown to user: title --> (.*?),/);
    if (title) reports.push(title[1]);
  });
  return reports;
}

test.describe.configure({ timeout: 240_000 });

test.describe('Journey 127: The error page reports each visit once', () => {
  test('erp-01: signed-in user who opens an agent that does not exist reads Agent Not Found and it is reported once', async ({
    page,
  }) => {
    await navigateToMentorApp(page);
    const { tenantKey } = await getPlatformContext(page);
    const reports = recordErrorPageReports(page);

    await page.goto(
      `${MENTOR_NEXTJS_HOST}/platform/${tenantKey}/${randomUUID()}`,
    );
    await expect(
      page.getByRole('heading', { name: 'Agent Not Found' }),
    ).toBeVisible({ timeout: 90_000 });
    await expect(page).toHaveURL(/\/error\/404\?errorType=mentorNotFound/);
    await expect(
      page.getByRole('button', { name: 'Back to Home' }),
    ).toBeVisible();

    await page.waitForTimeout(SETTLE);
    expect(reports).toEqual(['Agent Not Found']);
  });

  test('erp-02: visitor in an embed whose agent does not exist reads Agent Not Found with no home button and it is reported once', async ({
    page,
    browser,
  }) => {
    await navigateToMentorApp(page);
    const { tenantKey } = await getPlatformContext(page);
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    try {
      const visitor = await context.newPage();
      const reports = recordErrorPageReports(visitor);
      await visitor.goto(
        `${MENTOR_NEXTJS_HOST}/platform/${tenantKey}/${randomUUID()}${EMBED}`,
      );
      await expect(
        visitor.getByRole('heading', { name: 'Agent Not Found' }),
      ).toBeVisible({ timeout: 90_000 });
      await expect(
        visitor.getByRole('button', { name: 'Contact Support' }),
      ).toBeVisible();
      await expect(
        visitor.getByRole('button', { name: 'Back to Home' }),
      ).toHaveCount(0);

      await visitor.waitForTimeout(SETTLE);
      expect(reports).toEqual(['Agent Not Found']);
    } finally {
      await context.close();
    }
  });

  test('erp-03: user who opens the error page with no known reason reads Page Not Found and it is reported once', async ({
    page,
  }) => {
    const reports = recordErrorPageReports(page);
    await page.goto(`${MENTOR_NEXTJS_HOST}/error/404`);
    await expect(
      page.getByRole('heading', { name: 'Page Not Found' }),
    ).toBeVisible({ timeout: 90_000 });

    await page.waitForTimeout(SETTLE);
    expect(reports).toEqual(['Page Not Found']);
  });
});
