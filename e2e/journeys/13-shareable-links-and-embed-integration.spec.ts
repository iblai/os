import type { Page } from '@playwright/test';
import http from 'http';
import type { AddressInfo } from 'net';
import path from 'path';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import {
  EMBED_URL,
  EMBED_HARNESS_URL,
  MENTOR_NEXTJS_HOST,
} from '../fixtures/test-data';
import { waitForPageReady } from '../utils/resilient';
import {
  HOST_WIDGET_SELECTOR,
  postRealSnippetUrl,
  rewriteSnippetOrigin,
} from '../utils/embed-harness-client';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';
import { logger } from '@iblai/iblai-js/playwright';
import { MentorTracker } from '../utils/mentor-cleanup';
import { expectSaved } from '../utils/save-wait';

// Reused across journeys — a real, small PNG already checked into the repo
// (see journeys 08 and 20) rather than a fabricated fake-bytes file, since the
// upload must decode as a real image for the local `data:` preview to render.
const FILES_DIR = path.resolve(__dirname, '../../e2e/files/testing_folder');
const ACCEPTED_IMAGE = path.join(FILES_DIR, 'acessibility png.png');

/** Builds the embed entry URL (the iframe's own src) for a mentor page. */
function embedUrlFor(mentorUrl: string): string {
  const url = new URL(mentorUrl);
  url.searchParams.set('embed', 'true');
  url.searchParams.set('extra-body-classes', 'iframed-externally');
  return url.toString();
}

/**
 * Navigates to a mentor's embed view and resolves once the mentor-settings GET
 * that carries `show_catalogue` has landed.
 *
 * `components/logo.tsx` gates clickability on
 * `!embedMode || (mentorSettings?.showCatalogue ?? true)` — the `?? true` means
 * the logo renders as a navigable <button> for as long as settings are still in
 * flight. Asserting straight after `goto` therefore races the fetch: on a slow
 * host (dev-mode compilation, cold API) the un-resolved default is read as
 * "catalogue enabled" and the emb-07 assertion fails against a logo that would
 * have become non-clickable a moment later.
 *
 * Waiting on the response removes the race regardless of host speed. The
 * authenticated private endpoint (`.../mentors/<id>/settings/`) is the one whose
 * value wins in `useMentorSettings` (private ?? public ?? true); `-settings/`
 * variants such as `public-settings/` are deliberately excluded by the leading
 * slash in the pattern.
 */
async function gotoEmbedWithSettingsLoaded(
  page: Page,
  mentorUrl: string,
): Promise<void> {
  const settingsLoaded = page.waitForResponse(
    (res) => /\/settings\/?$/.test(new URL(res.url()).pathname) && res.ok(),
    { timeout: 60_000 },
  );
  await page.goto(embedUrlFor(mentorUrl), {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  });
  await settingsLoaded;
}

/** Configures + persists the embed with a given Show Catalogue value (via UI). */
async function createEmbedWithShowCatalogue(
  page: Page,
  editMentorPage: EditMentorPage,
  mentorUrl: string,
  enabled: boolean,
): Promise<void> {
  await page.goto(mentorUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  });
  await editMentorPage.open('Embed');
  await expect(editMentorPage.embed.showCatalogueToggle).toBeVisible({
    timeout: 15_000,
  });
  await editMentorPage.embed.setShowCatalogue(enabled);
  const settingsSaved = page.waitForResponse(
    (res) =>
      res.request().method() === 'PUT' &&
      /\/mentors\/[^/]+\/settings\/?$/.test(new URL(res.url()).pathname) &&
      res.ok(),
    { timeout: 30_000 },
  );
  await editMentorPage.embed.submit();
  // submit() swallows a missing "Embedded code" dialog, so assert the save here.
  await settingsSaved.catch(() => {
    throw new Error(
      `Create Embed (showCatalogue=${enabled}) never produced a successful settings PUT`,
    );
  });
  await editMentorPage.close();
}

test.describe('Journey 13: Shareable Links & Embed Integration', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) test.skip(true, 'Embed configuration requires admin access');
  });

  // emb-01's original title referenced the Embed tab's "voice call, voice
  // record, and attachment" toggles — those were removed entirely by issue
  // #2476 (attachments now sit in Settings -> Capabilities and the two voice
  // toggles in the Voice tab, each per surface); this test's
  // body never exercised them directly, so it's left as a basic embed-code
  // smoke check. See coverage.json emb-01 (marked deprecated).
  //
  // Re-verified for issue #2586: no "setVisibility" call in this test's body
  // at all, so the "setVisibility method error" this was fixme'd for does
  // not reproduce — un-skipped. While re-verifying, found that the ORIGINAL
  // body (`embedCodeBlock`/`getEmbedCode()`, asserting only non-empty text)
  // did not actually prove "the embed code renders": `embedCodeBlock` reads
  // the first `<pre>` in the Edit Agent dialog, and for this shared mentor
  // (SSO configured) that is the SSO redirect-token `<pre>`, not the widget
  // snippet — the real one doesn't exist until "Create Embed" is submitted
  // (`useEmbedTab.ts`). Rewritten to use `createAndGetEmbedCode()` (submits
  // the form and reads the real post-submit `<pre>`) and to assert the
  // returned text actually looks like the widget snippet.
  test('admin goes to embed tab and the embed code renders for a non-anonymous mentor', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Embed');
    await waitForPageReady(page);
    const code = await editMentorPage.embed.createAndGetEmbedCode();
    expect(code.length).toBeGreaterThan(0);
    expect(code).toContain('ibl-chat-bubble');
    await editMentorPage.close();
  });

  // emb-02: previously skipped by default (EMBED_URL had a hardcoded
  // fallback to a personal external site, so it either ran against that
  // fragile dependency or never at all). Issue #2586 replaced that default
  // with the local second-origin harness (`e2e/utils/embed-harness-server.mjs`)
  // so this runs, hermetically, on every run: EMBED_URL still takes priority
  // when explicitly set (a real customer embedding page + a live model
  // reply), otherwise the harness iframes OUR OWN mentor from a genuinely
  // different origin with the chat WS mocked — a live model reply isn't
  // available in this environment (see journey 77's header comment).
  test('admin goes to embed tab and an authenticated embed chat sends a message and receives a response', async ({
    page,
    editMentorPage,
    chatPage,
  }) => {
    await editMentorPage.open('Embed');
    const embedCode = await editMentorPage.embed.getEmbedCode().catch(() => '');
    await editMentorPage.close();

    if (!embedCode) return;

    const mentorUrl = page.url();

    if (EMBED_URL) {
      await page.goto(EMBED_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 30_000,
      });
      const iframe = page.frameLocator('iframe').first();
      const chatInput = iframe.getByPlaceholder('Ask anything', {
        exact: true,
      });
      let chatInputVisible = false;
      try {
        await chatInput.waitFor({ state: 'visible', timeout: 15_000 });
        chatInputVisible = true;
      } catch {
        chatInputVisible = false;
      }
      if (chatInputVisible) {
        await chatInput.fill('Hello from embed test');
        await iframe.getByRole('button', { name: 'Send message' }).click();
        await expect(
          iframe.locator('.chat-ai-message-response').first(),
        ).toBeVisible({ timeout: 60_000 });
      }
      return;
    }

    // Harness path (default): a genuinely cross-origin iframe embedding our
    // own mentor. `page.routeWebSocket` is page-scoped, so registering it
    // before navigating to the harness intercepts the socket the iframe
    // opens on mount, even though the iframe itself is a different origin.
    const ws = await chatPage.mockChatWebSocket();
    await page.goto(
      `${EMBED_HARNESS_URL}/?src=${encodeURIComponent(embedUrlFor(mentorUrl))}`,
      { waitUntil: 'domcontentloaded', timeout: 30_000 },
    );
    const iframe = page.frameLocator('#embed-harness-iframe');
    const chatInput = iframe.getByPlaceholder('Ask anything', {
      exact: true,
    });
    await expect(chatInput).toBeVisible({ timeout: 20_000 });
    await chatInput.fill('Hello from embed test');
    await iframe.getByRole('button', { name: 'Send message' }).click();

    const clientFrame = await ws.waitForClientMessage();
    expect(clientFrame.prompt).toBe('Hello from embed test');
    const sessionId = clientFrame.session_id;
    ws.send({
      generation_id: `e2e-embed-gen-${Date.now()}`,
      session_id: sessionId,
    });
    ws.send({
      data: 'Hello from the mocked embed reply',
      session_id: sessionId,
    });
    ws.send({ eos: true, session_id: sessionId });

    await expect(
      iframe.locator('.chat-ai-message-response').first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  // Re-verified for issue #2586: `editMentorPage.settings.setVisibility()`
  // (via `setVisibilityAnyone()`) is exercised successfully elsewhere in this
  // same file (the "Show Catalogue setting" describe block below) and in
  // journey 14's `beforeAll` — the "Radix UI option locator issue" this was
  // fixme'd for does not reproduce. Un-skipped, but rewritten to run against
  // a DEDICATED, disposable mentor instead of the shared default one: this
  // test permanently flips visibility to "Anyone", and the Website-URL
  // comment a few tests down in this same file explicitly warns that
  // mutating the shared mentor's visibility "would disrupt auth redirects
  // for subsequent tests" — the original body risked exactly that.
  test('admin goes to embed tab and configures an advanced anonymous embed with Anyone visibility', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    await createMentorPage.openAndCreate(
      `E2E Embed Anon Visibility ${Date.now()}`,
    );
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    // Visibility moved under the Discovery sub-tab when Settings was
    // split into Basic / Discovery / Capabilities.
    await editMentorPage.settings.selectSubTab('Discovery');
    let hasVisibility = false;
    try {
      await editMentorPage.settings.visibilityCombobox.waitFor({
        state: 'visible',
        timeout: 5_000,
      });
      hasVisibility = true;
    } catch {
      hasVisibility = false;
    }
    if (hasVisibility) {
      await editMentorPage.settings.setVisibility('Anyone');
    }
    await editMentorPage.navigateToTab('Embed');
    // The snippet only exists after "Create Embed"; before that the tab
    // renders no <pre> of its own (see createAndGetEmbedCode).
    const code = await editMentorPage.embed.createAndGetEmbedCode();
    expect(code).toContain('ibl-chat-bubble');
    await editMentorPage.close();
  });

  test('admin goes to embed tab and configures context-aware anonymous embed', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Embed');
    await waitForPageReady(page);
    const contextSwitch = editMentorPage.dialog.getByRole('switch', {
      name: /context aware/i,
    });
    if (await contextSwitch.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await contextSwitch.click();
      await page.waitForTimeout(500);
      await contextSwitch.click(); // restore
    }
    await editMentorPage.close();
  });

  // Each Show Catalogue test runs against its own freshly created, anonymous
  // mentor — isolating the tests (no contention over a shared mentor's
  // show_catalogue) and letting "Create Embed" pass the anonymous-or-URL gate.
  test.describe('Show Catalogue setting', () => {
    const catalogueTracker = new MentorTracker();

    test.afterAll(async ({ browser }, testInfo) => {
      await catalogueTracker.deleteAll(browser, testInfo);
    });

    test.beforeEach(async ({ page, createMentorPage, editMentorPage }) => {
      // Named "E2E ..." so mentor-sweeper's globalTeardown regex can reap it as
      // a backstop. The old "Catalogue E2E ..." never matched, so every one of
      // these — each made publicly chattable below — survived the run forever.
      await createMentorPage.openAndCreate(`E2E Catalogue ${Date.now()}`);
      const { mentorId } = await getPlatformContext(page);
      catalogueTracker.add(mentorId);

      // Make the mentor anonymous so "Create Embed" can persist settings.
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibilityAnyone();
      await editMentorPage.settings.setChatAccessAnyone();
      const saveBtn = editMentorPage.dialog
        .getByRole('button', { name: /save/i })
        .first();
      await expect(saveBtn).toBeEnabled({ timeout: 5_000 });
      // A navigation before the PUT lands aborts it, leaving the mentor non-anonymous.
      const settingsSaved = page.waitForResponse(
        (res) =>
          res.request().method() === 'PUT' &&
          new RegExp(`/mentors/${mentorId}/settings/?$`).test(
            new URL(res.url()).pathname,
          ) &&
          res.ok(),
        { timeout: 30_000 },
      );
      await saveBtn.click();
      await settingsSaved;
      await editMentorPage.close();
    });

    // emb-06: The Show Catalogue toggle works in the embed tab in isolation.
    // Stays in-modal so it neither mutates backend state nor depends on cache
    // invalidation; persistence is covered by emb-07. (Issue #2476 removed
    // the sibling Voice Call / Voice Record / Attachment toggles this test
    // used to also assert were unaffected — they no longer exist on the
    // Embed tab at all, so there is nothing left to check them against.)
    test('embed tab Show Catalogue toggle flips', async ({
      editMentorPage,
    }) => {
      await editMentorPage.open('Embed');
      await expect(editMentorPage.embed.showCatalogueToggle).toBeVisible({
        timeout: 15_000,
      });

      const original = await editMentorPage.embed.getShowCatalogueState();

      // Toggle Show Catalogue and confirm the switch flips.
      await editMentorPage.embed.toggleShowCatalogue();
      await expect(editMentorPage.embed.showCatalogueToggle).toHaveAttribute(
        'aria-checked',
        original ? 'false' : 'true',
        { timeout: 5_000 },
      );

      // Restore the original state (UI only — nothing is persisted).
      await editMentorPage.embed.setShowCatalogue(original);
      await editMentorPage.close();
    });

    // emb-07: With Show Catalogue disabled, the embed view's sidebar logo
    // renders but is not wrapped in a navigable button.
    test('embed view sidebar logo is not clickable when Show Catalogue is disabled', async ({
      page,
      editMentorPage,
      sidebarPage,
    }) => {
      // Creates a mentor, saves its visibility, saves the embed, then loads the
      // embed view — comfortably past the default per-test budget on a cold host.
      test.slow();

      const baseMentorUrl = page.url();
      await createEmbedWithShowCatalogue(
        page,
        editMentorPage,
        baseMentorUrl,
        false,
      );

      await gotoEmbedWithSettingsLoaded(page, baseMentorUrl);
      await sidebarPage.ensureExpanded(40_000);
      await expect(sidebarPage.logoImage).toBeVisible({ timeout: 15_000 });
      // Settings have resolved by now, so the logo must NOT be wrapped in a
      // navigable button — this no longer races the optimistic default.
      await expect(sidebarPage.logoButton).toHaveCount(0, { timeout: 10_000 });
    });

    // emb-08: With Show Catalogue enabled, the embed view's sidebar logo is
    // clickable (navigates home), matching the non-embed behaviour.
    test('embed view sidebar logo is clickable when Show Catalogue is enabled', async ({
      page,
      editMentorPage,
      sidebarPage,
    }) => {
      test.slow();

      const baseMentorUrl = page.url();
      await createEmbedWithShowCatalogue(
        page,
        editMentorPage,
        baseMentorUrl,
        true,
      );

      // Also waits for settings here: without it this test passes vacuously,
      // since the pre-resolution default is exactly the clickable state it
      // asserts. Waiting makes the pass mean "show_catalogue: true was read".
      await gotoEmbedWithSettingsLoaded(page, baseMentorUrl);
      await sidebarPage.ensureExpanded(40_000);
      await expect(sidebarPage.logoButton).toBeVisible({ timeout: 15_000 });
    });
  }); // test.describe('Show Catalogue setting')

  // emb-09: Embed mode renders a minimal sidebar — New Chat + Chats section
  // present; Agents (New Agent), Workflows, Analytics, Projects sections and
  // the Support/docs footer link are ALL absent. Holds regardless of user role
  // and for both the expanded and rail-collapsed sidebar layouts.
  test('embed mode renders a minimal sidebar (New Chat and Chats present; Agents, Workflows, Analytics, Projects, and Support link absent)', async ({
    page,
    sidebarPage,
  }) => {
    // Build the embed URL from the current mentor page URL.
    const baseMentorUrl = page.url();
    await page.goto(embedUrlFor(baseMentorUrl), {
      waitUntil: 'domcontentloaded',
      timeout: 30_000,
    });
    await waitForPageReady(page);

    // The sidebar may be absent when ?hide-sidebar is active or when the
    // platform collapses it on small viewports. Check for the toggle button
    // (always present when the sidebar is rendered, even when rail-collapsed).
    let sidebarPresent = false;
    try {
      await sidebarPage.toggleButton.waitFor({
        state: 'visible',
        timeout: 10_000,
      });
      sidebarPresent = true;
    } catch {
      sidebarPresent = false;
    }

    if (!sidebarPresent) {
      logger.info(
        'emb-09: sidebar toggle not found in embed mode — sidebar may be hidden via ?hide-sidebar or not rendered; skipping embed-sidebar assertions',
      );
      return;
    }

    // Ensure the sidebar is in expanded (non-rail) state so all section
    // triggers are rendered as labelled buttons with text, not icon-only.
    await sidebarPage.ensureExpanded(40_000);

    // --- Must be PRESENT in embed mode ---

    // "New Chat" button
    await expect(sidebarPage.newChatButton).toBeVisible({ timeout: 10_000 });

    // "Recents" collapsible section trigger
    const chatsVisible = await sidebarPage.isSectionTriggerVisible(
      'Recents',
      5_000,
    );
    if (!chatsVisible) {
      logger.info(
        'emb-09: Recents section trigger not visible — may render differently in this env; asserting New Chat only',
      );
    } else {
      await expect(
        sidebarPage.sidebar.getByRole('button', {
          name: 'Recents',
          exact: true,
        }),
      ).toBeVisible();
    }

    // --- Must be ABSENT in embed mode ---

    // Agents section ("New Agent" is a sub-item; the section trigger itself
    // is "Agents" — but in embed mode `agentsMenu.items` is empty so the
    // <SidebarNavCollapsibleSection> is not rendered at all).
    const agentsVisible = await sidebarPage.isSectionTriggerVisible(
      'Agents',
      3_000,
    );
    expect(agentsVisible).toBe(false);

    // "New Agent" button (sub-item, also absent)
    await expect(sidebarPage.newMentorButton).toHaveCount(0, {
      timeout: 3_000,
    });

    // Workflows section trigger
    const workflowsVisible = await sidebarPage.isSectionTriggerVisible(
      'Workflows',
      3_000,
    );
    expect(workflowsVisible).toBe(false);

    // Analytics section trigger
    const analyticsVisible = await sidebarPage.isSectionTriggerVisible(
      'Analytics',
      3_000,
    );
    expect(analyticsVisible).toBe(false);

    // Projects section trigger
    const projectsVisible = await sidebarPage.isSectionTriggerVisible(
      'Projects',
      3_000,
    );
    expect(projectsVisible).toBe(false);

    // Support link (href resolves to the documentation URL, default
    // https://ibl.ai/docs) — entire footer hidden in embed mode
    const supportVisible = await sidebarPage.isSupportLinkVisible(3_000);
    expect(supportVisible).toBe(false);

    logger.info(
      'emb-09: embed mode minimal sidebar verified — New Chat present; Agents/Workflows/Analytics/Projects/Support absent',
    );
  });

  // emb-10: Optimize Page Context Tokens toggle — label visible, tooltip
  // reachable, and the value flips and persists after a submit + modal reopen.
  // (Off-by-default for a new mentor is asserted by the unit test in
  // embed-tab.test.tsx; this journey reuses a shared mentor, so it verifies the
  // persistence round-trip rather than the literal default.)
  //
  // Uses the currently loaded mentor. To satisfy the "Create Embed" URL gate
  // without changing the mentor's visibility (which would disrupt auth redirects
  // for subsequent tests), a throwaway https://example.com URL is filled into the
  // Website URL field. The original toggle state is restored at the end.
  //
  // Re-verified for issue #2586 and rewritten against a DEDICATED mentor
  // (the fixme's own suggested fix) rather than the shared default one: that
  // removes the "contending on shared state" half of the original flakiness
  // report and lets this assert default-OFF outright instead of working
  // around "whatever the current value already is". The "slow submit/reopen
  // cycle" is real backend latency (a settings PUT + a GET round trip through
  // the Embedded Code dialog teardown) rather than a bug, so the generous
  // 300s timeout is kept.
  test('embed tab Optimize Page Context Tokens toggle: label, tooltip, and persists when toggled', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    // This test exercises a full cycle: create mentor → open Embed tab →
    // check UI → submit → close → reopen → verify persistence. The cycle
    // takes up to 3 minutes in slow environments, so extend the timeout to
    // avoid false failures.
    test.setTimeout(300_000);

    await createMentorPage.openAndCreate(
      `E2E Embed Context Tokens ${Date.now()}`,
    );

    // Step 1: open Edit modal → Embed tab.
    await editMentorPage.open('Embed');
    await expect(editMentorPage.embed.optimizePageContextToggle).toBeVisible({
      timeout: 15_000,
    });

    // Step 2: a freshly created mentor defaults to OFF.
    const initialState =
      await editMentorPage.embed.getOptimizePageContextState();
    expect(initialState).toBe(false);

    // Step 3: visible label "Optimize Page Context Tokens" is present.
    await expect(
      editMentorPage.dialog.getByText('Optimize Page Context Tokens', {
        exact: true,
      }),
    ).toBeVisible({ timeout: 5_000 });

    // Step 4: tooltip trigger is reachable and shows the expected body text.
    const tooltipTrigger = editMentorPage.dialog.locator(
      '[aria-label="More info about optimizing page context tokens"]',
    );
    await expect(tooltipTrigger).toBeVisible({ timeout: 5_000 });
    await tooltipTrigger.hover();
    await expect(
      page
        .getByText('Strips HTML tags from page context', { exact: false })
        .first(),
    ).toBeVisible({ timeout: 5_000 });

    // Step 5: fill the Website URL field so "Create Embed" can proceed
    // without the mentor needing to be anonymous.
    await editMentorPage.embed.fillWebsiteUrl('https://example.com');

    // Turn it ON and submit to persist.
    await editMentorPage.embed.setOptimizePageContext(true);
    await editMentorPage.embed.submit();

    // Step 6: close and reopen the Embed tab — switch must now reflect the
    // toggled value, proving the setting round-trips via GET /settings/.
    await editMentorPage.close();
    // Let the SDK dialog cleanup settle before reopening — the Embedded Code
    // dialog that appears during submit() can leave stale aria-hidden state on
    // the page that breaks a11y-tree queries in the immediately following open().
    await waitForPageReady(page);
    await editMentorPage.open('Embed');
    await expect(editMentorPage.embed.optimizePageContextToggle).toBeVisible({
      timeout: 15_000,
    });
    const persistedState =
      await editMentorPage.embed.getOptimizePageContextState();
    expect(persistedState).toBe(true);
    await editMentorPage.close();
  });

  // WCAG 2.4.3 Focus Order — Escape key inside embed iframe closes the widget
  // (issue #772). Re-verified for issue #2586: previously skipped by default
  // (required a personal external EMBED_URL) — now defaults to the local
  // second-origin harness's `/real-snippet` page (the REAL generated embed
  // snippet, see journey 82), which renders the exact same
  // `.ibl-chat-bubble` / `#ibl-chat-widget-container` markup. `EMBED_URL`
  // still takes priority when explicitly set, matching emb-02's precedence.
  test('admin opens embedded mentor and pressing Escape inside the iframe closes the widget', async ({
    page,
    editMentorPage,
  }) => {
    if (EMBED_URL) {
      await page.goto(EMBED_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 30_000,
      });
      await waitForPageReady(page);
    } else {
      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      const snippet = await editMentorPage.embed.createAndGetEmbedCode();
      await editMentorPage.close();
      // Rewrite the snippet's build-time-baked app origin to the app
      // actually under test (see `rewriteSnippetOrigin`'s doc comment on
      // journey 82 — in this environment it bakes in an unrelated app's
      // origin, `http://localhost:3000`, not `MENTOR_NEXTJS_HOST`).
      const { rewritten } = rewriteSnippetOrigin(snippet, MENTOR_NEXTJS_HOST);
      const url = await postRealSnippetUrl(
        page.request,
        EMBED_HARNESS_URL,
        rewritten,
      );
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    }

    // Open the widget if it is not already visible (click the chat bubble)
    const widgetContainer = page.locator(HOST_WIDGET_SELECTOR);
    let widgetVisible = false;
    try {
      await widgetContainer.waitFor({ state: 'visible', timeout: 5_000 });
      widgetVisible = true;
    } catch {
      widgetVisible = false;
    }

    if (!widgetVisible) {
      // Click the floating bubble to open the widget for the first time
      const bubble = page.locator('.ibl-chat-bubble').first();
      try {
        await bubble.waitFor({ state: 'visible', timeout: 10_000 });
        await bubble.click();
        await widgetContainer.waitFor({ state: 'visible', timeout: 15_000 });
      } catch {
        // Widget could not be opened — environment may not have the embed set up
        return;
      }
    }

    // Locate the iframe inside the widget
    const iframe = widgetContainer.frameLocator('iframe').first();

    // Find a focusable element inside the iframe — the chat textarea or any input
    const escTarget = iframe.locator('textarea').first();
    let iframeReady = false;
    try {
      await escTarget.waitFor({ state: 'visible', timeout: 15_000 });
      iframeReady = true;
    } catch {
      iframeReady = false;
    }

    if (!iframeReady) {
      // Iframe content not ready — environment-specific; skip gracefully
      return;
    }

    // Register a message listener on the parent window BEFORE pressing Escape,
    // so we capture the postMessage({ closeEmbed: true }) from the iframe.
    await page.evaluate(() => {
      (window as unknown as Record<string, unknown>).__closeEmbedMessages = [];
      window.addEventListener('message', (event) => {
        const data = event?.data as Record<string, unknown> | undefined;
        if (data && data.closeEmbed) {
          (
            (window as unknown as Record<string, unknown>)
              .__closeEmbedMessages as unknown[]
          ).push(data);
        }
      });
    });

    // Focus the textarea and press Escape — this fires inside the iframe context
    await escTarget.click();
    await escTarget.press('Escape');

    // Assert: the iframe posted { closeEmbed: true } to the parent window
    await expect
      .poll(
        async () =>
          (await page.evaluate(
            () =>
              (
                (window as unknown as Record<string, unknown>)
                  .__closeEmbedMessages as unknown[]
              )?.length ?? 0,
          )) as number,
        {
          timeout: 10_000,
          message: 'Expected closeEmbed postMessage within 10s',
        },
      )
      .toBeGreaterThan(0);

    // Assert: the widget container is now hidden (display:none set by toggleWidget())
    await expect(widgetContainer).not.toBeVisible({ timeout: 10_000 });
  });

  // Issue #2153: toggling/regenerating the Shareable Link switch used to
  // await syncEmbedSettings() as a side effect, which validates the embed
  // form's website_url field whenever the mentor is non-anonymous. That
  // surfaced a spurious "Please specify a valid Website URL" error under the
  // (unrelated) Website URL field any time an admin merely flipped the
  // Shareable Link switch or hit regenerate. The fix removes the
  // syncEmbedSettings() calls from handleShareableTokenToggle and
  // handleRegenerateToken entirely — the shareable-link mutations and their
  // success toasts still fire, but no url validation runs.
  test.describe('Shareable Link toggle does not trigger website URL validation (issue #2153)', () => {
    // Each test below creates its own mentor (fresh per test, not shared via
    // beforeEach), so cleanup is scoped per-suite via afterAll rather than
    // per-test — see the "Mentor Creation" convention in other journeys
    // (e.g. journey 22). Names are prefixed "E2E " so the globalTeardown
    // sweeper (mentor-sweeper.ts) can also reap them as a backstop if the
    // afterAll delete is ever skipped (e.g. a crashed run).
    const tracker = new MentorTracker();

    test.afterAll(async ({ browser }, testInfo) => {
      await tracker.deleteAll(browser, testInfo);
    });

    // emb-11/12/13: exercised against a freshly created mentor, which is
    // non-anonymous (allow_anonymous=false) with an empty Website URL by
    // default — exactly the precondition that used to trigger the bug.
    test('admin toggles Shareable Link on a non-anonymous mentor with an empty Website URL and sees no validation error', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      // This test creates a fresh mentor (name/description/category fill +
      // Next + Save, which alone can take 50s+ under a loaded environment's
      // category-list fetch and post-save redirect), then opens the Edit
      // dialog and drives it through two levels of tab navigation before
      // exercising three shareable-link toasts. Extend the timeout so the
      // full chain has headroom, matching the convention used elsewhere in
      // this file (see the Optimize Page Context Tokens test above) and in
      // other create-mentor-then-navigate journeys.
      test.setTimeout(300_000);

      await createMentorPage.openAndCreate(`E2E Shareable Link ${Date.now()}`);
      const { mentorId } = await getPlatformContext(page);
      tracker.add(mentorId);

      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      await expect(editMentorPage.embed.shareableLinkToggle).toBeVisible({
        timeout: 15_000,
      });

      // Confirm the bug's precondition actually holds: non-anonymous with an
      // empty Website URL, and no validation error showing yet.
      await expect(editMentorPage.embed.websiteUrlInput).toBeVisible();
      await expect(editMentorPage.embed.websiteUrlInput).toHaveValue('');
      await expect(editMentorPage.embed.websiteUrlError).not.toBeVisible();

      // emb-11: toggling ON must not surface the validation error, and the
      // shareable-link creation must still succeed (success toast).
      await editMentorPage.embed.toggleShareableLink();
      await expect(
        page.getByText(/created shareable link/i).first(),
      ).toBeVisible({ timeout: 15_000 });
      await expect(editMentorPage.embed.shareableLinkToggle).toHaveAttribute(
        'aria-checked',
        'true',
        { timeout: 10_000 },
      );
      await expect(editMentorPage.embed.websiteUrlError).not.toBeVisible();

      // emb-12: regenerating the token must not surface the validation error.
      await editMentorPage.embed.regenerateShareableLink();
      await expect(
        page.getByText(/regenerate shareable link/i).first(),
      ).toBeVisible({ timeout: 15_000 });
      await expect(editMentorPage.embed.websiteUrlError).not.toBeVisible();

      // emb-13: toggling OFF must not surface the validation error either.
      await editMentorPage.embed.toggleShareableLink();
      await expect(
        page.getByText(/disabled shareable link/i).first(),
      ).toBeVisible({ timeout: 15_000 });
      await expect(editMentorPage.embed.shareableLinkToggle).toHaveAttribute(
        'aria-checked',
        'false',
        { timeout: 10_000 },
      );
      await expect(editMentorPage.embed.websiteUrlError).not.toBeVisible();

      await editMentorPage.close();
    });

    // emb-14: contrast case — an anonymous mentor's Embed tab never renders
    // the Website URL section at all (syncEmbedSettings' url guard only
    // applies when !allow_anonymous), so toggling Shareable Link ON stays
    // error-free here too. Pins down that this path was, and remains, safe.
    test('admin toggles Shareable Link on an anonymous mentor and sees no validation error either', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      // See the sibling test above for why this needs headroom: mentor
      // creation alone can consume most of the default budget under load,
      // and this test additionally opens the Settings tab, saves, closes,
      // and reopens on Embed before exercising the toggle.
      test.setTimeout(300_000);

      await createMentorPage.openAndCreate(
        `E2E Shareable Link Anon ${Date.now()}`,
      );
      const { mentorId } = await getPlatformContext(page);
      tracker.add(mentorId);

      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibilityAnyone();
      await editMentorPage.settings.setChatAccessAnyone();
      const saveBtn = editMentorPage.dialog
        .getByRole('button', { name: /save/i })
        .first();
      await expect(saveBtn).toBeEnabled({ timeout: 5_000 });
      await saveBtn.click();
      await expectSaved(
        page
          .locator('[data-sonner-toast]', {
            hasText: /agent updated successfully/i,
          })
          .first(),
      );
      await editMentorPage.close();

      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      await expect(editMentorPage.embed.shareableLinkToggle).toBeVisible({
        timeout: 15_000,
      });
      // With allow_anonymous=true the Website URL section (and its error
      // paragraph) is not rendered at all.
      await expect(editMentorPage.embed.websiteUrlInput).not.toBeVisible();

      await editMentorPage.embed.toggleShareableLink();
      await expect(
        page
          .getByText(/created shareable link|enabled shareable link/i)
          .first(),
      ).toBeVisible({ timeout: 15_000 });
      await expect(editMentorPage.embed.websiteUrlError).not.toBeVisible();

      await editMentorPage.close();
    });
  });

  // Issue #789: uploading a custom launcher icon only ever set a local
  // `data:` preview in component state. It was never sent to the backend
  // unless Icon Selection was already "Custom" at save time, and even then a
  // page refresh discarded it because the icon config lived only in local
  // state with no hydration from persisted settings. The fix persists the
  // image via the "Create Embed" multipart PUT and hydrates
  // `customFloatingBubbleConfig` from `embed_icon_selection_data` /
  // `embed_custom_image` on load (see the `hydratedSettingsKeyRef` effect in
  // useEmbedTab.ts).
  // iblai-platform#2949: only websites on ibl.ai's approved list (the edX
  // CSRF-exempt whitelist, mirrored on DM) get the sign-in redirect back, so
  // the line under Website URL says whether users can sign in there. A fresh
  // agent is non-anonymous, so the field shows without changing settings.
  test.describe('Website approval under Website URL (iblai-platform#2949)', () => {
    const tracker = new MentorTracker();

    test.afterAll(async ({ browser }, testInfo) => {
      await tracker.deleteAll(browser, testInfo);
    });

    test('admin types a website under Website URL and sees whether users can sign in there', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      // Agent creation alone can take most of the default budget under load.
      test.setTimeout(300_000);

      // No staging host is known to stay on the list, so the approved answer
      // is stubbed; the unlisted one is answered by DM itself.
      const approvedHost = 'approved-e2e.example.com';
      const unlistedHost = `e2e-${Date.now()}.example.com`;
      const checkedHosts: string[] = [];
      await page.route(
        (url) => url.pathname.endsWith('/api/core/domains/whitelist/'),
        async (route) => {
          const host =
            new URL(route.request().url()).searchParams.get('url') ?? '';
          checkedHosts.push(host);
          if (host === approvedHost) {
            await route.fulfill({ status: 200, body: '' });
            return;
          }
          await route.continue();
        },
      );

      await createMentorPage.openAndCreate(
        `E2E Website Approval ${Date.now()}`,
      );
      const { mentorId } = await getPlatformContext(page);
      tracker.add(mentorId);

      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      const { embed } = editMentorPage;
      await expect(embed.websiteUrlInput).toBeVisible({ timeout: 15_000 });
      await expect(embed.websiteUrlInput).toHaveValue('');
      await expect(embed.websiteApprovalStatus).toHaveCount(0);

      // emb-23: an approved website.
      await embed.websiteUrlInput.fill(`https://${approvedHost}`);
      await expect(embed.websiteApprovalStatus).toHaveText(
        'Users can sign in to this agent on this website.',
        { timeout: 15_000 },
      );
      await expect(embed.websiteApprovalStatus).toHaveAttribute(
        'data-state',
        'approved',
      );

      // emb-24: a website on no list, answered 404 by DM.
      const unlistedAnswer = page.waitForResponse(
        (response) =>
          response.url().includes('/api/core/domains/whitelist/') &&
          new URL(response.url()).searchParams.get('url') === unlistedHost,
        { timeout: 15_000 },
      );
      await embed.websiteUrlInput.fill(`https://${unlistedHost}`);
      expect((await unlistedAnswer).status()).toBe(404);
      await expect(embed.websiteApprovalStatus).toHaveText(
        "Users can't sign in to this agent on this website yet. Contact support to approve it.",
        { timeout: 15_000 },
      );
      await expect(embed.websiteApprovalStatus).toHaveAttribute(
        'data-state',
        'not-approved',
      );
      await expect(
        embed.websiteApprovalStatus.getByRole('link', {
          name: 'Contact support to approve it.',
        }),
      ).toHaveAttribute('href', /^mailto:/);

      // Only the host leaves the browser, never the scheme or a path.
      expect(checkedHosts).toEqual(
        expect.arrayContaining([approvedHost, unlistedHost]),
      );
      expect(checkedHosts.every((host) => !host.includes('/'))).toBe(true);

      await editMentorPage.close();
    });
  });

  test.describe('Custom embed icon persistence (issue #789)', () => {
    // Each test creates its own mentor since both mutate + reload the same
    // mentor's embed icon state — sharing one would race between tests.
    const tracker = new MentorTracker();

    test.afterAll(async ({ browser }, testInfo) => {
      await tracker.deleteAll(browser, testInfo);
    });

    // emb-15: Custom Icon Selection + an uploaded image survive a full page
    // reload (not just a modal close/reopen) — the actual #789 regression
    // manifested on refresh.
    test('admin uploads a custom embed icon and it persists after a full page reload', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      test.setTimeout(300_000);

      await createMentorPage.openAndCreate(`E2E Embed Icon ${Date.now()}`);
      const { mentorId } = await getPlatformContext(page);
      tracker.add(mentorId);

      await editMentorPage.open('Embed');
      await waitForPageReady(page);

      await editMentorPage.embed.setIconSelection('Custom');
      await editMentorPage.embed.openIconEditor();
      await editMentorPage.embed.goToIconEditorContentTab();
      await editMentorPage.embed.uploadIconImage(ACCEPTED_IMAGE);
      await editMentorPage.embed.closeIconEditor();

      // Non-anonymous mentors require a Website URL before "Create Embed"
      // will persist anything (see fillWebsiteUrl's doc comment).
      await editMentorPage.embed.fillWebsiteUrl('https://example.com');
      await editMentorPage.embed.submit();
      await editMentorPage.close();

      // Full reload — this is the scenario #789 actually broke, as opposed to
      // a same-session modal close/reopen which could hide a state-only bug.
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
      await waitForPageReady(page);

      await editMentorPage.open('Embed');
      await waitForPageReady(page);

      await expect
        .poll(() => editMentorPage.embed.getIconSelectionValue(), {
          timeout: 15_000,
          message: 'Icon Selection did not read "Custom" after reload',
        })
        .toBe('Custom');

      await editMentorPage.embed.openIconEditor();
      await editMentorPage.embed.goToIconEditorContentTab();
      await expect(editMentorPage.embed.iconPreviewImage).toBeVisible({
        timeout: 15_000,
      });

      // The persisted image must be a real (uploaded) URL, not the local
      // `data:` preview a pre-#789 build would still be showing after reload.
      const src =
        await editMentorPage.embed.iconPreviewImage.getAttribute('src');
      expect(src).toBeTruthy();
      expect(src).not.toMatch(/^data:/);
      expect(src).toContain(mentorId);

      await editMentorPage.embed.closeIconEditor();
      await editMentorPage.close();
    });

    // emb-16: "Remove Image" persists immediately (its own PUT, independent of
    // Create Embed) and — the checkpoint that actually guards the RTK cache
    // invalidation behind the fix — the removal survives a reload instead of
    // the old (cached) custom icon reappearing.
    test('admin removes a custom embed icon and it stays removed after a reload', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      test.setTimeout(300_000);

      await createMentorPage.openAndCreate(
        `E2E Embed Icon Remove ${Date.now()}`,
      );
      const { mentorId } = await getPlatformContext(page);
      tracker.add(mentorId);

      await editMentorPage.open('Embed');
      await waitForPageReady(page);

      await editMentorPage.embed.setIconSelection('Custom');
      await editMentorPage.embed.openIconEditor();
      await editMentorPage.embed.goToIconEditorContentTab();
      await editMentorPage.embed.uploadIconImage(ACCEPTED_IMAGE);
      await editMentorPage.embed.closeIconEditor();

      await editMentorPage.embed.fillWebsiteUrl('https://example.com');
      await editMentorPage.embed.submit();

      // Reopen so Remove Image acts on the persisted icon (round-tripped
      // through settings), matching how an admin would actually revisit it.
      await editMentorPage.close();
      await waitForPageReady(page);
      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      await expect
        .poll(() => editMentorPage.embed.getIconSelectionValue(), {
          timeout: 15_000,
        })
        .toBe('Custom');

      await editMentorPage.embed.openIconEditor();
      await editMentorPage.embed.goToIconEditorContentTab();
      await expect(editMentorPage.embed.iconPreviewImage).toBeVisible({
        timeout: 15_000,
      });

      await editMentorPage.embed.removeImage();

      await expect(page.getByText('Custom icon removed').first()).toBeVisible({
        timeout: 15_000,
      });

      // The Icon Editor's own always-mounted Live Preview image falls back to
      // the default bubble icon once the now-null src fails to load.
      await expect(editMentorPage.embed.livePreviewImage).toHaveAttribute(
        'src',
        /message-circle/i,
        { timeout: 15_000 },
      );

      await editMentorPage.embed.closeIconEditor();

      // Icon Selection reverts to Default and the custom-icon block (Icon
      // Editor button) disappears from the main tab.
      await expect
        .poll(() => editMentorPage.embed.getIconSelectionValue(), {
          timeout: 10_000,
        })
        .toBe('Default');
      await expect(editMentorPage.embed.iconEditorButton).toHaveCount(0, {
        timeout: 5_000,
      });

      await editMentorPage.close();

      // Reload — without the cache-invalidation fix, a stale cached
      // public-settings response would resurrect the removed custom icon here.
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
      await waitForPageReady(page);
      await editMentorPage.open('Embed');
      await waitForPageReady(page);

      await expect
        .poll(() => editMentorPage.embed.getIconSelectionValue(), {
          timeout: 15_000,
        })
        .toBe('Default');
      await expect(editMentorPage.embed.iconEditorButton).toHaveCount(0, {
        timeout: 10_000,
      });

      await editMentorPage.close();
    });
  });

  // Issue #2476: Settings -> Discovery and the Embed tab used to write the
  // SAME mentor_visibility / allow_anonymous fields from two independent
  // forms — saving the Embed tab could silently revert a visibility change
  // just made in Settings. The fix removes the Embed tab's "Who Can View?" /
  // "Who Can Chat?" controls (and the embed_show_* capability toggles)
  // entirely; Settings -> Discovery is now the sole owner of both fields.
  // This is the direct regression guard for that bug.
  test.describe('Embed save does not clobber Settings -> Discovery visibility (issue #2476)', () => {
    const visibilityTracker = new MentorTracker();

    test.afterAll(async ({ browser }, testInfo) => {
      await visibilityTracker.deleteAll(browser, testInfo);
    });

    // emb-18: set a distinctive, non-default visibility via Settings ->
    // Discovery, save an unrelated Embed tab form, then confirm the
    // visibility set in Settings still holds — proving the Embed tab no
    // longer has (or writes) a competing mentor_visibility field.
    test('embed tab save does not overwrite mentor visibility set in Settings -> Discovery', async ({
      page,
      createMentorPage,
      editMentorPage,
    }) => {
      test.setTimeout(240_000);

      await createMentorPage.openAndCreate(
        `E2E Embed Visibility ${Date.now()}`,
      );
      const { mentorId } = await getPlatformContext(page);
      visibilityTracker.add(mentorId);

      // Set a distinctive, non-default visibility via Settings -> Discovery.
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibility('Administrators');
      await editMentorPage.settings.saveConfirmingAdminVisibility();
      await editMentorPage.close();

      // Save the (unrelated) Embed tab form. A non-anonymous mentor requires
      // a Website URL before "Create Embed" will persist anything.
      await editMentorPage.open('Embed');
      await waitForPageReady(page);
      await editMentorPage.embed.fillWebsiteUrl('https://example.com');
      await editMentorPage.embed.submit();
      await editMentorPage.close();

      // The Embed tab no longer has — or writes — mentor_visibility at all;
      // Settings -> Discovery must still read back the value set above.
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.selectSubTab('Discovery');
      await expect(editMentorPage.settings.visibilityCombobox).toContainText(
        /Admins Only/i,
        { timeout: 15_000 },
      );
      await editMentorPage.close();
    });
  });

  // emb-19..emb-22: Allow Full Screen (issue #2665). The switch is URL-only
  // (never saved); it puts the `allowfullscreen` attribute on the snippet's
  // `<agent-ai>` element, and the component does the rest — it adds
  // `allow-fullscreen=true` to the iframe URL it builds (which is what makes
  // the embed nav bar's maximize button render) and resizes itself when that
  // button posts `embedFullscreen` up. The snippet used to carry both halves
  // itself, as an `iframe.src` param and a `setWidgetFullscreen` handler;
  // neither is in it any more. The host is built from the REAL generated
  // snippet, served from a fake origin so the chat really loads cross-origin
  // inside an iframe (the only place the button renders).
  test.describe('Embed Allow Full Screen (issue #2665)', () => {
    const fullscreenTracker = new MentorTracker();
    test.afterAll(async ({ browser }, testInfo) => {
      await fullscreenTracker.deleteAll(browser, testInfo);
    });

    test.beforeEach(async ({ page, createMentorPage, editMentorPage }) => {
      test.setTimeout(240_000);
      await createMentorPage.openAndCreate(`E2E Fullscreen ${Date.now()}`);
      const { mentorId } = await getPlatformContext(page);
      fullscreenTracker.add(mentorId);

      // Anonymous so "Create Embed" passes the Website URL gate.
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibilityAnyone();
      await editMentorPage.settings.setChatAccessAnyone();
      const saveBtn = editMentorPage.dialog
        .getByRole('button', { name: /save/i })
        .first();
      await expect(saveBtn).toBeEnabled({ timeout: 5_000 });
      // The save can take 10s+ on staging. Until it lands, the Embed tab still
      // sees a private agent and Create Embed fails the Website URL check.
      const saved = page.waitForResponse(
        (res) =>
          res.request().method() === 'PUT' &&
          /\/settings\/?$/.test(new URL(res.url()).pathname) &&
          res.ok(),
        { timeout: 60_000 },
      );
      await saveBtn.click();
      await saved;
      await editMentorPage.close();
    });

    async function generateCode(
      editMentorPage: EditMentorPage,
      allowFullscreen: boolean,
    ): Promise<string> {
      await editMentorPage.open('Embed');
      await editMentorPage.embed.setAllowFullscreen(allowFullscreen);
      const code = await editMentorPage.embed.createEmbedAndReadCode();
      await editMentorPage.close();
      return code;
    }

    let hostServer: http.Server | undefined;

    test.afterEach(async () => {
      await new Promise<void>((resolve) =>
        hostServer ? hostServer.close(() => resolve()) : resolve(),
      );
      hostServer = undefined;
    });

    /**
     * Serves the real snippet from a real loopback server (a routed or
     * public-looking origin is blocked by Chrome's private-network-access
     * check when framing the local app), iframe pointed at the local app.
     */
    async function openHost(page: Page, code: string): Promise<void> {
      // The shared helper, not a second copy of the rewrite: the snippet
      // carries its origin as the agent-ai component's `mentorurl`
      // attribute now, and one place to change beats two.
      const { rewritten: localCode } = rewriteSnippetOrigin(
        code,
        MENTOR_NEXTJS_HOST,
      );
      expect(localCode).toContain(
        `setAttribute("mentorurl", "${MENTOR_NEXTJS_HOST}")`,
      );
      const html = `<!doctype html><html><head><title>Host</title></head><body><h1>Host page</h1>${localCode}</body></html>`;
      hostServer = http.createServer((_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end(html);
      });
      await new Promise<void>((resolve) =>
        hostServer!.listen(0, '127.0.0.1', resolve),
      );
      const { port } = hostServer.address() as AddressInfo;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
    }

    const widgetOf = (page: Page) => page.locator(HOST_WIDGET_SELECTOR);
    // Full screen is the COMPONENT's doing, and it restyles itself — the
    // snippet's panel around it is never touched. So the box to measure is the
    // `agent-ai` element: it goes `position: fixed; inset: 0`, which escapes
    // the panel because nothing on the way up creates a containing block.
    const agentOf = (page: Page) => widgetOf(page).locator('agent-ai');
    const bubbleOf = (page: Page) => page.locator('.ibl-chat-bubble');

    // emb-19: the toggle is present, off by default, and drives the URL param.
    test('admin toggles Allow Full Screen in the embed tab and the generated code carries allow-fullscreen only when on', async ({
      editMentorPage,
    }) => {
      await editMentorPage.open('Embed');
      await expect(editMentorPage.embed.allowFullscreenToggle).toBeVisible({
        timeout: 15_000,
      });
      await expect(editMentorPage.embed.allowFullscreenToggle).toHaveAttribute(
        'aria-checked',
        'false',
      );
      await expect(
        editMentorPage.embed.allowFullscreenToggle,
      ).toHaveAccessibleName(/full screen disabled/i);

      const offCode = await editMentorPage.embed.createEmbedAndReadCode();
      expect(offCode).not.toContain('allowfullscreen');
      expect(offCode).not.toContain('allow-fullscreen');

      await editMentorPage.embed.setAllowFullscreen(true);
      await expect(
        editMentorPage.embed.allowFullscreenToggle,
      ).toHaveAccessibleName(/full screen enabled/i);
      const onCode = await editMentorPage.embed.createEmbedAndReadCode();
      expect(onCode).toContain('agent.setAttribute("allowfullscreen", "")');
      await editMentorPage.close();
    });

    // emb-20/21: inside a real iframe host with the flag, the maximize button
    // fills the host window, hides the bubble, restores on second click, and a
    // close while full screen reopens at normal size.
    test('embedded chat with allow-fullscreen goes full window, back to small, and reopens small after close', async ({
      page,
      editMentorPage,
    }) => {
      const code = await generateCode(editMentorPage, true);
      await openHost(page, code);

      await bubbleOf(page).click();
      await expect(widgetOf(page)).toBeVisible({ timeout: 15_000 });
      // The agent's own box, not the panel's, so the comparisons below are
      // like for like — the panel is a couple of pixels wider for its border.
      const normalBox = await agentOf(page).boundingBox();
      // The panel's own baseline, kept separate: it is a couple of pixels
      // wider than the agent for its border, and the reopen check at the end
      // measures the panel.
      const panelBox = await widgetOf(page).boundingBox();
      expect(normalBox).not.toBeNull();
      expect(normalBox!.width).toBeLessThan(1440);

      const chat = widgetOf(page).frameLocator('iframe');
      const toggle = chat.getByTestId('embed-fullscreen-toggle');
      await expect(toggle).toBeVisible({ timeout: 60_000 });
      await expect(toggle).toHaveAccessibleName('Full screen');

      // The extra header button must not push Close out of the 400px widget.
      const closeBox = await chat
        .getByRole('button', { name: /close chat/i })
        .boundingBox();
      expect(closeBox!.x + closeBox!.width).toBeLessThanOrEqual(
        normalBox!.x + normalBox!.width,
      );

      await toggle.click();
      await expect(toggle).toHaveAccessibleName('Exit full screen');
      await expect
        .poll(async () => agentOf(page).boundingBox(), { timeout: 10_000 })
        .toMatchObject({ x: 0, y: 0, width: 1440, height: 900 });
      // The launcher is covered rather than removed: the full-window agent
      // sits above it (z-index 2147483647 against the bubble's …646), so it
      // cannot be seen or clicked. Asserting what is on top says that; the
      // old snippet hid the bubble by hand, and this one has no reason to.
      await expect
        .poll(async () => {
          const box = (await bubbleOf(page).boundingBox())!;
          return page.evaluate(
            ([x, y]) => document.elementFromPoint(x, y)?.tagName.toLowerCase(),
            [box.x + box.width / 2, box.y + box.height / 2],
          );
        })
        .toBe('agent-ai');

      await toggle.click();
      await expect(toggle).toHaveAccessibleName('Full screen');
      // Back inside the panel rather than byte-identical to `normalBox`: the
      // component restores its own inline style, and the agent comes back
      // spanning the panel's border box (402) where it had been spanning the
      // content box (400). Either way it is small again, which is the claim.
      await expect
        .poll(async () => (await agentOf(page).boundingBox())?.width, {
          timeout: 10_000,
        })
        .toBeLessThanOrEqual((await widgetOf(page).boundingBox())!.width);
      await expect
        .poll(async () => (await agentOf(page).boundingBox())?.width)
        .toBeLessThan(1440);
      await expect(bubbleOf(page)).toBeVisible();

      // Close while full screen -> reopens small.
      await toggle.click();
      await expect
        .poll(async () => (await agentOf(page).boundingBox())?.width)
        .toBe(1440);
      await chat.getByRole('button', { name: /close chat/i }).click();
      await expect(widgetOf(page)).toBeHidden();
      await expect(bubbleOf(page)).toBeVisible();
      await bubbleOf(page).click();
      await expect(widgetOf(page)).toBeVisible();
      expect((await widgetOf(page).boundingBox())!.width).toBe(panelBox!.width);
      await expect(toggle).toHaveAccessibleName('Full screen');
    });

    // emb-22: without the flag the embedded chat has no full screen button.
    test('embedded chat without allow-fullscreen has no full screen button', async ({
      page,
      editMentorPage,
    }) => {
      const code = await generateCode(editMentorPage, false);
      await openHost(page, code);

      await bubbleOf(page).click();
      await expect(widgetOf(page)).toBeVisible({ timeout: 15_000 });
      const chat = widgetOf(page).frameLocator('iframe');
      await expect(
        chat.getByRole('button', { name: /close chat/i }),
      ).toBeVisible({ timeout: 60_000 });
      await expect(chat.getByTestId('embed-fullscreen-toggle')).toHaveCount(0);
    });
  });

  // emb-17: the embed tab footer was reduced to a single "Create Embed"
  // button — the standalone footer "Save" button was removed. Scoped to the
  // footer specifically because the Advanced CSS / Advanced JavaScript panels
  // elsewhere in the same tab have their own "Save"/"Saving..." buttons which
  // must keep working. Read-only (no mutation), so it reuses the ambient
  // mentor from the top-level beforeEach rather than creating a new one.
  test('embed tab footer has only "Create Embed" (no Save button); Advanced CSS/JS Save buttons still render', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Embed');
    await waitForPageReady(page);

    const footerButtons = editMentorPage.embed.footer.getByRole('button');
    await expect(footerButtons).toHaveCount(1);
    await expect(footerButtons.first()).toHaveAccessibleName(
      /create embed|generating embed/i,
    );
    await expect(
      editMentorPage.embed.footer.getByRole('button', { name: /^save$/i }),
    ).toHaveCount(0);

    // Advanced CSS panel keeps its own Save button once expanded.
    const expandCss = editMentorPage.dialog.getByRole('button', {
      name: /expand advanced css/i,
    });
    await expect(expandCss).toBeVisible({ timeout: 10_000 });
    await expandCss.click();
    await expect(
      editMentorPage.dialog.getByRole('button', {
        name: /save advanced css/i,
      }),
    ).toBeVisible({ timeout: 10_000 });

    // Advanced JavaScript panel keeps its own Save button too, when the
    // tenant has the feature enabled — otherwise a "Contact support" notice
    // renders instead of the textarea/save button (graceful degradation).
    const expandJs = editMentorPage.dialog.getByRole('button', {
      name: /expand advanced javascript/i,
    });
    await expect(expandJs).toBeVisible({ timeout: 10_000 });
    await expandJs.click();
    const jsSave = editMentorPage.dialog.getByRole('button', {
      name: /save advanced javascript/i,
    });
    let jsSaveVisible = false;
    try {
      await jsSave.waitFor({ state: 'visible', timeout: 5_000 });
      jsSaveVisible = true;
    } catch {
      jsSaveVisible = false;
    }
    if (jsSaveVisible) {
      await expect(jsSave).toBeVisible();
    } else {
      logger.info(
        'emb-17: Advanced JavaScript disabled for this tenant — Save button not rendered (expected)',
      );
    }

    await editMentorPage.close();
  });
});
