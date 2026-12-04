/**
 * Journey 111: files an agent makes in its Ephemeral Virtual Machine,
 * previewed in the file viewer.
 *
 * Live: each test creates its own agent, selects the Ephemeral Virtual
 * Machine in its Sandbox tab and asks, over a real chat turn, for one file
 * that the agent makes and shares from the machine. The Canvas tool is
 * switched off first: files shared from the machine reach the chat without
 * it.
 *
 * The agents run on ibl.ai Pro: the default model often shows the code
 * instead of running it, or shares the script that makes a file instead of
 * the file. Each prompt asks the agent to run the code itself and to share
 * only the file it names.
 *
 * Each prompt names the Python package that writes the file. The backend
 * stores a shared file whose bytes read as UTF-8 as a text artifact, so a pdf
 * written by hand in plain text would open in the text editor.
 *
 * The Word and Excel previews read the file's bytes from storage, so the
 * media bucket must allow that read (CORS); without it those two show the
 * no-preview message and fail here.
 */
import { test, expect } from '../fixtures/mentor-test';
import type { ChatPage } from '../page-objects/chat.page';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { putMentorVmNetworkSettings } from '../utils/virtual-machine-api';
import { SandboxTab } from '../page-objects/edit-mentor/sandbox.tab';

const MARKER = 'Hello from the sandbox';

const PAGE_HTML =
  '<!doctype html><html><body><p id="out">off</p><button id="go">Go</button>' +
  '<script>document.getElementById("go").addEventListener("click", function () {' +
  ' document.getElementById("out").textContent = "on"; });</script></body></html>';

const SCRIPT = [
  '# Greets the person by name',
  'def greet(name):',
  '    return "Hello, " + name',
  '',
  'if __name__ == "__main__":',
  '    print(greet("e2e"))',
].join('\n');

const AGENT_MODEL = 'iblai-pro';

const RUN_AND_SHARE_ONLY = (fileName: string) =>
  `Run the code yourself in the virtual machine; do not show it to me. Then share only ${fileName} with me, not the script that makes it.`;

// Starting the machine, installing a Python package and a real reply take minutes.
test.describe.configure({ timeout: 10 * 60_000 });

/**
 * Waits for the reply's file and checks the viewer opened on its own with
 * it. The live bug this pins showed the file as a text document until the
 * person closed and reopened the canvas.
 */
async function expectFileInViewer(
  chatPage: ChatPage,
  fileName: string,
): Promise<void> {
  await chatPage.waitForBinaryArtifactChipReady({
    chipTimeout: 300_000,
    generatingTimeout: 300_000,
  });
  // An agent can share another file of its own first (the script that makes
  // this one); the viewer then moves to the file asked for, so it is checked
  // once the reply is done.
  await chatPage.waitForStreamingComplete(300_000);
  await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 30_000 });
  await expect(chatPage.binaryCanvasTitle).toHaveText(fileName);
  await expect(chatPage.canvasEditor).toHaveCount(0);
  await expect(chatPage.canvasMessagePreview).toHaveCount(1);
}

async function expectNoPreviewProblem(chatPage: ChatPage): Promise<void> {
  await expect(chatPage.binaryCanvasPreviewError).toHaveCount(0);
  await expect(chatPage.binaryCanvasFallback).toHaveCount(0);
  await expect(chatPage.binaryCanvasPageError).toHaveCount(0);
}

test.describe('Journey 111: Files from the Ephemeral Virtual Machine — Preview', () => {
  test.beforeEach(
    async ({ page, chatPage, createMentorPage, editMentorPage }) => {
      await navigateToMentorApp(page);
      if (!(await checkAdminStatus(page))) {
        test.skip(true, 'Choosing a sandbox needs admin access');
        return;
      }

      await createMentorPage.openAndCreate();
      const { mentorId } = await getPlatformContext(page);

      await editMentorPage.open('Settings');
      await editMentorPage.navigateToTab('Sandbox');
      await waitForPageReady(page);
      await new SandboxTab(page, editMentorPage.dialog).selectKind(
        'virtual-machine',
      );
      await editMentorPage.close();

      // Reopened, the tab shows what the server kept rather than the switch's
      // own optimistic state.
      await editMentorPage.open('Settings');
      await editMentorPage.navigateToTab('Sandbox');
      await waitForPageReady(page);
      expect(
        await new SandboxTab(page, editMentorPage.dialog).isKindEnabled(
          'virtual-machine',
        ),
        'the Ephemeral Virtual Machine did not stay selected after saving',
      ).toBe(true);
      await editMentorPage.close();

      // The machine installs the Python package a file needs. A new agent's
      // network default differs per organization and backend version.
      await putMentorVmNetworkSettings(page, mentorId, {
        virtual_machine_egress: 'registries',
      });

      await editMentorPage.open('LLM');
      await waitForPageReady(page);
      await editMentorPage.llm.selectProviderAndModel('ibl.ai', AGENT_MODEL);
      await editMentorPage.close();

      await chatPage.disableCanvasTool();
    },
  );

  test('admin asks the agent for a pdf file and the file viewer shows the pdf', async ({
    chatPage,
  }) => {
    const fileName = 'e2e-report.pdf';
    await chatPage.sendMessage(
      `In your virtual machine, use Python with the reportlab package (install it with pip if it is missing) to create a one-page PDF file named ${fileName} that contains the line "${MARKER} PDF". ${RUN_AND_SHARE_ONLY(fileName)}`,
    );

    await expectFileInViewer(chatPage, fileName);
    // Drawn in the app when the viewer can read the file's bytes and its
    // reader starts, framed otherwise (a bucket that lets no other site read).
    const drawn = chatPage.binaryCanvasPdfPages.getByRole('group', {
      name: 'Page 1 of 1',
    });
    const framed = chatPage.binaryCanvasPdf.and(
      chatPage.page.locator('[src^="https://"], [src^="blob:"]'),
    );
    await expect(drawn.or(framed)).toBeVisible({ timeout: 30_000 });
    await expectNoPreviewProblem(chatPage);
    await expect(chatPage.binaryCanvasExport).toBeEnabled();
  });

  test('admin asks the agent for a Word file and the file viewer draws the document', async ({
    chatPage,
  }) => {
    const fileName = 'e2e-notes.docx';
    const line = `${MARKER} Word file`;
    await chatPage.sendMessage(
      `In your virtual machine, use Python with the python-docx package (install it with pip if it is missing) to create a Word document named ${fileName} whose only paragraph is "${line}". ${RUN_AND_SHARE_ONLY(fileName)}`,
    );

    await expectFileInViewer(chatPage, fileName);
    await expect(chatPage.binaryCanvasDocx.getByText(line)).toBeVisible({
      timeout: 60_000,
    });
    await expectNoPreviewProblem(chatPage);

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe(fileName);
    const bytes = await chatPage.readDownloadBuffer(download);
    expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK');
  });

  test('admin asks the agent for an Excel file and the file viewer shows its table', async ({
    chatPage,
  }) => {
    const fileName = 'e2e-fruit.xlsx';
    await chatPage.sendMessage(
      `In your virtual machine, use Python with the openpyxl package (install it with pip if it is missing) to create an Excel workbook named ${fileName} with one sheet whose cell A1 is "Fruit", B1 is "Count", A2 is "Apples" and B2 is 3. ${RUN_AND_SHARE_ONLY(fileName)}`,
    );

    await expectFileInViewer(chatPage, fileName);
    await expect(
      chatPage.binaryCanvasXlsx.getByRole('columnheader', { name: 'Fruit' }),
    ).toBeVisible({ timeout: 60_000 });
    await expect(
      chatPage.binaryCanvasXlsx.getByRole('cell', { name: 'Apples' }),
    ).toBeVisible();
    await expectNoPreviewProblem(chatPage);

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe(fileName);
    const bytes = await chatPage.readDownloadBuffer(download);
    expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK');
  });

  test('admin asks the agent for an html file and it runs as a page in the file viewer', async ({
    chatPage,
  }) => {
    const fileName = 'e2e-page.html';
    await chatPage.sendMessage(
      `In your virtual machine, write a file named ${fileName} whose content is exactly the text below, unchanged, then share the file with me.\n\n${PAGE_HTML}`,
    );

    await expectFileInViewer(chatPage, fileName);
    await expect(chatPage.binaryCanvasHtml).toBeVisible({ timeout: 30_000 });
    await expect(chatPage.binaryCanvasHtml).toHaveAttribute(
      'src',
      /\/api\/html-preview\/?\?preview=[0-9a-f]{16}$/,
    );
    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(filePage.locator('#out')).toHaveText('off', {
      timeout: 30_000,
    });
    await filePage.locator('#go').click();
    await expect(filePage.locator('#out')).toHaveText('on');
    await expectNoPreviewProblem(chatPage);

    // vmf-07: the same file can be read as code and the page keeps running.
    await expect(chatPage.binaryCanvasViewTabs).toBeVisible();
    await expect(chatPage.binaryCanvasPreviewTab).toHaveText('Preview');
    await expect(chatPage.binaryCanvasCodeTab).toHaveText('Code');
    await expect(chatPage.binaryCanvasPreviewTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await chatPage.binaryCanvasCodeTab.click();
    await expect(chatPage.binaryCanvasCodeTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(chatPage.binaryCanvasCode).toBeVisible();
    await expect(chatPage.binaryCanvasCodeText).toContainText('id="go"');
    await expect(chatPage.binaryCanvasCopy).toBeVisible();
    await chatPage.binaryCanvasPreviewTab.click();
    await expect(chatPage.binaryCanvasCode).toHaveCount(0);
    await expect(chatPage.binaryCanvasCopy).toHaveCount(0);
    await expect(chatPage.binaryCanvasHtmlPage().locator('#out')).toHaveText(
      'on',
    );

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe(fileName);
    expect(await chatPage.readDownloadText(download)).toContain('id="go"');
  });

  // vmf-06: a script is a text file, so it opens in the code view, not the editor.
  test('admin asks the agent for a Python file and the file view shows its code', async ({
    chatPage,
  }) => {
    const fileName = 'e2e-script.py';
    await chatPage.sendMessage(
      `In your virtual machine, write a file named ${fileName} whose content is exactly the text below, unchanged, then share the file with me.\n\n${SCRIPT}`,
    );

    await expectFileInViewer(chatPage, fileName);
    await expect(chatPage.binaryCanvasCode).toBeVisible({ timeout: 30_000 });
    await expect(chatPage.binaryCanvasCodeLines).toBeVisible();
    const shown = await chatPage.codeViewText();
    expect(shown).toContain('# Greets the person by name');
    expect(shown).toContain('\n    return "Hello, " + name');
    expect(shown).toContain('if __name__ == "__main__":');
    await expectNoPreviewProblem(chatPage);
    await expect(chatPage.canvasMessagePreview).toContainText('Python file');

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe(fileName);
    expect((await chatPage.readDownloadText(download)).trimEnd()).toBe(SCRIPT);
  });
});
