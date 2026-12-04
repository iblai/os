import { test, expect } from '../fixtures/mentor-test';
import type { Frame, FrameLocator, Page } from '@playwright/test';
import { navigateToMentorApp } from '../utils/auth';
import { generateMentorName } from '../fixtures/test-data';
import { openLauncher } from '../utils/embed-harness-client';

/**
 * Journey 89: `<agent-ai>` launcher — chat export (iblai-platform#2680)
 *
 * Chrome silently blocks a download (no error, no console message) started
 * from a sandboxed iframe whose `sandbox` lacks `allow-downloads`. The
 * `<agent-ai>` web component (`@iblai/agent-ai`, vendored in the Chrome
 * extension) rendered its chat iframe without it, so "Download this chat" did
 * nothing in launcher embeds. Journey 82 covers the OS-generated snippet,
 * which does not use agent-ai, so this is its own journey: it loads the
 * VENDORED bundle (e2e/fixtures copy) through the harness's `/agent-ai` page (second origin).
 *
 * Chats with a real agent created per test (pinned to the cheap suite model,
 * reaped by the resource tracker). A faked WebSocket turn is never persisted,
 * so the history reload after the first send 404s and the chat resets to the
 * welcome screen before the reply can be checked.
 */

// The sandbox string agent-ai shipped before the fix.
const OLD_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
const USER_MESSAGE = 'Say hello in one short plain sentence.';

function launcherFrame(page: Page): FrameLocator {
  return page.frameLocator('agent-ai iframe');
}

type MarkedWindow = Window & { __iblOutgoingDocument?: true };

/** The document currently inside the launcher's chat iframe, if it has one. */
async function launcherDocument(page: Page): Promise<Frame | null> {
  const handle = await page.locator('agent-ai iframe').elementHandle();
  return handle ? handle.contentFrame() : null;
}

async function chatAndOpenDownloadDialog(
  page: Page,
): Promise<{ frame: FrameLocator; reply: string }> {
  const frame = launcherFrame(page);
  const input = frame.locator('#chat-input-textarea');
  await expect(input).toBeVisible({ timeout: 60_000 });
  await input.fill(USER_MESSAGE);
  await frame.getByRole('button', { name: 'Send message' }).click();

  const replyBody = frame
    .locator('.chat-ai-message-response')
    .first()
    .getByTestId('ai-message-body');
  await expect(replyBody).toContainText(/\S/, { timeout: 90_000 });
  await expect(frame.locator('.chat-stop-streaming-button')).toBeHidden({
    timeout: 90_000,
  });
  const reply = (await replyBody.innerText()).trim();

  await frame
    .getByRole('button', { name: 'Download this chat' })
    .first()
    .click();
  await expect(
    frame.getByRole('dialog', { name: 'Download Chat' }),
  ).toBeVisible({
    timeout: 10_000,
  });
  return { frame, reply };
}

test.describe('Journey 89: agent-ai launcher chat download', () => {
  // Creating an agent plus a real model reply outlasts the 120s default.
  test.describe.configure({ timeout: 240_000 });

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate(generateMentorName());
  });

  // aa-01: the launcher's chat iframe is sandboxed WITH allow-downloads, and
  // exporting the chat from inside it produces the transcript file.
  test('user opens the agent-ai launcher, downloads the chat and gets the transcript', async ({
    page,
    chatPage,
  }) => {
    await openLauncher(page);

    const sandbox = await page
      .locator('agent-ai iframe')
      .getAttribute('sandbox');
    expect(sandbox).toContain('allow-downloads');

    const { frame, reply } = await chatAndOpenDownloadDialog(page);
    const downloadPromise = page.waitForEvent('download', { timeout: 15_000 });
    await frame
      .getByRole('dialog', { name: 'Download Chat' })
      .getByRole('button', { name: 'Download', exact: true })
      .click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^chat-.*\.txt$/);
    const content = await chatPage.readDownloadText(download);
    expect(content).toContain(USER_MESSAGE);
    expect(content).toContain(reply.slice(0, 20));
  });

  // aa-02: negative control — the pre-fix sandbox string makes Chrome drop
  // the download silently; proves aa-01 would catch a regression.
  test('negative control: the pre-fix sandbox without allow-downloads yields no download', async ({
    page,
  }) => {
    // Unlike aa-01 this boots the chat twice — once before the reload, once
    // after — and beforeEach's sign-in and agent creation share the budget,
    // so its waits do not fit the 240s describe default.
    test.setTimeout(300_000);
    await openLauncher(page);

    // Mark the document the reload below replaces. This must not fail open:
    // the poll waits for the mark to GO, so a document that never got the mark
    // would pass it on the first iteration, the chat would run in the outgoing
    // document, and the test would still pass — its only observable being the
    // absence of a download. Wait for the chat itself rather than the iframe
    // element: an attached iframe can still be on about:blank, and marking
    // that would be cleared by the component's own first commit.
    await expect(
      launcherFrame(page).locator('#chat-input-textarea'),
    ).toBeVisible({ timeout: 60_000 });
    const outgoing = await launcherDocument(page);
    if (!outgoing) {
      throw new Error('the launcher never put a document in its chat iframe');
    }
    await outgoing.evaluate(() => {
      (window as MarkedWindow).__iblOutgoingDocument = true;
    });

    // sandbox only applies on navigation, so reload the frame under the old value.
    await page.locator('agent-ai iframe').evaluate((el, oldSandbox) => {
      const iframe = el as HTMLIFrameElement;
      iframe.setAttribute('sandbox', oldSandbox);
      iframe.src = iframe.src;
    }, OLD_SANDBOX);
    expect(await page.locator('agent-ai iframe').getAttribute('sandbox')).toBe(
      OLD_SANDBOX,
    );

    // Reassigning src commits asynchronously, and the outgoing document still
    // answers locators meanwhile: without this the chat below is typed into it
    // and wiped when the reload lands. The mark cannot survive a new document,
    // and does survive the app's own client-side route push, so its absence
    // means the reload landed rather than the app having navigated itself.
    await expect
      .poll(
        async () => {
          const frame = await launcherDocument(page);
          if (!frame) return false;
          return frame
            .evaluate(() => !(window as MarkedWindow).__iblOutgoingDocument)
            .catch(() => false);
        },
        { timeout: 30_000 },
      )
      .toBe(true);

    const { frame } = await chatAndOpenDownloadDialog(page);
    const downloads: unknown[] = [];
    page.on('download', (d) => downloads.push(d));
    await frame
      .getByRole('dialog', { name: 'Download Chat' })
      .getByRole('button', { name: 'Download', exact: true })
      .click();
    // The block is silent, so the only observable is the absence of a download.
    await page.waitForTimeout(5_000);
    expect(downloads).toHaveLength(0);
  });
});
