import type { Download, Frame, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';

/**
 * Journey 118 — Canvas Export inside an embedded frame
 * (iblai/iblai-platform#2680).
 *
 * A frame whose `sandbox` lacks `allow-downloads` drops every download
 * without an error, so Export said "Document exported" and no file arrived.
 * The canvas now saves through a small window when its frame blocks
 * downloads, and says so instead when it cannot save at all.
 *
 * The embedding page is served by `page.route` on the app's own origin, so the
 * framed app keeps the test's sign-in. Which way the file leaves differs by
 * browser (Chrome saves in a frame that allows downloads; Firefox and Safari
 * cannot tell and use the window), so each test accepts a download from the
 * page or from a window it opened.
 */

const LAUNCHER_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads';
const LAUNCHER_WITHOUT_DOWNLOADS =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
const WINDOWS_SANDBOXED =
  'allow-scripts allow-same-origin allow-forms allow-popups';

const DOCUMENT = {
  artifactId: 987654401,
  title: 'Meeting Notes',
  fileExtension: 'md',
  content: '# Meeting Notes\n\nAgenda for the embedded export check',
};

const EXPORTED = /^Document exported as (PDF|DOCX|Markdown)$/;
const NOT_SAVED =
  /^Downloads (are blocked on this page, so your file was not saved|may be blocked on this page, so check that your file was saved)\.$/;

function embeddingPage(chatUrl: string, sandbox: string): string {
  return `<!doctype html><meta charset="utf-8"><title>Embedding page</title>
<style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style>
<iframe id="app" sandbox="${sandbox}" src="${chatUrl}?embed=true"></iframe>`;
}

/** Opens the chat framed with `sandbox` and a document in its canvas. */
async function openFramedCanvas(page: Page, sandbox: string): Promise<Frame> {
  await navigateToMentorApp(page);
  const chatUrl = page.url().split('?')[0];
  const hostUrl = `${new URL(chatUrl).origin}/__e2e-export-embedding-page`;
  await page.route(hostUrl, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: embeddingPage(chatUrl, sandbox),
    }),
  );
  await page.goto(hostUrl, { waitUntil: 'domcontentloaded' });

  const frame = await (
    await page.locator('#app').elementHandle()
  )?.contentFrame();
  if (!frame) throw new Error('The embedded app frame did not load');

  const canvasChip = frame
    .getByRole('button', { name: 'Canvas', exact: true })
    .first();
  await expect(canvasChip).toBeVisible({ timeout: 60_000 });
  if ((await canvasChip.getAttribute('aria-pressed')) !== 'true') {
    await canvasChip.click();
    await expect(canvasChip).toHaveAttribute('aria-pressed', 'true');
  }

  await frame.evaluate(({ content, ...rest }) => {
    const detail = { ...rest, isUpdate: false, isBinary: false };
    window.dispatchEvent(new CustomEvent('artifact-stream-start', { detail }));
    window.dispatchEvent(
      new CustomEvent('artifact-stream-end', {
        detail: { ...detail, content, versionNumber: 1 },
      }),
    );
  }, DOCUMENT);

  await expect(
    frame
      .locator('[contenteditable="true"]')
      .or(frame.locator('.ProseMirror'))
      .first(),
  ).toBeVisible({ timeout: 15_000 });
  return frame;
}

interface Saved {
  download: Download;
  /** The window the file was saved through, when it was not saved in the page. */
  savingWindow: Page | null;
}

/** Every download the page or a window it opens starts from now on. */
function watchDownloads(page: Page): Saved[] {
  const saved: Saved[] = [];
  page.on('download', (download) =>
    saved.push({ download, savingWindow: null }),
  );
  page
    .context()
    .on('page', (opened) =>
      opened.on('download', (download) =>
        saved.push({ download, savingWindow: opened }),
      ),
    );
  return saved;
}

async function exportAs(
  frame: Frame,
  format: 'PDF Document' | 'Microsoft Word' | 'Markdown Document',
): Promise<void> {
  await frame.getByRole('button', { name: 'Export', exact: true }).click();
  await frame.getByRole('menuitem', { name: new RegExp(`^${format}`) }).click();
}

async function readBytes(download: Download): Promise<Buffer> {
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

test.describe('Journey 118: Canvas Export in Embedded Frames', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) test.skip(true, 'Canvas requires admin/configured mentor');
  });

  test('fde-01: admin exports a canvas document as Markdown from our launcher frame and the file is downloaded', async ({
    page,
  }) => {
    const frame = await openFramedCanvas(page, LAUNCHER_SANDBOX);
    const saved = watchDownloads(page);

    await exportAs(frame, 'Markdown Document');

    await expect.poll(() => saved.length, { timeout: 60_000 }).toBe(1);
    const [{ download }] = saved;
    expect(download.suggestedFilename()).toMatch(/\.md$/);
    expect((await readBytes(download)).toString('utf-8')).toContain(
      'Agenda for the embedded export check',
    );
    await expect(
      frame.getByText('Document exported as Markdown', { exact: true }),
    ).toBeVisible();
  });

  test('fde-02: admin exports a canvas document as PDF, Word and Markdown from a frame that blocks downloads and each file is downloaded through a window that closes on its own', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const frame = await openFramedCanvas(page, LAUNCHER_WITHOUT_DOWNLOADS);
    const saved = watchDownloads(page);

    const formats = [
      { item: 'PDF Document', extension: 'pdf', starts: '%PDF' },
      { item: 'Microsoft Word', extension: 'docx', starts: '' },
      { item: 'Markdown Document', extension: 'md', starts: '# Meeting Notes' },
    ] as const;

    for (const [index, format] of formats.entries()) {
      await exportAs(frame, format.item);

      await expect
        .poll(() => saved.length, { timeout: 60_000 })
        .toBe(index + 1);
      const { download, savingWindow } = saved[index];
      expect(download.suggestedFilename()).toMatch(
        new RegExp(`\\.${format.extension}$`),
      );
      expect(
        (await readBytes(download)).toString('utf-8').startsWith(format.starts),
      ).toBe(true);
      // The frame drops downloads, so the file can only have come from the
      // saving window, which must not be left open.
      expect(savingWindow).not.toBeNull();
      await expect
        .poll(() => savingWindow!.isClosed(), { timeout: 45_000 })
        .toBe(true);
    }

    await expect(
      frame.getByText('Document exported as Markdown', { exact: true }),
    ).toBeVisible();
  });

  test('fde-03: admin exports from a frame whose windows stay sandboxed and is told the file may not be saved instead of that it was exported', async ({
    page,
  }) => {
    const frame = await openFramedCanvas(page, WINDOWS_SANDBOXED);
    const saved = watchDownloads(page);

    await exportAs(frame, 'Markdown Document');

    await expect(frame.getByText(NOT_SAVED)).toBeVisible({ timeout: 30_000 });
    await expect(frame.getByText(EXPORTED)).toHaveCount(0);
    expect(saved).toHaveLength(0);
  });
});
