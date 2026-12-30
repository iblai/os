import type { BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { MentorTracker } from '../utils/mentor-cleanup';
import { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';
import { HumanSupportTab } from '../page-objects/edit-mentor/human-support.tab';
import { PHONE_CONTEXT } from '../page-objects/edit-mentor/activity-phone';
import {
  sendAgentChatMessage,
  waitForAgentChatResponse,
} from '@iblai/iblai-js/playwright';

/**
 * Journey 65 — Mentor Human Support Tab.
 *
 * The Support tab (host sidebar label "Support"; SDK panel value
 * `human_support`) is rendered by the SDK's `AgentHumanSupportTab`
 * (`@iblai/iblai-js/web-containers/next`) inside
 * `components/modals/edit-mentor-modal/tabs/human-support-tab.tsx`. It is an
 * admin-only support-ticket inbox: a filter bar (user search + status
 * select), a ticket list, a detail pane (status select, description,
 * conversation, reply composer). Tickets are filed by the AGENT during chat
 * via a support tool — an admin asks the agent to open a ticket, the agent
 * runs the tool server-side, and the ticket then appears here.
 *
 * All DOM access flows through `HumanSupportTab`
 * (`e2e/page-objects/edit-mentor/human-support.tab.ts`), which delegates
 * every locator/action to the SDK's `human-support-tab-helpers` module
 * (`@iblai/iblai-js/playwright`) — no hand-rolled selectors. The chat step
 * uses `sendAgentChatMessage`/`waitForAgentChatResponse` directly (not the
 * SDK's `requestSupportTicketViaChat`): that helper's prompt phrasing
 * ("create a support ticket … Description: …") reads like a doc-authoring
 * request to the model, which made the agent ALSO invoke the canvas tool —
 * the canvas panel then streamed a document, the stop-streaming button never
 * unmounted, and `waitForAgentChatResponse` timed out. The inline prompt
 * below pins the flow to the plain chat: call the support tool, reply in
 * plain text, no canvas/document/artifact.
 *
 * CATEGORY: Support lives under the modal's **Activity** sidebar category
 * (alongside Tasks / Memory / History / Audit), so `editMentorPage.open('Support')`
 * activates that category before the segment mounts.
 *
 * AVAILABILITY GUARD: the info-box toggle saves the agent's
 * `capability_human_support` flag. It is HIDDEN when the platform does not
 * return that flag, and rendered but LOCKED (disabled) when the agent's model
 * cannot use Human Support. `HumanSupportTab.hasToggle()` and `isLocked()`
 * check both — the chat-driven lifecycle test fails in either case.
 *
 * ── Isolation ────────────────────────────────────────────────────────────
 *
 * This journey mutates mentor settings (the support availability toggle) and
 * creates support tickets — per house style (see journey 47), destructive
 * admin tests must not run against the shared most-recently-accessed mentor.
 * Every test gets its own freshly-created mentor in `beforeEach`, and the
 * whole file runs serially so no other test/worker can touch it mid-test.
 * Created mentors are tracked and deleted in `afterAll` via `MentorTracker`.
 */

test.describe.configure({ mode: 'serial' });

/**
 * A phone-sized (touch, 375x812) context signed in like `page`. The agent is
 * created on the desktop page first because the sidebar that agent creation
 * needs does not exist on a phone.
 */
async function newPhoneContext(page: Page): Promise<BrowserContext> {
  return page
    .context()
    .browser()!
    .newContext({
      ...PHONE_CONTEXT,
      storageState: await page.context().storageState(),
    });
}

async function openSupportOnPhone(
  phoneContext: BrowserContext,
  page: Page,
): Promise<EditMentorPage> {
  const phonePage = await phoneContext.newPage();
  const agentUrl = new URL(page.url());
  await navigateToMentorApp(phonePage, agentUrl.origin + agentUrl.pathname);
  const phoneEdit = new EditMentorPage(phonePage);
  await phoneEdit.open('Support');
  await waitForPageReady(phonePage);
  return phoneEdit;
}

const SUPPORT_STATUS_LABEL = {
  all: 'All Statuses',
  open: 'Open',
  inProgress: 'In Progress',
  closed: 'Closed',
} as const;

test.describe('Journey 65: Mentor Human Support Tab', () => {
  const tracker = new MentorTracker();

  test.beforeEach(async ({ page, editMentorPage, createMentorPage }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) {
      test.skip(true, 'Human Support tab requires admin access');
      return;
    }

    // Dedicated mentor per test — see the isolation note above.
    await createMentorPage.openAndCreate();
    const { mentorId } = await getPlatformContext(page);
    tracker.add(mentorId);
  });

  test.afterAll(async ({ browser }, testInfo) => {
    await tracker.deleteAll(browser, testInfo);
  });

  // ── support-01: cheap render contract ────────────────────────────────────
  // Non-chat checkpoint: the tab loads and renders its header plus either the
  // ticket list or the empty state — whichever the fresh mentor's (empty)
  // ticket set produces. Both are correct; this guards the render/API
  // contract without depending on chat/LLM latency.
  test('admin opens the Human Support tab and the ticket surface renders (list or empty state)', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Support');
    await waitForPageReady(page);

    await expect(editMentorPage.humanSupport.heading()).toBeVisible({
      timeout: 15_000,
    });
    await expect(editMentorPage.humanSupport.headerDescription()).toBeVisible({
      timeout: 10_000,
    });

    // A freshly-created mentor has no tickets yet, so the empty state is the
    // expected branch here — tolerate either to keep this checkpoint honest
    // about the render contract rather than the specific data state.
    await expect(
      editMentorPage.humanSupport
        .ticketList()
        .or(editMentorPage.humanSupport.noTicketsMessage())
        .first(),
    ).toBeVisible({ timeout: 15_000 });

    await editMentorPage.close();
  });

  // ── support-02: status filter round-trip ─────────────────────────────────
  // Non-chat checkpoint: cycling the status filter through every value and
  // back to "All" re-queries the backend each time without erroring, and the
  // surface keeps rendering a valid state (list or empty) after every change.
  test('admin round-trips the Human Support status filter', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Support');
    await waitForPageReady(page);

    await expect(editMentorPage.humanSupport.statusFilter()).toBeVisible({
      timeout: 15_000,
    });

    for (const status of ['open', 'inProgress', 'closed', 'all'] as const) {
      await editMentorPage.humanSupport.filterByStatus(status);
      await expect(
        editMentorPage.humanSupport
          .ticketList()
          .or(editMentorPage.humanSupport.noTicketsMessage())
          .first(),
      ).toBeVisible({ timeout: 15_000 });
    }

    await editMentorPage.close();
  });

  // ── support-03..support-08: full chat-driven ticket lifecycle ────────────
  test('admin runs the full support ticket lifecycle through agent chat: create, reply, In Progress, Closed', async ({
    page,
    editMentorPage,
    chatPage,
  }) => {
    // Chat + LLM tool execution is slow (up to 90s per turn) and this test
    // chains two chat-adjacent waits (creation reply, ticket-list poll) plus
    // two Edit Agent modal hydrations (~30-90s each) — generous budget.
    test.setTimeout(600_000);
    test.slow();

    await editMentorPage.open('Support');
    await waitForPageReady(page);

    // support-03: ensure Human Support is available and on. The toggle is
    // hidden entirely when the platform does not return the
    // `capability_human_support` flag, and locked when the agent's model
    // cannot use Human Support. Both are failures here: the agent is new and
    // on a model that supports it.
    expect(
      await editMentorPage.humanSupport.hasToggle(),
      'the Human Support switch is missing',
    ).toBe(true);
    expect(
      await editMentorPage.humanSupport.isLocked(),
      'the Human Support switch is locked',
    ).toBe(false);
    await editMentorPage.humanSupport.setEnabled(true);
    await editMentorPage.close();

    // Round-trip verification that the toggle PERSISTED before any chat:
    // reload (drops every client cache), re-open the tab, and assert the
    // switch reads back as enabled from the server.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    await editMentorPage.open('Support');
    await waitForPageReady(page);
    expect(await editMentorPage.humanSupport.isEnabled()).toBe(true);
    await editMentorPage.close();

    // CRITICAL: the chat session snapshots the mentor's tool list when the
    // session is CREATED, and the page creates/restores its session on
    // boot — BEFORE the toggle above was flipped. A reload alone does not
    // help: it restores the same session id (trace-confirmed: session
    // POSTed at 15:37:39, toggle PUT at 15:37:50, post-reload GETs still
    // on the same session; the model then had only `write_todos`, put
    // "create a support ticket" on its todo list, and REPLIED "created
    // successfully" without any ticket existing). Start a NEW chat so the
    // message rides a fresh session that includes the support tool.
    await chatPage.startNewChat();
    await waitForPageReady(page);

    // Identity guard: the message must go to the SAME dedicated agent whose
    // Support tab we verify below. Both the chat surface and the Edit Agent
    // modal bind to the page's URL mentor, so pin it here and re-check it
    // after the chat before asserting on the ticket list.
    const { mentorId: chatMentorId } = await getPlatformContext(page);

    // support-04: ask the agent (main chat) to open a ticket with a unique,
    // timestamped subject, then verify it lands in the Human Support list.
    // The prompt explicitly forbids canvas/document output: without that,
    // the model treats the subject+description phrasing as doc-authoring
    // and opens a streaming canvas artifact alongside the support tool
    // call, which keeps the stop-streaming button mounted forever and
    // times out `waitForAgentChatResponse` (observed in the first run of
    // this journey — the ticket itself was created fine).
    const subject = `E2E Support ${Date.now()}`;
    await sendAgentChatMessage(
      page,
      `Use your support ticket tool to create a support ticket now. ` +
        `Use exactly this subject: "${subject}". ` +
        `Description: E2E automated ticket lifecycle test — please assist. ` +
        `Reply with a short plain-text confirmation only — do NOT create ` +
        `a canvas, document, file, or any other artifact.`,
    );
    // Best-effort: if the model disobeys and opens a canvas anyway, the
    // stop-streaming button can stay mounted past the deadline even though
    // the support tool already ran. The authoritative assertion is the
    // ticket appearing in the list below, so a response-wait timeout is
    // logged but not fatal — genuine chat breakage still fails the test
    // because no ticket ever lands.
    await waitForAgentChatResponse(page).catch(() => {});

    // Re-check the identity guard: the page must still be on the mentor the
    // message was sent to — the Support tab below lists tickets for the
    // page's URL mentor, so any drift here would verify the wrong agent.
    const { mentorId: listMentorId } = await getPlatformContext(page);
    expect(listMentorId).toBe(chatMentorId);

    await editMentorPage.open('Support');
    await waitForPageReady(page);
    // The default refresh (status-filter bounce) only refetches the FIRST
    // bounce — after that both filter combos sit in the RTK Query cache and
    // later bounces produce zero network calls (confirmed via trace: two
    // tickets GETs total across a 2.6-minute poll). A full page reload is
    // the only host-side refresh that guarantees a fresh query, so each
    // poll closes the modal, reloads, and re-opens the Support tab.
    await editMentorPage.humanSupport.waitForTicketInList(subject, {
      timeoutMs: 120_000,
      refresh: async () => {
        await editMentorPage.close();
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForPageReady(page);
        await editMentorPage.open('Support');
        await waitForPageReady(page);
      },
    });
    await editMentorPage.humanSupport.expectTicketStatusInList(subject, 'open');

    // support-05: open the ticket and confirm real (agent-authored) content
    // rendered. Not asserting exact wording — the description is LLM
    // output, so only its presence is a stable signal (same
    // non-empty-content pattern used for LTI key material in journey 60).
    await editMentorPage.humanSupport.openTicket(subject);
    const descriptionText =
      (await editMentorPage.humanSupport.description().textContent()) ?? '';
    expect(descriptionText.trim().length).toBeGreaterThan(0);

    // support-06: admin replies from the detail pane; the message must
    // appear in the conversation.
    const replyMessage = `Admin reply ${Date.now()} — we're looking into this.`;
    await editMentorPage.humanSupport.reply(replyMessage);
    await editMentorPage.humanSupport.expectMessageInConversation(replyMessage);

    // support-09: the same ticket on a phone. A second, phone-sized context
    // (touch, 375x812) reuses this context's sign-in and opens the same
    // agent: the ticket is a card, tapping it opens the ticket screen with
    // the reply composer, Back returns, and the status sheet filters it out.
    const phoneContext = await newPhoneContext(page);
    try {
      const phoneEdit = await openSupportOnPhone(phoneContext, page);
      const phonePage = phoneEdit.page;
      const { humanSupport: support } = phoneEdit;

      await expect(support.ticketRow(subject)).toBeVisible({
        timeout: 30_000,
      });
      await support.phone.expectNoHorizontalScroll();

      await support.openPhoneTicket(subject);
      await expect(support.replyComposer()).toBeVisible({ timeout: 10_000 });
      await support.phone.expectNoHorizontalScroll();
      await support.phone.goBack();
      await expect(support.ticketRow(subject)).toBeVisible({ timeout: 5_000 });

      // Filtering by Closed hides the open ticket; All Statuses brings it back.
      await support.pickPhoneStatusFilter(SUPPORT_STATUS_LABEL.closed);
      await expect(support.ticketRow(subject)).toBeHidden({ timeout: 15_000 });
      await support.pickPhoneStatusFilter(SUPPORT_STATUS_LABEL.all);
      await expect(support.ticketRow(subject)).toBeVisible({
        timeout: 15_000,
      });
    } finally {
      await phoneContext.close();
    }

    // support-07: move the ticket to "In Progress"; the list badge updates.
    await editMentorPage.humanSupport.setStatus('inProgress');
    await editMentorPage.humanSupport.expectTicketStatusInList(
      subject,
      'inProgress',
    );

    // support-08: close the ticket; the closed notice replaces the composer
    // and the list badge reflects the closed status.
    await editMentorPage.humanSupport.setStatus('closed');
    await editMentorPage.humanSupport.expectClosedNotice();
    await editMentorPage.humanSupport.expectTicketStatusInList(
      subject,
      'closed',
    );

    await editMentorPage.close();
  });

  // support-11 (#99): the user side. A normal user raises the ticket, the
  // admin answers it, and the user reads the answer back from the agent.
  test('a normal user raises a ticket through chat, the admin sees it in Support and replies, and the user sees the reply but has no Support tab', async ({
    page,
    editMentorPage,
    nonadminPage,
    nonadminChatPage,
  }) => {
    test.setTimeout(600_000);
    await editMentorPage.open('Settings');
    await editMentorPage.settings.setVisibility('Users');
    await editMentorPage.settings.saveConfirmingAdminVisibility();
    await editMentorPage.close();
    await editMentorPage.open('Support');
    expect(await editMentorPage.humanSupport.hasToggle()).toBe(true);
    await editMentorPage.humanSupport.setEnabled(true);
    await editMentorPage.close();
    const agentUrl = new URL(page.url());
    const mentorUrl = agentUrl.origin + agentUrl.pathname;

    await navigateToMentorApp(nonadminPage, mentorUrl);
    await waitForPageReady(nonadminPage);
    await nonadminChatPage.startNewChat();
    const subject = `E2E User Support ${Date.now()}`;
    await sendAgentChatMessage(
      nonadminPage,
      `Use your support ticket tool to create a support ticket now with ` +
        `exactly this subject: "${subject}". Description: please assist. ` +
        `Reply in short plain text only; no canvas or document.`,
    );
    await waitForAgentChatResponse(nonadminPage).catch(() => {});

    await editMentorPage.open('Support');
    await editMentorPage.humanSupport.waitForTicketInList(subject, {
      timeoutMs: 120_000,
      refresh: async () => {
        await editMentorPage.close();
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForPageReady(page);
        await editMentorPage.open('Support');
      },
    });
    await editMentorPage.humanSupport.openTicket(subject);
    const code = `REF-${Date.now()}`;
    const reply = `We fixed it. Your reference is ${code}.`;
    await editMentorPage.humanSupport.reply(reply);
    await editMentorPage.humanSupport.expectMessageInConversation(reply);
    await editMentorPage.close();

    await sendAgentChatMessage(
      nonadminPage,
      `Look up my support ticket "${subject}" with your support ticket tool ` +
        `and quote the latest reply to it word for word.`,
    );
    await expect(nonadminChatPage.aiMessages.last()).toContainText(code, {
      timeout: 120_000,
    });

    // Neither the agent menu nor a link to the tab offers it to the user.
    await nonadminPage
      .getByRole('button', { name: /^Selected agent dropdown button$/ })
      .click();
    await expect(nonadminPage.getByRole('menu')).toBeVisible();
    await expect(
      nonadminPage.getByRole('menuitem', { name: 'Support', exact: true }),
    ).toHaveCount(0);
    await nonadminPage.keyboard.press('Escape');
    const modal = encodeURIComponent(
      JSON.stringify([{ name: 'edit_mentor', tab: 'support' }]),
    );
    await nonadminPage.goto(`${mentorUrl}?modal=${modal}`);
    await waitForPageReady(nonadminPage);
    await expect(nonadminChatPage.chatInput).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      nonadminPage.getByRole('tab', { name: 'Support', exact: true }),
    ).toHaveCount(0);
  });

  // support-10: phone view (< 768px) of a ticket-less agent — full-screen
  // dialog, info sheet, Human Support row, status filter sheet.
  test.describe('phone view', () => {
    test('on a phone the Support tab shows the info sheet, the availability row and the status filter sheet', async ({
      page,
    }) => {
      const phoneContext = await newPhoneContext(page);
      try {
        await runNoTicketPhoneChecks(
          await openSupportOnPhone(phoneContext, page),
        );
      } finally {
        await phoneContext.close();
      }
    });
  });
});

async function runNoTicketPhoneChecks(
  phoneEdit: EditMentorPage,
): Promise<void> {
  const { humanSupport: support } = phoneEdit;
  await support.phone.expectDialogFillsViewport();
  await support.phone.openAndCloseInfoSheet(
    HumanSupportTab.LABELS.header.title,
  );
  await expect(support.noTicketsMessage()).toBeVisible({
    timeout: 15_000,
  });
  await support.phone.expectNoHorizontalScroll();

  if (await support.hasToggle()) {
    await expect(support.phoneAvailableToUsersRow()).toBeVisible();
  }

  // Opening the status sheet and tapping outside it closes it unchanged.
  await support.phoneStatusFilterTrigger().click();
  const sheet = support.phoneStatusFilterSheet();
  await expect(sheet).toBeVisible({ timeout: 5_000 });
  for (const label of [
    SUPPORT_STATUS_LABEL.all,
    SUPPORT_STATUS_LABEL.open,
    SUPPORT_STATUS_LABEL.inProgress,
    SUPPORT_STATUS_LABEL.closed,
  ]) {
    await expect(sheet.getByRole('button', { name: label })).toBeVisible();
  }
  await support.phone.closeSheetByBackdrop(sheet);

  // Picking an option applies it, shows it on the trigger and closes the sheet.
  await support.pickPhoneStatusFilter(SUPPORT_STATUS_LABEL.closed);
  await expect(support.phoneStatusFilterTrigger()).toContainText(
    SUPPORT_STATUS_LABEL.closed,
  );
  await expect(support.noTicketsMessage()).toBeVisible({
    timeout: 15_000,
  });
}
