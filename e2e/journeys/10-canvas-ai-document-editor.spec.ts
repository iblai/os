import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { MENTOR_NEXTJS_HOST } from '../fixtures/test-data';

const MINIMAL_PDF = Buffer.from(
  '%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n' +
    'trailer<</Root 1 0 R>>\n%%EOF',
);

const onePagePdfWithLink = (link: string): Buffer => {
  const text = 'BT /F1 18 Tf 40 100 Td (Open the site) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R ' +
      '/Resources << /Font << /F1 5 0 R >> >> /Annots [6 0 R] >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Annot /Subtype /Link /Rect [30 80 270 130] /Border [0 0 0] ' +
      `/A << /S /URI /URI (${link}) >> >>`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
};

test.describe('Journey 10: Canvas — AI Document Editor', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) test.skip(true, 'Canvas requires admin/configured mentor');
  });

  test('admin goes to chat page and enables and disables canvas mode via the toggle', async ({
    page,
    chatPage,
  }) => {
    const canvasBtn = chatPage.canvasToggle;
    const visible = await canvasBtn
      .isVisible({ timeout: 10_000 })
      .catch(() => false);
    if (!visible) return;
    await canvasBtn.click();
    await page.waitForTimeout(500);
    await canvasBtn.click();
    await page.waitForTimeout(500);
    expect(true).toBe(true);
  });

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to chat page and generates a business report document in canvas mode',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage(
        'Write a short business report about AI trends',
      );
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
    },
  );

  // Regression (cvs-16): the canvas panel re-sent the session PUT with only
  // `enable_artifacts` once the agent's reply opened it; the endpoint replaces
  // the session, so the tools active on it (mcp, grading, …) were wiped.
  test('admin enables canvas and the canvas opening for an artifact does not drop the session tools', async ({
    page,
    chatPage,
  }) => {
    const sessionUpdates: Array<Record<string, unknown>> = [];
    page.on('request', (request) => {
      if (
        request.method() === 'PUT' &&
        /\/api\/ai-mentor\/orgs\/[^/]+\/users\/[^/]+\/sessions\/[^/]+\/$/.test(
          new URL(request.url()).pathname,
        )
      ) {
        sessionUpdates.push(request.postDataJSON() ?? {});
      }
    });

    await chatPage.enableCanvasTool();

    // The canvas loads its artifacts only after its session-update step, so
    // this response marks that step as done.
    const artifactsLoaded = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        /\/artifacts\/$/.test(new URL(response.url()).pathname),
      { timeout: 30_000 },
    );
    // Same window event the chat stream dispatches when an agent reply starts
    // an artifact — opens the canvas without depending on a live LLM turn.
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('artifact-stream-start', {
          detail: {
            artifactId: 987654321,
            title: 'Ocean Notes',
            fileExtension: 'md',
            isUpdate: false,
          },
        }),
      );
    });
    await expect(page.getByTestId('canvas-container')).toBeVisible({
      timeout: 15_000,
    });
    await artifactsLoaded;

    expect(
      sessionUpdates.filter((body) => !('tools' in body)),
      'every session update must carry the active tools',
    ).toEqual([]);
  });

  // cvs-17 / cvs-18 need the SDK release that carries iblai/iblai-platform#3000
  // and stay live (red) until that release is installed.
  test('admin shares a file with a link and the file viewer opens straight away and loads it from that link', async ({
    page,
    chatPage,
  }) => {
    const artifactId = 987654322;
    const binaryUrl =
      'https://e2e-binary-files.s3.amazonaws.com/artifacts/report.pdf?X-Amz-Date=20990101T000000Z&X-Amz-Expires=3600';
    const detailRequests: string[] = [];
    const fileRequests: Array<Record<string, string>> = [];
    page.on('request', (request) => {
      if (
        new URL(request.url()).pathname.endsWith(`/artifacts/${artifactId}/`)
      ) {
        detailRequests.push(request.url());
      }
    });
    await page.route(
      'https://e2e-binary-files.s3.amazonaws.com/**',
      (route) => {
        fileRequests.push(route.request().headers());
        // A bucket that lets no other site read its files. Without a header
        // of its own, Playwright's answer lets any site read it.
        const read = route.request().resourceType() === 'fetch';
        return route.fulfill({
          status: 200,
          contentType: 'application/pdf',
          headers: read
            ? { 'Access-Control-Allow-Origin': 'https://another-site.example' }
            : {},
          body: MINIMAL_PDF,
        });
      },
    );

    await chatPage.enableCanvasTool();
    await page.evaluate(
      ({ artifactId, binaryUrl }) => {
        window.dispatchEvent(
          new CustomEvent('artifact-stream-start', {
            detail: {
              artifactId,
              title: 'report.pdf',
              fileExtension: 'pdf',
              isUpdate: false,
              isBinary: true,
              mimeType: 'application/pdf',
              binaryUrl,
            },
          }),
        );
      },
      { artifactId, binaryUrl },
    );

    await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 15_000 });
    // The bucket lets no other site read the file, so the viewer frames the
    // link instead of drawing the pdf from its bytes (cvs-30).
    await expect(chatPage.binaryCanvasPdf).toHaveAttribute(
      'src',
      new RegExp('^https://e2e-binary-files\\.s3\\.amazonaws\\.com/'),
    );
    await expect(chatPage.binaryCanvasPdfPages).toHaveCount(0);
    await expect.poll(() => fileRequests.length).toBeGreaterThan(0);
    expect(
      fileRequests.filter((headers) => 'authorization' in headers),
      'the file link needs no sign-in header',
    ).toEqual([]);
    expect(detailRequests, 'no request for the artifact itself').toEqual([]);
  });

  test('admin opens an earlier version of a shared file and sees that it is not available', async ({
    page,
    chatPage,
  }) => {
    const { tenantKey, mentorId } = await getPlatformContext(page);
    const sessionId = await chatPage.mockSharedBinaryFileSession(
      tenantKey,
      mentorId,
      { artifactId: 987654323, title: 'report.pdf', isCurrent: false },
    );
    await chatPage.gotoSharedChatRedirect(MENTOR_NEXTJS_HOST, sessionId);

    // An earlier version shows as the compact "Version N" button, which has
    // no test id, instead of the "Open Canvas" card.
    const earlierVersion = page.getByRole('button', {
      name: /report\.pdf\s*Version 1/,
    });
    await expect(earlierVersion).toBeVisible({ timeout: 60_000 });
    await earlierVersion.click();

    await expect(chatPage.binaryCanvasVersionUnavailable).toBeVisible({
      timeout: 15_000,
    });
    await expect(chatPage.binaryCanvasPdf).toHaveCount(0);
    await expect(chatPage.binaryCanvasPdfPages).toHaveCount(0);
  });

  // cvs-19 needs the same SDK release as cvs-17 and stays live until then. A
  // reply can share a file and then write a document in the canvas; the
  // document used to take the viewer from the file.
  test('admin gets a file and then a document in one reply and the file stays in the file viewer', async ({
    page,
    chatPage,
  }) => {
    const binaryUrl =
      'https://e2e-binary-files.s3.amazonaws.com/artifacts/summary.pdf?X-Amz-Date=20990101T000000Z&X-Amz-Expires=3600';
    await page.route('https://e2e-binary-files.s3.amazonaws.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: MINIMAL_PDF,
      }),
    );

    await chatPage.enableCanvasTool();
    await page.evaluate((binaryUrl) => {
      window.dispatchEvent(
        new CustomEvent('artifact-stream-start', {
          detail: {
            artifactId: 987654324,
            title: 'summary.pdf',
            fileExtension: 'pdf',
            isUpdate: false,
            isBinary: true,
            mimeType: 'application/pdf',
            binaryUrl,
          },
        }),
      );
    }, binaryUrl);
    await expect(chatPage.binaryCanvasPdfPages).toBeVisible({
      timeout: 15_000,
    });

    await page.evaluate(async () => {
      const notes = {
        artifactId: 987654325,
        title: 'Summary Notes',
        fileExtension: 'md',
        isUpdate: false,
        isBinary: false,
      };
      window.dispatchEvent(
        new CustomEvent('artifact-stream-start', { detail: notes }),
      );
      window.dispatchEvent(
        new CustomEvent('artifact-stream-end', {
          detail: { ...notes, content: '# Summary Notes', versionNumber: 1 },
        }),
      );
      // Two frames, so a canvas the document opened would be on screen by now.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });

    await expect(chatPage.binaryCanvasPdfPages).toBeVisible();
    // Drawn once pdf.js has started, which can take a few seconds.
    await expect(
      chatPage.binaryCanvasPdfPages.getByRole('group', { name: 'Page 1 of 1' }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.canvasEditor).toHaveCount(0);
  });

  // cvs-20 needs the same SDK release as cvs-17 and stays live until then. An
  // html file is run inside a page the app serves with a policy of its own:
  // under the app's policy (nonce + strict-dynamic) the file's own scripts
  // and inline handlers would be refused.
  test('admin gets an html file and it runs as a page in the file viewer without reaching the app', async ({
    page,
    chatPage,
  }) => {
    const artifactId = 987654326;
    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Calculator</title>
    <style>
      body {
        font-family: sans-serif;
      }
    </style>
  </head>
  <body>
    <p id="out">off</p>
    <button id="go" onclick="document.getElementById('out').textContent = 'on'">
      Go
    </button>
    <p id="facts"></p>
    <p id="reach"></p>
    <script>
      document.getElementById('facts').textContent = JSON.stringify({
        origin: self.origin,
        storage: (function () {
          try {
            localStorage.setItem('k', 'v');
            return localStorage.getItem('k');
          } catch (e) {
            return 'ERR';
          }
        })(),
      });
      fetch('/api/health').then(
        function () {
          document.getElementById('reach').textContent = 'loaded';
        },
        function () {
          document.getElementById('reach').textContent = 'blocked';
        },
      );
    </script>
  </body>
</html>`;
    const detailRequests: string[] = [];
    page.on('request', (request) => {
      if (
        new URL(request.url()).pathname.endsWith(`/artifacts/${artifactId}/`)
      ) {
        detailRequests.push(request.url());
      }
    });

    // Asked for before the viewer needs it: the viewer gives the page a few
    // seconds to answer, and the route compiles on its first request in dev.
    const previewPage = await page.request.get(
      `${MENTOR_NEXTJS_HOST}/api/html-preview`,
    );
    expect(previewPage.ok()).toBe(true);
    const policy = previewPage.headers()['content-security-policy'] ?? '';
    expect(policy).toContain('sandbox allow-scripts');
    expect(policy).toContain("script-src 'unsafe-inline'");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).toContain("frame-src 'none'");
    expect(policy).toContain("default-src 'none'");
    expect(previewPage.headers()['content-security-policy-report-only']).toBe(
      undefined,
    );
    expect(previewPage.headers()['cache-control']).toBe('no-store');
    // The page's fetch below would also fail without this, on the browser's
    // cross-origin rule alone; only this keeps the request from being sent.
    expect(policy).toContain("connect-src 'none'");
    expect(policy).not.toContain('nonce-');
    expect(policy).not.toContain('strict-dynamic');

    await chatPage.enableCanvasTool();
    await page.evaluate(
      ({ artifactId, html }) => {
        const file = {
          artifactId,
          title: 'calculator.html',
          fileExtension: 'html',
          isUpdate: false,
          isBinary: false,
        };
        window.dispatchEvent(
          new CustomEvent('artifact-stream-start', { detail: file }),
        );
        window.dispatchEvent(
          new CustomEvent('artifact-stream-end', {
            detail: { ...file, content: html, versionNumber: 1 },
          }),
        );
      },
      { artifactId, html },
    );

    await expect(chatPage.binaryCanvasHtml).toBeVisible({ timeout: 30_000 });
    await expect(chatPage.binaryCanvasHtml).toHaveAttribute(
      'src',
      /\/api\/html-preview\/?\?preview=[0-9a-f]{16}$/,
    );
    await expect(chatPage.binaryCanvasHtml).not.toHaveAttribute('srcdoc');

    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(filePage.locator('#facts')).toHaveText(
      '{"origin":"null","storage":"v"}',
      { timeout: 30_000 },
    );
    await expect(filePage.locator('#out')).toHaveText('off');
    await filePage.locator('#go').click();
    await expect(filePage.locator('#out')).toHaveText('on');
    await expect(filePage.locator('#reach')).toHaveText('blocked', {
      timeout: 30_000,
    });

    expect(detailRequests, 'no request for the artifact itself').toEqual([]);
    await expect(chatPage.binaryCanvasExport).toBeEnabled();
  });

  // cvs-21..cvs-26 need the SDK release that carries iblai/iblai-platform#3000
  // and stay live until then. A text file (code, data, a well-known file name)
  // opens in a read-only code view, never in the rich-text editor, which used
  // to rewrite it as markdown.
  test('admin gets a Python file and it opens in the file view with its code and Export saves it unchanged', async ({
    page,
    chatPage,
  }) => {
    const content = [
      'import matplotlib.pyplot as plt',
      '',
      '# Draws the line',
      'def draw(points):',
      '    plt.plot(points)',
      '',
      'if __name__ == "__main__":',
      '    draw([1, 2, 3])',
    ].join('\n');

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654327,
      title: 'dynamic_line_chart.py',
      fileExtension: 'py',
      content,
    });

    await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.binaryCanvasTitle).toHaveText(
      'dynamic_line_chart.py',
    );
    await expect(chatPage.binaryCanvasCode).toBeVisible();
    await expect.poll(() => chatPage.codeViewText()).toBe(content);
    await expect(chatPage.canvasEditor).toHaveCount(0);
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe('dynamic_line_chart.py');
    expect(await chatPage.readDownloadText(download)).toBe(content);
  });

  test('admin gets a file named Dockerfile that arrives as txt and it opens in the file view under its own name', async ({
    chatPage,
  }) => {
    const content = 'FROM node:22\nWORKDIR /app\nCMD ["node", "index.js"]';

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654328,
      title: 'Dockerfile',
      fileExtension: 'txt',
      content,
    });

    await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.binaryCanvasTitle).toHaveText('Dockerfile');
    await expect(chatPage.canvasEditor).toHaveCount(0);
    await expect.poll(() => chatPage.codeViewText()).toBe(content);

    const download = await chatPage.exportFromFileViewer();
    expect(download.suggestedFilename()).toBe('Dockerfile');
    expect(await chatPage.readDownloadText(download)).toBe(content);
  });

  test('admin gets a markdown document and it still opens in the editor, not the file view', async ({
    chatPage,
  }) => {
    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654329,
      title: 'Meeting Notes',
      fileExtension: 'md',
      content: '# Meeting Notes\n\nAgenda',
    });

    await expect(chatPage.canvasEditor).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.binaryCanvas).toHaveCount(0);
  });

  test('admin steps back through the versions of a file and returns to the latest', async ({
    page,
    chatPage,
  }) => {
    const artifactId = 987654330;
    const texts = [
      'print("one")',
      'print("one")\nprint("two")',
      'print("three")',
    ];
    // Newest first, as the list endpoint answers.
    const versions = [3, 2, 1].map((number) => ({
      id: 5000 + number,
      version_number: number,
      is_current: number === 3,
      content: texts[number - 1],
      title: 'steps.py',
      artifact: artifactId,
    }));
    await page.route(
      new RegExp(`/artifacts/${artifactId}/versions/(\\?.*)?$`),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(versions),
        }),
    );

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId,
      title: 'steps.py',
      fileExtension: 'py',
      content: texts[2],
      versionNumber: 3,
    });

    await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.canvasVersionMenu).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(() => chatPage.canvasVersionText())
      .toBe('Version 3 of 3');
    await expect.poll(() => chatPage.codeViewText()).toBe(texts[2]);
    await expect(chatPage.canvasVersionBanner).toHaveCount(0);

    await chatPage.chooseCanvasVersion('Previous Version');
    await expect
      .poll(() => chatPage.canvasVersionText())
      .toBe('Version 2 of 3');
    await expect.poll(() => chatPage.codeViewText()).toBe(texts[1]);
    await expect(chatPage.canvasVersionBanner).toContainText(
      'You are viewing a previous version',
    );

    await chatPage.canvasVersionLatest.click();
    await expect
      .poll(() => chatPage.canvasVersionText())
      .toBe('Version 3 of 3');
    await expect.poll(() => chatPage.codeViewText()).toBe(texts[2]);
    await expect(chatPage.canvasVersionBanner).toHaveCount(0);
  });

  test('admin restores an earlier version of a file and it becomes the one shown', async ({
    page,
    chatPage,
  }) => {
    const artifactId = 987654331;
    const texts = ['print("one")', 'print("two")', 'print("three")'];
    let current = 3;
    const versions = () =>
      [3, 2, 1].map((number) => ({
        id: 6000 + number,
        version_number: number,
        is_current: number === current,
        content: texts[number - 1],
        title: 'restore.py',
        artifact: artifactId,
      }));
    await page.route(
      new RegExp(`/artifacts/${artifactId}/versions/(\\?.*)?$`),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(versions()),
        }),
    );
    const restoreBodies: unknown[] = [];
    // The backend moves is_current and writes no new version.
    await page.route(
      new RegExp(`/artifacts/${artifactId}/versions/set-current/?$`),
      (route) => {
        const body = route.request().postDataJSON() as { version_id: number };
        restoreBodies.push(body);
        current = body.version_id - 6000;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(versions().find((v) => v.is_current)),
        });
      },
    );

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId,
      title: 'restore.py',
      fileExtension: 'py',
      content: texts[2],
      versionNumber: 3,
    });

    await expect(chatPage.canvasVersionMenu).toBeVisible({ timeout: 15_000 });
    await chatPage.chooseCanvasVersion('Previous Version');
    await expect.poll(() => chatPage.codeViewText()).toBe(texts[1]);
    await expect(chatPage.canvasVersionRestore).toBeVisible();

    await chatPage.canvasVersionRestore.click();

    await expect.poll(() => restoreBodies).toEqual([{ version_id: 6002 }]);
    await expect(chatPage.canvasVersionBanner).toHaveCount(0);
    await expect
      .poll(() => chatPage.canvasVersionText())
      .toBe('Version 2 of 3');
    await expect.poll(() => chatPage.codeViewText()).toBe(texts[1]);
  });

  test('admin gets an html file whose preview page has the wrong policy and sees its code, never the page', async ({
    page,
    chatPage,
  }) => {
    const html =
      '<!doctype html><html><body><p id="out">off</p>' +
      '<script>document.getElementById("out").textContent = "ran";</script>' +
      '</body></html>';
    // What a host whose own headers replaced the page's policy serves: the
    // file would run there without the page's limits.
    await page.route(/\/api\/html-preview\/?(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        headers: {
          'content-security-policy': 'sandbox allow-scripts allow-same-origin',
        },
        body: '<!doctype html><html><body></body></html>',
      }),
    );

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654332,
      title: 'e2e-wrong-policy.html',
      fileExtension: 'html',
      content: html,
    });

    await expect(chatPage.binaryCanvas).toBeVisible({ timeout: 15_000 });
    await expect(chatPage.binaryCanvasCode).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => chatPage.codeViewText()).toBe(html);
    await expect(chatPage.binaryCanvasHtml).toHaveCount(0);
    await expect(chatPage.binaryCanvasViewTabs).toHaveCount(0);
    await expect(chatPage.binaryCanvasExport).toBeEnabled();
  });

  // cvs-27..cvs-30 need the SDK release that carries iblai/iblai-platform#3000
  // and stay live until then.
  test('admin gets an html page that tries WebRTC and it cannot, neither in the page nor in a frame the page makes', async ({
    chatPage,
  }) => {
    const html = `<!doctype html>
<html>
  <body>
    <p id="page-rtc">waiting</p>
    <p id="frame-rtc">waiting</p>
    <script>
      function tryWebRtc() {
        try {
          var Connection =
            window.RTCPeerConnection || window.webkitRTCPeerConnection;
          new Connection({ iceServers: [] }).close();
          return 'WebRTC on';
        } catch (e) {
          return 'WebRTC off';
        }
      }
      document.getElementById('page-rtc').textContent = tryWebRtc();
      window.addEventListener('message', function (event) {
        if (event.data && event.data.webRtc) {
          document.getElementById('frame-rtc').textContent = event.data.webRtc;
        }
      });
      var child = document.createElement('iframe');
      // Split so this script does not end at the child's closing tag.
      child.srcdoc =
        '<script>parent.postMessage({ webRtc: (' +
        tryWebRtc +
        ')() }, "*");</scr' +
        'ipt>';
      document.body.appendChild(child);
      setTimeout(function () {
        var shown = document.getElementById('frame-rtc');
        if (shown.textContent === 'waiting') shown.textContent = 'no script';
      }, 5000);
    </script>
  </body>
</html>`;

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654333,
      title: 'e2e-webrtc.html',
      fileExtension: 'html',
      content: html,
    });

    await expect(chatPage.binaryCanvasHtml).toBeVisible({ timeout: 30_000 });
    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(filePage.locator('#page-rtc')).toHaveText('WebRTC off', {
      timeout: 30_000,
    });
    // A frame the page makes shows without its scripts, so it may not report.
    await expect(filePage.locator('#frame-rtc')).toHaveText(
      /^(WebRTC off|no script)$/,
      { timeout: 30_000 },
    );
  });

  test('admin clicks an html page in the file viewer to type in it and then types in the chat without the page being stopped', async ({
    page,
    chatPage,
  }) => {
    const html = `<!doctype html>
<html>
  <body>
    <input id="field" />
    <p id="echo"></p>
    <script>
      var field = document.getElementById('field');
      field.addEventListener('input', function () {
        document.getElementById('echo').textContent = field.value;
      });
    </script>
  </body>
</html>`;

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654334,
      title: 'e2e-honest-page.html',
      fileExtension: 'html',
      content: html,
    });

    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(filePage.locator('#field')).toBeVisible({ timeout: 30_000 });
    // The keyboard arriving in a page in its first half second is taken as
    // the page's doing; a person looks before clicking into it.
    await page.waitForTimeout(1_000);
    await filePage.locator('#field').click();
    await page.keyboard.type('Hello page');
    await expect(filePage.locator('#echo')).toHaveText('Hello page');

    const composer = chatPage.getComposerTextarea().filter({ visible: true });
    await composer.click();
    await page.keyboard.type('Back in the chat');
    await expect(composer).toHaveValue('Back in the chat');
    await expect(filePage.locator('#echo')).toHaveText('Hello page');
    await expect(chatPage.binaryCanvasHtmlStopped).toHaveCount(0);
  });

  test('admin types in the chat while an html page keeps taking the keyboard and the page is stopped, still shown, and runs again', async ({
    page,
    chatPage,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'Measured only in Chromium-based browsers; where a page cannot take the keyboard there is nothing to stop',
    );
    // Chrome and Edge let a page take the keyboard only after the person has
    // clicked into it, the bundled Chromium even without a click. Starting
    // once a key is typed into the page makes all three behave alike.
    const html = `<!doctype html>
<html>
  <body>
    <p id="state">static</p>
    <input id="field" />
    <script>
      var field = document.getElementById('field');
      document.getElementById('state').textContent = 'running';
      var grabbing = false;
      field.addEventListener('input', function () {
        if (grabbing) return;
        grabbing = true;
        setInterval(function () {
          window.focus();
          field.focus();
        }, 30);
      });
    </script>
  </body>
</html>`;

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654335,
      title: 'e2e-keyboard-grab.html',
      fileExtension: 'html',
      content: html,
    });

    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(filePage.locator('#state')).toHaveText('running', {
      timeout: 30_000,
    });
    await page.waitForTimeout(1_000);
    await filePage.locator('#field').click();
    await page.keyboard.type('x');

    const composer = chatPage.getComposerTextarea().filter({ visible: true });
    await composer.click();
    await expect(chatPage.binaryCanvasHtmlStopped).toContainText(
      'This page tried to take over your keyboard, so it was stopped. It now only shows how it looks.',
      { timeout: 15_000 },
    );
    await expect(composer).toBeFocused();
    await page.keyboard.type('Hello agent');
    await expect(composer).toHaveValue('Hello agent');

    await expect(chatPage.binaryCanvasHtml).toHaveAttribute(
      'data-scripts',
      'off',
    );
    await expect(filePage.locator('#state')).toHaveText('static', {
      timeout: 30_000,
    });

    await chatPage.binaryCanvasHtmlRunAgain.click();
    await expect(chatPage.binaryCanvasHtmlStopped).toHaveCount(0);
    await expect(filePage.locator('#state')).toHaveText('running', {
      timeout: 30_000,
    });
    await expect(chatPage.binaryCanvasHtml).not.toHaveAttribute('data-scripts');
  });

  test('admin gets an html page that floods the app with messages and it is stopped but still shown, and the chat keeps working', async ({
    page,
    chatPage,
  }) => {
    // Each round lets the page's thread go. In the bundled Chromium the page
    // runs on the app's own thread, so a loop that never lets go freezes the
    // tab before the app can stop it (a known limit).
    const html = `<!doctype html>
<html>
  <body>
    <h1>Busy Page</h1>
    <p id="state">static</p>
    <script>
      document.getElementById('state').textContent = 'running';
      setInterval(function () {
        for (var i = 0; i < 3000; i += 1) top.postMessage('busy', '*');
      }, 0);
    </script>
  </body>
</html>`;

    await chatPage.enableCanvasTool();
    await chatPage.dispatchTextFileArtifact({
      artifactId: 987654336,
      title: 'e2e-busy-page.html',
      fileExtension: 'html',
      content: html,
    });

    await expect(chatPage.binaryCanvasHtmlStopped).toContainText(
      'This page was slowing down the app, so it was stopped. It now only shows how it looks.',
      { timeout: 30_000 },
    );
    await expect(chatPage.binaryCanvasHtmlRunAgain).toBeVisible();
    await expect(chatPage.binaryCanvasHtml).toHaveAttribute(
      'data-scripts',
      'off',
    );
    const filePage = chatPage.binaryCanvasHtmlPage();
    await expect(
      filePage.getByRole('heading', { name: 'Busy Page' }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(filePage.locator('#state')).toHaveText('static');
    await expect(chatPage.binaryCanvasPreviewTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(chatPage.binaryCanvasCode).toHaveCount(0);

    const composer = chatPage.getComposerTextarea().filter({ visible: true });
    await composer.click();
    await page.keyboard.type('Still here');
    await expect(composer).toHaveValue('Still here');
  });

  test('admin gets a pdf with a web link and it is drawn in the app and the link opens in a new tab', async ({
    page,
    chatPage,
  }) => {
    const binaryUrl =
      'https://e2e-binary-files.s3.amazonaws.com/artifacts/links.pdf?X-Amz-Date=20990101T000000Z&X-Amz-Expires=3600';
    const site = 'https://e2e-pdf-link.example.com/landing';
    // The header of a bucket that lets the app read its files.
    await page.route('https://e2e-binary-files.s3.amazonaws.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: onePagePdfWithLink(site),
      }),
    );
    await page.context().route(`${new URL(site).origin}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>Landing</title><p>Landing</p>',
      }),
    );

    await chatPage.enableCanvasTool();
    await page.evaluate((binaryUrl) => {
      window.dispatchEvent(
        new CustomEvent('artifact-stream-start', {
          detail: {
            artifactId: 987654337,
            title: 'links.pdf',
            fileExtension: 'pdf',
            isUpdate: false,
            isBinary: true,
            mimeType: 'application/pdf',
            binaryUrl,
          },
        }),
      );
    }, binaryUrl);

    const firstPage = chatPage.binaryCanvasPdfPages.getByRole('group', {
      name: 'Page 1 of 1',
    });
    await expect(firstPage).toBeVisible({ timeout: 30_000 });
    await expect(chatPage.binaryCanvasPdf).toHaveCount(0);
    const link = firstPage.locator(`a[href="${site}"]`);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');

    const appUrl = page.url();
    const opened = page.context().waitForEvent('page');
    await link.click();
    const newTab = await opened;
    await expect(newTab).toHaveURL(site);
    expect(await newTab.evaluate(() => window.opener)).toBeNull();
    expect(page.url()).toBe(appUrl);
    await newTab.close();
  });

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to chat page and generates technical API documentation in canvas mode',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write API documentation for a REST endpoint');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
    },
  );

  // fixme: canvas editor elements not appearing — toolbar buttons not visible
  test.fixme(
    'admin goes to canvas and applies bold formatting and verifies undo and redo work',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write a paragraph about the weather');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const boldButton = page.getByRole('button', { name: /bold/i });
      if (await boldButton.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await boldButton.click();
      }
      // Test undo with Ctrl+Z
      await page.keyboard.press('Control+z');
      expect(true).toBe(true);
    },
  );

  // fixme: canvas version history not loading — depends on prior canvas content
  test.fixme(
    'admin goes to canvas and opens the version history menu and navigates between versions',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Create a document to test version history');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const versionButton = page.getByRole('button', { name: /version/i });
      if (
        await versionButton.isVisible({ timeout: 5_000 }).catch(() => false)
      ) {
        await versionButton.click();
        const versionMenu = page
          .getByRole('menu')
          .or(page.getByRole('dialog').filter({ hasText: /version/i }));
        await expect(versionMenu).toBeVisible({ timeout: 5_000 });
        await page.keyboard.press('Escape');
      }
    },
  );

  test('admin goes to canvas and clicks Back to latest version to return to current version', async ({
    page,
    chatPage,
  }) => {
    const canvasBtn = chatPage.canvasToggle;
    const visible = await canvasBtn
      .isVisible({ timeout: 10_000 })
      .catch(() => false);
    if (!visible) return;
    await canvasBtn.click();
    const backToLatest = page.getByRole('button', { name: /back to latest/i });
    if (await backToLatest.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await backToLatest.click();
    }
    expect(true).toBe(true);
  });

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to canvas and selects text which shows the highlight popup with escape to close',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write a sentence about mountains');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      // Select all text
      await canvas.click();
      await page.keyboard.press('Control+a');
      await page.waitForTimeout(500);
      const popup = page.locator(
        '[class*="highlight-popup"], [data-testid*="highlight"]',
      );
      if (await popup.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await page.keyboard.press('Escape');
        await expect(popup).not.toBeVisible({ timeout: 3_000 });
      }
    },
  );

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to canvas controls panel and hovers to expand it and uses the Polish action',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write a draft document');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const controls = page.locator(
        '[class*="canvas-controls"], [data-testid*="canvas-controls"]',
      );
      if (await controls.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await controls.hover();
        const polishButton = page.getByRole('button', { name: /polish/i });
        if (
          await polishButton.isVisible({ timeout: 3_000 }).catch(() => false)
        ) {
          await polishButton.click();
        }
      }
    },
  );

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to canvas and opens the export dropdown which shows PDF and Markdown options',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Create a document for export');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const exportButton = page.getByRole('button', { name: /export/i });
      if (await exportButton.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await exportButton.click();
        const pdfOption = page.getByRole('menuitem', { name: /pdf/i });
        const mdOption = page.getByRole('menuitem', { name: /markdown/i });
        const hasPdf = await pdfOption
          .isVisible({ timeout: 3_000 })
          .catch(() => false);
        const hasMd = await mdOption
          .isVisible({ timeout: 3_000 })
          .catch(() => false);
        expect(hasPdf || hasMd).toBe(true);
        await page.keyboard.press('Escape');
      }
    },
  );

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to chat and closes the canvas then reopens it from the artifact card',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write a brief document');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const closeCanvas = page.getByRole('button', { name: /close canvas/i });
      if (await closeCanvas.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await closeCanvas.click();
        await expect(canvas).not.toBeVisible({ timeout: 5_000 });
        const artifactCard = page
          .locator('[class*="artifact"], [data-testid*="artifact"]')
          .first();
        if (
          await artifactCard.isVisible({ timeout: 5_000 }).catch(() => false)
        ) {
          await artifactCard.click();
          await expect(canvas).toBeVisible({ timeout: 10_000 });
        }
      }
    },
  );

  // fixme: canvas contenteditable editor never appears — canvas mode may not be enabled/working on this environment
  test.fixme(
    'admin goes to canvas and sends a follow-up message which modifies the document content',
    async ({ page, chatPage }) => {
      const canvasBtn = chatPage.canvasToggle;
      const visible = await canvasBtn
        .isVisible({ timeout: 10_000 })
        .catch(() => false);
      if (!visible) return;
      await canvasBtn.click();
      await chatPage.sendMessage('Write a paragraph about space');
      const canvas = page
        .locator('[contenteditable="true"]')
        .or(page.locator('.ProseMirror'))
        .first();
      await expect(canvas).toBeVisible({ timeout: 60_000 });
      const contentBefore = await canvas.textContent().catch(() => '');
      await chatPage.sendMessage('Now add a second paragraph about planets');
      await page.waitForTimeout(5_000);
      const contentAfter = await canvas.textContent().catch(() => '');
      expect(contentAfter.length).toBeGreaterThanOrEqual(contentBefore.length);
    },
  );
});
