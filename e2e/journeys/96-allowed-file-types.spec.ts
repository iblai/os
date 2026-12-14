/**
 * Journey 96 — Allowed file types for chat uploads (iblai-platform#2528)
 *
 * Edit Agent → Settings → Capabilities ends with a "File Uploads" group. Its
 * "File Types Users Can Attach" row (below the File Attachments switches)
 * opens the "Allowed File Types" dialog: 12 common types to tick plus an
 * "add your own" input. Done writes the form field; the tab's Save stores it
 * with a JSON PUT (`allowed_file_upload_extensions`) to the agent.
 * In chat the composer's file input `accept` follows the list, a refused file
 * shows an error toast (".exe files aren't accepted by this agent.", or
 * "<name> has no file type, so this agent can't accept it.", or "N files can't
 * be added: …") whose "See allowed types" link opens a searchable dialog of the
 * agent's list, and an empty list means every type is allowed. Refused files
 * never reach the per-message file limit.
 *
 * One throwaway agent (auto-tracked and deleted by `createWithName`) is shared
 * by the serial checkpoints. Settings and chat are driven for real; only the
 * S3 upload leg is mocked (`mockFileUpload`) so an allowed file can attach.
 */

import fs from 'fs';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { MENTOR_NEXTJS_HOST, generateMentorName } from '../fixtures/test-data';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { putMentorSettings } from '../utils/mentor-settings-api';

const COMMON = [
  'pdf',
  'docx',
  'txt',
  'md',
  'csv',
  'xlsx',
  'pptx',
  'png',
  'jpg',
  'gif',
  'webp',
  'mp3',
];

async function skipIfNotAdmin(page: Page): Promise<void> {
  if (!(await checkAdminStatus(page))) test.skip(true, 'Requires admin access');
}

function writeFile(dir: string, name: string, content = 'e2e'): string {
  fs.mkdirSync(dir, { recursive: true });
  const file = `${dir}/${name}`;
  fs.writeFileSync(file, content);
  return file;
}

const TYPE_REFUSAL = (type: string) =>
  `.${type} files aren't accepted by this agent.`;
const LOCKED_TIP = (type: string) =>
  `This agent's model can't read .${type} files. Choose a model that reads them in the LLM tab, then allow them here.`;
const SAVED_TIP = (type: string) =>
  `This agent's model can't read .${type} files. Once you remove them, you can't add them back until the agent uses a model that reads them.`;
const MODEL_CANT_READ = (type: string) =>
  `Your agent's model can't read .${type} files.`;
const NO_FILES_NOTE =
  "This agent's model can't read files, so users can't attach any. Choose a model that reads them in the LLM tab.";
const NO_TYPE_REFUSAL = (name: string) =>
  `${name} has no file type, so this agent can't accept it.`;

test.describe.serial('Journey 96: Allowed file types', () => {
  test.setTimeout(180_000);

  let mentorUrl = '';

  test('aft-01: Capabilities ends with a File Uploads group holding the File Types Users Can Attach row', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    await navigateToMentorApp(page);
    await skipIfNotAdmin(page);

    await createMentorPage.openAndCreate(generateMentorName());
    await waitForPageReady(page);
    const { tenantKey, mentorId } = await getPlatformContext(page);
    mentorUrl = `${MENTOR_NEXTJS_HOST}/platform/${tenantKey}/${mentorId}`;

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.selectSubTab('Capabilities');

    await expect(settings.fileUploadsGroup).toBeVisible({ timeout: 15_000 });
    const box = settings.allowedFileTypesBox;
    await expect(box).toContainText('File Types Users Can Attach');
    await expect(settings.allowedFileTypesInfoButton).toBeVisible();
    await expect(settings.allowedFileTypesButton).toHaveText(
      'Allowed File Types',
    );
    // No count text next to the button (the list lives in the dialog).
    await expect(box).not.toContainText(/\ball\b.*types|\d+ file types/i);

    // After Context Limits, and the last group of the tab.
    const order = await settings.dialog
      .locator(
        '[data-testid="settings-context-limits"], [data-testid="settings-file-uploads"]',
      )
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
    expect(order).toEqual(['settings-context-limits', 'settings-file-uploads']);
    const isLast = await settings.fileUploadsGroup.evaluate((el) => {
      const groups = Array.from(
        el.parentElement?.querySelectorAll('[data-testid^="settings-"]') ?? [],
      ).filter((g) => g.parentElement === el.parentElement);
      return groups.length === 0 || groups[groups.length - 1] === el;
    });
    expect(isLast, 'File Uploads must be the last Capabilities group').toBe(
      true,
    );
    await editMentorPage.close();
  });

  test('aft-02: the dialog lists 12 common types, adds .JPEG as jpeg, and shows the duplicate and invalid errors', async ({
    page,
    editMentorPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.openAllowedFileTypes();

    for (const ext of COMMON) {
      await expect(settings.allowedFileTypeToggle(ext)).toBeVisible();
    }
    await expect(
      settings.allowedFileTypesDialog.getByTestId(/^allowed-file-type-/),
    ).toHaveCount(COMMON.length);
    await expect(settings.allowedFileTypesDraftCount).toBeVisible();

    await settings.addAllowedFileType('.JPEG');
    await expect(settings.allowedFileTypesCustom).toContainText('jpeg');
    await expect(settings.allowedFileTypesDialog).toContainText('Added by You');

    await settings.addAllowedFileType('jpeg');
    await expect(settings.allowedFileTypesError).toHaveText(
      'jpeg is already in the list.',
    );

    await settings.addAllowedFileType('js-on');
    await expect(settings.allowedFileTypesError).toHaveText(
      'Use letters and numbers only, like json.',
    );

    await settings.clearAllAllowedFileTypes();
    for (const ext of COMMON) {
      await expect(settings.allowedFileTypeToggle(ext)).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    await expect(settings.allowedFileTypesCustom).toBeHidden();
    await editMentorPage.close();
  });

  test('aft-03: Done then Save stores the list with one JSON PUT; an unrelated save does not resend it; reload and reopen shows it', async ({
    page,
    editMentorPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.openAllowedFileTypes();
    for (const ext of ['pdf', 'docx', 'png']) {
      await settings.allowedFileTypeToggle(ext).click();
    }
    await settings.addAllowedFileType('.JPEG');
    await settings.doneAllowedFileTypes();

    // The form compares the list with the last loaded settings, so a save
    // made before the reload after this one lands sends the list again.
    const reloaded = page.waitForResponse(
      async (res) => {
        if (
          res.request().method() !== 'GET' ||
          !/\/settings\/$/.test(res.url().split('?')[0]) ||
          !res.ok()
        )
          return false;
        const body = await res.json().catch(() => null);
        return !!body?.allowed_file_upload_extensions?.includes('jpeg');
      },
      { timeout: 30_000 },
    );
    const saved = await settings.saveAllowedFileTypes();
    expect(saved.ok).toBe(true);
    expect(saved.extensions).toEqual(['pdf', 'docx', 'png', 'jpeg']);
    await reloaded;

    // A save of something else must not resend the unchanged list.
    const resent: string[] = [];
    const onRequest = (req: import('@playwright/test').Request) => {
      if (
        req.method() === 'PUT' &&
        (req.postData() ?? '').includes('allowed_file_upload_extensions')
      ) {
        resent.push(req.url());
      }
    };
    page.on('request', onRequest);
    const other = await settings.setShowLastConversation(true);
    expect(other?.ok).toBe(true);
    page.off('request', onRequest);
    expect(resent, 'unchanged list must not be re-sent').toHaveLength(0);
    await editMentorPage.close();

    await navigateToMentorApp(page, mentorUrl);
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.openAllowedFileTypes();
    for (const ext of ['pdf', 'docx', 'png']) {
      await expect(settings.allowedFileTypeToggle(ext)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }
    await expect(settings.allowedFileTypeToggle('csv')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(settings.allowedFileTypesCustom).toContainText('jpeg');
    await settings.allowedFileTypesDialog
      .getByRole('button', { name: /close|cancel/i })
      .first()
      .click()
      .catch(() => undefined);
    await page.keyboard.press('Escape');
    await editMentorPage.close();
  });

  test('aft-04: in chat the file input accepts only the list, refuses report.exe and a file with no extension, and attaches an allowed file', async ({
    page,
    chatPage,
  }, testInfo) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    const dir = testInfo.outputPath('files');
    const exe = writeFile(dir, 'report.exe');
    const readme = writeFile(dir, 'README');
    const pdf = writeFile(dir, 'report.pdf', '%PDF-1.4 e2e');

    await chatPage.mockFileUpload('success', 0);
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });

    const input = chatPage.getFileUploadInput();
    await expect(input).toHaveAttribute('accept', '.pdf,.docx,.png,.jpeg');

    await chatPage.attachFile(exe);
    await expect(page.getByText(TYPE_REFUSAL('exe')).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(chatPage.attachmentChip).toHaveCount(0);

    await chatPage.attachFile(readme);
    await expect(page.getByText(NO_TYPE_REFUSAL('README')).first()).toBeVisible(
      {
        timeout: 10_000,
      },
    );
    await expect(chatPage.attachmentChip).toHaveCount(0);

    await chatPage.attachFile(pdf);
    await expect(chatPage.attachmentChip.first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(chatPage.getRetryFileButton()).toHaveCount(0);
  });

  test("aft-07: a refused file links to a dialog of the agent's accepted types (count, search, no-match, Got It), and several refused files share one toast", async ({
    page,
    chatPage,
  }, testInfo) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    const dir = testInfo.outputPath('files');
    const exe = writeFile(dir, 'report.exe');
    const zip = writeFile(dir, 'notes.zip');

    await chatPage.mockFileUpload('success', 0);
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });

    await chatPage.attachFile(exe);
    const toast = page.locator('[data-sonner-toast]').filter({
      hasText: TYPE_REFUSAL('exe'),
    });
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await toast.getByRole('button', { name: 'See allowed types' }).click();
    await expect(toast).toBeHidden({ timeout: 10_000 });

    const dialog = page.getByTestId('agent-allowed-file-types-dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByText('File Types This Agent Accepts'),
    ).toBeVisible();
    await expect(
      dialog.getByText('You can attach any of these 4 file types.'),
    ).toBeVisible();
    for (const ext of ['pdf', 'docx', 'png', 'jpeg']) {
      await expect(dialog.getByText(ext, { exact: true })).toBeVisible();
    }

    const search = page.getByTestId('agent-allowed-file-types-search');
    const noMatch = page.getByTestId('agent-allowed-file-types-no-match');
    await search.fill('.png');
    await expect(dialog.getByText('png', { exact: true })).toBeVisible();
    await expect(dialog.getByText('pdf', { exact: true })).toBeHidden();
    await expect(dialog.getByText('jpeg', { exact: true })).toBeHidden();
    await expect(noMatch).toBeHidden();

    await search.fill('exe');
    await expect(noMatch).toHaveText(".exe isn't one of them.");

    await dialog.getByRole('button', { name: 'Got It' }).click();
    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await expect(toast).toBeHidden();

    // Two refused files in one pick produce a single combined toast.
    await chatPage.getFileUploadInput().setInputFiles([exe, zip]);
    await expect(
      page
        .getByText("2 files can't be added: report.exe and notes.zip.")
        .first(),
    ).toBeVisible({ timeout: 10_000 });
    await expect(chatPage.attachmentChip).toHaveCount(0);
  });

  test('aft-05: Clear All then Save means everything is allowed, and a csv attaches', async ({
    page,
    editMentorPage,
    chatPage,
  }, testInfo) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.openAllowedFileTypes();
    await settings.clearAllAllowedFileTypes();
    await settings.doneAllowedFileTypes();
    const saved = await settings.saveAllowedFileTypes();
    expect(saved.ok).toBe(true);
    expect(saved.extensions).toEqual([]);
    await editMentorPage.close();

    const csv = writeFile(
      testInfo.outputPath('files'),
      'data.csv',
      'a,b\n1,2\n',
    );
    await chatPage.mockFileUpload('success', 0);
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });
    await chatPage.attachFile(csv);
    await expect(chatPage.attachmentChip.first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/aren't accepted by this agent/i)).toHaveCount(
      0,
    );
    await expect(page.getByText(/has no file type/i)).toHaveCount(0);
    await expect(page.getByText(/files can't be added/i)).toHaveCount(0);
  });

  test("aft-06: a server refusal of the upload URL (400) names the file and says it can't be used with this agent", async ({
    page,
    chatPage,
  }, testInfo) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    const pdf = writeFile(
      testInfo.outputPath('files'),
      'refused.pdf',
      '%PDF-1.4 e2e',
    );
    const message = 'This file type is not allowed for this mentor.';
    await page.route(
      '**/api/ai-mentor/orgs/*/users/*/chat/files/upload-url/**',
      (route) =>
        route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: message }),
        }),
    );
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });
    await chatPage.attachFile(pdf);
    await expect(
      page
        .getByText("refused.pdf can't be used with this agent", {
          exact: false,
        })
        .first(),
    ).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.getRetryFileButton()).toBeVisible();
  });

  // ---- iblai-platform#3139: allow-list vs what the agent's model can read ----
  // The throwaway agent is on iblai-fast, which reads pdf/docx/xlsx/pptx/txt/
  // csv/images but not md or mp3. State the UI can no longer produce (a saved
  // md) is seeded with a settings PUT, then page reload so the SDK refetches.

  test('aft-08: on a model that reads files, md and mp3 are locked with the tooltip, pdf is enabled, and typing mp3 shows the error and adds no chip', async ({
    page,
    editMentorPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);
    const { mentorId } = await getPlatformContext(page);
    await putMentorSettings(page, mentorId, {
      allowed_file_upload_extensions: [],
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await expect(settings.allowedFileTypesModelNote).toBeHidden();
    await settings.openAllowedFileTypes();

    for (const ext of ['md', 'mp3']) {
      await expect(settings.allowedFileTypeToggle(ext)).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      await expect(settings.allowedFileTypeToggle(ext)).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    await expect(settings.allowedFileTypeToggle('pdf')).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await settings.expectTooltip(
      settings.allowedFileTypeToggle('md'),
      LOCKED_TIP('md'),
    );

    // A locked type does not tick when clicked.
    await settings.allowedFileTypeToggle('md').click({ force: true });
    await expect(settings.allowedFileTypeToggle('md')).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await settings.addAllowedFileType('mp3');
    await expect(settings.allowedFileTypesError).toHaveText(LOCKED_TIP('mp3'));
    await expect(settings.allowedFileTypesCustom).toBeHidden();
    await expect(settings.allowedFileTypeCustomChip('mp3')).toHaveCount(0);

    // A readable type typed in is still accepted.
    await settings.addAllowedFileType('jpeg');
    await expect(settings.allowedFileTypeCustomChip('jpeg')).toBeVisible();
    await page.keyboard.press('Escape');
    await editMentorPage.close();
  });

  test("aft-09: a saved md the model can't read stays ticked and enabled with a once-removed warning; re-ticking before Save works; unticking and saving locks it; the row note names it while saved", async ({
    page,
    editMentorPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);
    const { mentorId } = await getPlatformContext(page);
    await putMentorSettings(page, mentorId, {
      allowed_file_upload_extensions: ['pdf', 'md'],
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.selectSubTab('Capabilities');
    await expect(settings.allowedFileTypesModelNote).toHaveText(
      "This agent's model can't read some of the allowed file types, so users can't attach them: .md.",
    );

    await settings.openAllowedFileTypes();
    const md = settings.allowedFileTypeToggle('md');
    await expect(md).toHaveAttribute('aria-pressed', 'true');
    await expect(md).not.toHaveAttribute('aria-disabled', 'true');
    await settings.expectTooltip(md, SAVED_TIP('md'));

    await md.click();
    await expect(md).toHaveAttribute('aria-pressed', 'false');
    await expect(md).not.toHaveAttribute('aria-disabled', 'true');
    await md.click();
    await expect(md).toHaveAttribute('aria-pressed', 'true');

    await md.click();
    await expect(md).toHaveAttribute('aria-pressed', 'false');
    await settings.doneAllowedFileTypes();
    const saved = await settings.saveAllowedFileTypes();
    expect(saved.ok).toBe(true);
    expect(saved.extensions).toEqual(['pdf']);
    await editMentorPage.close();

    await navigateToMentorApp(page, mentorUrl);
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.selectSubTab('Capabilities');
    await expect(settings.allowedFileTypesModelNote).toBeHidden();
    await settings.openAllowedFileTypes();
    await expect(settings.allowedFileTypeToggle('md')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(settings.allowedFileTypeToggle('pdf')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('Escape');
    await editMentorPage.close();
  });

  test('aft-10: in chat a saved md is refused with the model message and never requests an upload URL, while pdf attaches and an unlisted .zip keeps the allow-list refusal', async ({
    page,
    chatPage,
  }, testInfo) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);
    const { mentorId } = await getPlatformContext(page);
    await putMentorSettings(page, mentorId, {
      allowed_file_upload_extensions: ['pdf', 'md'],
    });

    const dir = testInfo.outputPath('files');
    const md = writeFile(dir, 'notes.md', '# e2e');
    const zip = writeFile(dir, 'pack.zip');
    const pdf = writeFile(dir, 'report.pdf', '%PDF-1.4 e2e');

    await chatPage.mockFileUpload('success', 0);
    const uploadUrlRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/chat/files/upload-url/')) {
        uploadUrlRequests.push(req.url());
      }
    });
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });

    const accept = await chatPage.getFileUploadInput().getAttribute('accept');
    expect(accept).toContain('.pdf');
    expect(accept).not.toContain('.md');

    await chatPage.attachFile(md);
    await expect(page.getByText(MODEL_CANT_READ('md')).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(chatPage.attachmentChip).toHaveCount(0);
    expect(
      uploadUrlRequests,
      'a refused md must never start an upload',
    ).toEqual([]);

    await chatPage.attachFile(zip);
    await expect(page.getByText(TYPE_REFUSAL('zip')).first()).toBeVisible({
      timeout: 10_000,
    });
    expect(uploadUrlRequests).toEqual([]);

    await chatPage.attachFile(pdf);
    await expect(chatPage.attachmentChip.first()).toBeVisible({
      timeout: 15_000,
    });
    expect(uploadUrlRequests.length).toBeGreaterThan(0);
  });

  test("aft-11: with an empty allow-list the chat file input's accept lists only what the model reads (no .md)", async ({
    page,
    chatPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);
    const { mentorId } = await getPlatformContext(page);
    await putMentorSettings(page, mentorId, {
      allowed_file_upload_extensions: [],
    });
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });
    const input = chatPage.getFileUploadInput();
    await expect(input).toHaveAttribute('accept', /pdf/);
    const accept = (await input.getAttribute('accept')) ?? '';
    expect(accept).not.toContain('.md');
    expect(accept).not.toContain('.mp3');
  });

  test('aft-12: on a model that reads no files the row says so, a saved type stays removable and nothing else can be ticked, and chat shows no attach button', async ({
    page,
    editMentorPage,
    chatPage,
  }) => {
    test.skip(!mentorUrl, 'aft-01 setup did not run');
    await navigateToMentorApp(page, mentorUrl);
    await skipIfNotAdmin(page);
    const { mentorId } = await getPlatformContext(page);
    await putMentorSettings(page, mentorId, {
      allowed_file_upload_extensions: ['pdf'],
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    // deepseek-v3.2 reads no files (Claude models are rejected while Web
    // Search is on, so they are not used here).
    await editMentorPage.open('LLM');
    await editMentorPage.llm.selectProviderAndModel(
      'DeepSeek',
      'deepseek-v3.2',
    );
    await editMentorPage.close();
    await page.reload({ waitUntil: 'domcontentloaded' });

    const settings = editMentorPage.settings;
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await settings.selectSubTab('Capabilities');
    await expect(settings.allowedFileTypesModelNote).toHaveText(NO_FILES_NOTE);

    await settings.openAllowedFileTypes();
    const pdf = settings.allowedFileTypeToggle('pdf');
    await expect(pdf).toHaveAttribute('aria-pressed', 'true');
    await expect(pdf).not.toHaveAttribute('aria-disabled', 'true');
    await expect(settings.allowedFileTypeToggle('docx')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(settings.allowedFileTypeToggle('png')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await pdf.click();
    await expect(pdf).toHaveAttribute('aria-pressed', 'false');
    await settings.doneAllowedFileTypes();
    const saved = await settings.saveAllowedFileTypes();
    expect(saved.ok).toBe(true);
    expect(saved.extensions).toEqual([]);
    await editMentorPage.close();

    // A model that reads no files leaves the composer with no way to attach
    // (the hidden input keeps a fallback accept list, so it is not asserted).
    await page.goto(mentorUrl, { waitUntil: 'domcontentloaded' });
    await expect(chatPage.getComposerTextarea()).toBeVisible({
      timeout: 30_000,
    });
    await expect(chatPage.plusMenuButton).toBeHidden();
  });
});
