import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, getPlatformContext } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';

/**
 * Journey 129: The shared chat page shows a reply like the live chat does
 * (iblai-platform#3376, #1641)
 *
 * The shared page renders with the app's own copy of the message area, the
 * live chat with the SDK's. The same saved reply (formulas, lists, a table and
 * a file) is served to both through mocked reads, and the rendered structure
 * and styles are compared. No model quota is spent.
 */

const REPLY = [
  'Energy is \\(E = mc^2\\) and the price is $62,460.',
  '$$\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$$',
  '- first bullet\n- second bullet',
  '1. step one\n2. step two',
  '| Item | Formula |\n| --- | --- |\n| Area | \\(\\pi r^2\\) |\n| Price | $1,200 |',
  '**Bold**, *italic* and `code`.',
].join('\n\n');

const fileUrl =
  'https://e2e-binary-files.s3.amazonaws.com/artifacts/991/current.pdf?X-Amz-Date=20990101T000000Z&X-Amz-Expires=3600';

const messages = () => [
  {
    id: 'e2e-129-q',
    type: 'human' as const,
    content: 'Show me everything.',
    timestamp: new Date(Date.now() - 60_000).toISOString(),
  },
  {
    id: 'e2e-129-a',
    type: 'ai' as const,
    content: REPLY,
    timestamp: new Date().toISOString(),
    artifact_versions: [
      {
        id: 'e2e-version-991',
        title: 'e2e-shared-report.pdf',
        version_number: 1,
        is_current: true,
        binary_url: fileUrl,
        artifact: {
          id: 991,
          title: 'e2e-shared-report.pdf',
          file_extension: 'pdf',
          is_binary: true,
          mime_type: 'application/pdf',
          binary_url: fileUrl,
          current_version_number: 1,
          version_count: 1,
        },
      },
    ],
  },
];

/** What a reader sees of the reply: elements, their text and key styles. */
async function fingerprint(page: Page) {
  const reply = page
    .locator('.chat-ai-message-response')
    .filter({ hasText: 'the price is' });
  await expect(reply).toBeVisible({ timeout: 45_000 });
  await expect(reply.locator('.katex-display')).toHaveCount(1);
  await expect(reply).toContainText('e2e-shared-report');
  await page.evaluate(() => document.fonts.ready);
  return reply.evaluate((root) => {
    const body = root.querySelector('[data-testid="ai-message-body"]')!;
    const clone = body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.katex-mathml').forEach((n) => n.remove());
    const elements = [
      ...body.querySelectorAll(
        'p, ul, ol, li, table, th, td, strong, em, code, .katex-display',
      ),
    ]
      .filter((el) => !el.closest('.katex'))
      .map((el) => {
        const s = getComputedStyle(el);
        return [
          el.tagName,
          s.display,
          s.listStyleType,
          s.paddingLeft,
          s.marginBottom,
          s.fontSize,
          s.fontWeight,
          s.fontStyle,
          s.borderTopWidth,
          s.backgroundColor,
        ].join(' ');
      });
    return {
      text: (clone.textContent ?? '').replace(/\s+/g, ' ').trim(),
      formulas: body.querySelectorAll('.katex').length,
      errors: body.querySelectorAll('.katex-error').length,
      fileShown: root.textContent!.includes('e2e-shared-report'),
      elements,
    };
  });
}

test.describe('Journey 129: Shared chat page', () => {
  test.setTimeout(240_000);

  test('a reply with formulas, lists, a table and a file looks the same on the shared chat page as in the live chat', async ({
    page,
    chatPage,
  }) => {
    await navigateToMentorApp(page);
    const liveUrl = page.url();
    const { tenantKey, mentorId } = await getPlatformContext(page);
    const sessionId = crypto.randomUUID();
    const results = messages().reverse();
    await chatPage.mockChatWebSocket();
    await page.route(
      `**/api/ai-mentor/orgs/*/users/*/sessions/${sessionId}/**`,
      (route) =>
        route.request().method() !== 'GET'
          ? route.continue()
          : route.fulfill({
              json: {
                count: results.length,
                next: null,
                previous: null,
                title: 'E2E shared reply',
                is_shared: true,
                proactive_prompt: '',
                mentor_unique_id: mentorId,
                platform_key: tenantKey,
                results,
              },
            }),
    );
    await chatPage.seedCachedSessionId(mentorId, sessionId, tenantKey);

    await page.goto(liveUrl, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    const live = await fingerprint(page);
    expect(live.errors).toBe(0);
    expect(live.formulas).toBeGreaterThanOrEqual(3);

    await chatPage.gotoSharedChat(
      MENTOR_NEXTJS_HOST,
      sessionId,
      tenantKey,
      mentorId,
    );
    const shared = await fingerprint(page);

    expect(shared).toEqual(live);
  });
});
