import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, getPlatformContext } from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import type { ChatPage } from '../page-objects/chat.page';

/**
 * Journey 127: Canvas replies after a reload (iblai-platform#3376, #2441)
 *
 * A saved canvas reply is served from a mocked history, so the document's
 * text is known exactly: LaTeX lists, a table of formulas, prices and a code
 * block holding a dollar sign, the same content journey 118 sends as a reply.
 */

const DOCUMENT = [
  'Prices are $62,460 and $75,000.',
  'Area is \\(A = \\pi r^2\\).',
  '- first item\n- second item',
  '| Name | Formula |\n| --- | --- |\n| Energy | \\(E = mc^2\\) |\n| Fee | $1,200 |',
  '```bash\necho $HOME\n```',
  'End of document.',
].join('\n\n');

const visibleText = (locator: Locator) =>
  locator.evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.katex-mathml').forEach((n) => n.remove());
    return clone.textContent ?? '';
  });

async function openSavedCanvasReply(page: Page, chatPage: ChatPage) {
  await navigateToMentorApp(page);
  const url = page.url();
  const { tenantKey, mentorId } = await getPlatformContext(page);
  const sessionId = crypto.randomUUID();
  await chatPage.mockChatWebSocket();
  await chatPage.mockSessionHistory(sessionId, [
    { type: 'human', content: 'Write it in a document.' },
    {
      type: 'ai',
      content: '',
      artifact_versions: [
        {
          id: 'e2e-version-127',
          title: 'E2E canvas document',
          content: DOCUMENT,
          version_number: 1,
          is_current: true,
          artifact: {
            id: 127,
            title: 'E2E canvas document',
            file_extension: 'md',
            content: DOCUMENT,
            current_version_number: 1,
            version_count: 1,
          },
        },
      ],
    } as never,
  ]);
  await chatPage.seedCachedSessionId(mentorId, sessionId, tenantKey);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await waitForPageReady(page);
  await expect(chatPage.canvasMessagePreview).toBeVisible({ timeout: 45_000 });
}

test.describe('Journey 127: Canvas replies after a reload', () => {
  test.setTimeout(180_000);

  test('a saved canvas opens with formulas as maths and prices as text', async ({
    page,
    chatPage,
  }) => {
    await openSavedCanvasReply(page, chatPage);
    await chatPage.canvasOpenButton.click();
    const editor = page
      .locator('.ProseMirror')
      .filter({ hasText: 'End of document.' });
    await expect(editor).toBeVisible({ timeout: 30_000 });
    await expect(editor.locator('.katex')).toHaveCount(2);
    await expect(editor.locator('.katex-error')).toHaveCount(0);
    await expect(editor.locator('li')).toHaveCount(2);
    await expect(editor.locator('td')).toHaveCount(4);
    await expect(editor.locator('pre')).toContainText('echo $HOME');
    const text = await visibleText(editor);
    expect(text).toContain('Prices are $62,460 and $75,000.');
    expect(text).toContain('$1,200');
    expect(text).not.toMatch(/\\\(|\\pi|\\\)/);
  });

  // Real model and backend: whatever text the backend stores beside the
  // canvas is what a reload shows.
  test('a reply that is only a canvas shows just its card after a reload', async ({
    page,
    chatPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
    await chatPage.enableCanvasTool();
    await chatPage.sendMessage(
      'Create a canvas document titled "Tides" holding one short paragraph about tides. Reply with the document only and write nothing in the chat.',
    );
    await expect(chatPage.canvasMessagePreview).toBeVisible({
      timeout: 120_000,
    });
    await expect(chatPage.sendButton).toBeEnabled({ timeout: 90_000 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    const reply = chatPage.getLastAiMessage();
    await expect(chatPage.canvasMessagePreview).toBeVisible({
      timeout: 60_000,
    });
    await expect(reply).not.toContainText('[Artifact');
  });
});
