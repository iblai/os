/**
 * Journey 142 — Opening the app when the organization list fails (#3376)
 */

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

const PLATFORMS_LIST =
  /\/api\/(core\/users\/platforms|ibl\/users\/manage\/platform)\/?(\?|$)/;

test.describe('Journey 142: Organization list failure', () => {
  test('the person sees a message within a few seconds and then lands on the agent they opened', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await navigateToMentorApp(page);
    const agentPath = new URL(page.url()).pathname;
    expect(agentPath).toMatch(/\/platform\/[^/]+\/[0-9a-f-]{36}/);

    await page.route(PLATFORMS_LIST, (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ status: 500, json: { error: 'down' } })
        : route.fallback(),
    );
    await page.goto(agentPath);

    await expect(
      page
        .getByText(
          /(could ?n['’]?t|could not|unable to|failed to|problem).{0,60}organi[sz]ation/i,
        )
        .first(),
      'a message about the organization list',
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#chat-input-textarea')).toBeVisible({
      timeout: 15_000,
    });
    expect(new URL(page.url()).pathname).toBe(agentPath);
  });
});
