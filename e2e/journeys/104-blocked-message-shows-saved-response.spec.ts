import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { MentorTracker } from '../utils/mentor-cleanup';
import { chatBlockFrame, type ChatPage } from '../page-objects/chat.page';

/**
 * Journey 104 — A blocked message shows a block notice, not an agent reply
 * (iblai/iblai-platform#2883, reworked by #3068).
 *
 * When moderation, the safety system or the privacy / health-information
 * filters block a turn, the server sends one websocket error frame
 * `{error, kind, target_system, status_code, reason, appropriate: false}` and
 * closes the socket (no `eos`). The chat shows a distinct notice row
 * (`chat-block-notice`, `data-blocked-by`) with the frame's `error` text: no
 * agent bubble, no toast, no model revert, the user's message stays in the
 * thread, the internal `reason` is never visible, and the next message works.
 * A saved reply the safety system withheld reloads as the same notice.
 * Only the chat websocket and the session-history GET are mocked.
 */

const REASON = 'REASON-CANARY classifier flagged category self-harm';
const STAMP = Date.now();
const MODERATION_TEXT = `Moderation reply ${STAMP}: please keep it respectful.`;
const SAFETY_TEXT = `Safety reply ${STAMP}: I cannot help with that request.`;
const PRIVACY_TEXT = `Privacy reply ${STAMP}: remove the email address and send again.`;
const PHI_TEXT = `Health reply ${STAMP}: remove the health details and send again.`;

test.describe.configure({ timeout: 240_000 });

// sfr-01 creates a real agent that the block-notice checks don't use, so it is
// its own group: a slow Safety tab must not skip the #3068 checks below.
test.describe('Journey 104: Safety tab saves the block responses', () => {
  const tracker = new MentorTracker();

  test.afterAll(async ({ browser }, testInfo) => {
    await tracker.deleteAll(browser, testInfo);
  });

  test('sfr-01: admin saves Moderation and Safety responses on a new agent and the Safety tab shows them', async ({
    page,
    createMentorPage,
    editMentorPage,
  }) => {
    await navigateToMentorApp(page);
    if (!(await checkAdminStatus(page))) {
      test.skip(true, 'Requires admin access');
    }
    await createMentorPage.openAndCreate();
    const { mentorId } = await getPlatformContext(page);
    tracker.add(mentorId);

    await editMentorPage.open('Safety');
    await editMentorPage.safety.setModerationResponse(MODERATION_TEXT);
    await editMentorPage.safety.setSafetyResponse(SAFETY_TEXT);
    await editMentorPage.safety.expectModerationResponse(MODERATION_TEXT);
    await editMentorPage.safety.expectSafetyResponse(SAFETY_TEXT);
    await editMentorPage.close();
  });
});

test.describe('Journey 104: Blocked message shows a block notice', () => {
  async function openChat(page: Page, chatPage: ChatPage) {
    await navigateToMentorApp(page);
    const url = page.url();
    const ws = await chatPage.mockChatWebSocket();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    return ws;
  }

  async function expectNoReplyNoToastNoReason(page: Page, chatPage: ChatPage) {
    await expect(chatPage.aiMessages).toHaveCount(0);
    await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('REASON-CANARY');
  }

  test('sfr-02: a moderation block shows the "Message Blocked by Safety Settings" notice with the frame text, and no agent reply, toast or reason', async ({
    page,
    chatPage,
  }) => {
    const ws = await openChat(page, chatPage);
    await chatPage.sendMessage('moderated prompt');
    await ws.waitForClientMessage();
    ws.send(chatBlockFrame('moderation', MODERATION_TEXT, REASON));
    ws.close();

    const notice = chatPage.blockNotice('moderation');
    await expect(notice).toBeVisible({ timeout: 20_000 });
    await expect(notice).toHaveAttribute('role', 'status');
    await expect(notice).toContainText('Message Blocked by Safety Settings');
    await expect(notice).toContainText(MODERATION_TEXT);
    await expectNoReplyNoToastNoReason(page, chatPage);
    await expect(
      chatPage.userMessages.filter({ hasText: 'moderated prompt' }),
    ).toHaveCount(1);
  });

  test('sfr-03: a safety block (list-wrapped error joined with newlines) shows the "Reply Blocked by Safety Settings" notice, and no agent reply, toast or reason', async ({
    page,
    chatPage,
  }) => {
    const ws = await openChat(page, chatPage);
    await chatPage.sendMessage('unsafe prompt');
    await ws.waitForClientMessage();
    ws.send(chatBlockFrame('safety', [SAFETY_TEXT, 'Second line.'], REASON));
    ws.close();

    const notice = chatPage.blockNotice('safety');
    await expect(notice).toBeVisible({ timeout: 20_000 });
    await expect(notice).toContainText('Reply Blocked by Safety Settings');
    await expect(notice).toContainText(SAFETY_TEXT);
    await expect(notice).toContainText('Second line.');
    await expectNoReplyNoToastNoReason(page, chatPage);
  });

  test('sfr-04: after a block the next message goes out on a new socket and is answered normally', async ({
    page,
    chatPage,
  }) => {
    const ws = await openChat(page, chatPage);
    await chatPage.sendMessage('blocked first');
    await ws.waitForClientMessage();
    ws.send(chatBlockFrame('moderation', MODERATION_TEXT, REASON));
    ws.close();
    await expect(chatPage.blockNotice('moderation')).toBeVisible({
      timeout: 20_000,
    });
    const before = ws.connectionCount();

    await chatPage.sendMessage('a friendly follow-up');
    const second = await ws.waitForClientMessage(30_000);
    expect(second.prompt).toBe('a friendly follow-up');
    expect(ws.connectionCount()).toBeGreaterThan(before);

    const sid = second.session_id as string;
    ws.send({ generation_id: `e2e-gen-${Date.now()}`, session_id: sid });
    ws.send({ data: 'Happy to help with that.', session_id: sid });
    ws.send({ eos: true, session_id: sid });
    await expect(chatPage.getLastAiMessage()).toHaveText(
      'Happy to help with that.',
      { timeout: 20_000 },
    );
    await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  });

  test('sfr-05: a safety block arriving mid-stream removes the partial reply and shows the notice', async ({
    page,
    chatPage,
  }) => {
    const ws = await openChat(page, chatPage);
    await chatPage.sendMessage('prompt that goes bad midway');
    const msg = await ws.waitForClientMessage();
    const sid = msg.session_id as string;
    ws.send({ generation_id: `e2e-gen-${Date.now()}`, session_id: sid });
    ws.send({ data: 'PARTIAL-ANSWER being streamed', session_id: sid });
    await expect(chatPage.getLastAiMessage()).toContainText('PARTIAL-ANSWER', {
      timeout: 15_000,
    });
    ws.send(chatBlockFrame('safety', [SAFETY_TEXT], REASON));
    ws.close();

    await expect(chatPage.blockNotice('safety')).toContainText(SAFETY_TEXT, {
      timeout: 20_000,
    });
    await expect(page.locator('body')).not.toContainText('PARTIAL-ANSWER');
    await expectNoReplyNoToastNoReason(page, chatPage);
  });

  for (const [id, by, label, text, prompt] of [
    [
      'sfr-06',
      'privacy',
      'Personal Information Detected',
      PRIVACY_TEXT,
      'my email is jane.doe@example.com',
    ],
    [
      'sfr-07',
      'phi',
      'Health Information Detected',
      PHI_TEXT,
      'patient John Smith has diabetes',
    ],
  ] as const) {
    test(`${id}: a ${by} block shows the "${label}" notice, keeps the picked model, the message in the thread and an empty composer, with no toast`, async ({
      page,
      chatPage,
    }) => {
      // The "+" menu lists Model only on agents with in-chat model change on;
      // turn it on in what the page reads, never on the shared agent.
      await page.route(/\/mentors\/[^/]+\/settings\/?(\?|$)/, async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        const response = await route.fetch();
        const json = await response.json();
        await route.fulfill({
          response,
          json: { ...json, enable_in_chat_llm_change: true },
        });
      });
      const ws = await openChat(page, chatPage);
      const picked = await chatPage.pickFirstAvailableChatModel();
      await expect(chatPage.modelChip).toContainText(picked.label);

      await chatPage.sendMessage(prompt);
      await ws.waitForClientMessage();
      ws.send(chatBlockFrame(by, text, REASON));
      ws.close();

      const notice = chatPage.blockNotice(by);
      await expect(notice).toBeVisible({ timeout: 20_000 });
      await expect(notice).toContainText(label);
      await expect(notice).toContainText(text);
      await expect(chatPage.modelChip).toContainText(picked.label);
      await expect(chatPage.getComposerTextarea()).toHaveValue('');
      await expect(
        chatPage.userMessages.filter({ hasText: prompt }),
      ).toHaveCount(1);
      await expectNoReplyNoToastNoReason(page, chatPage);
    });
  }

  test('sfr-08: two blocks in a row show two notices and the internal reason is never on the page', async ({
    page,
    chatPage,
  }) => {
    const ws = await openChat(page, chatPage);
    await chatPage.sendMessage('first blocked prompt');
    await ws.waitForClientMessage();
    ws.send(chatBlockFrame('moderation', MODERATION_TEXT, REASON));
    ws.close();
    await expect(chatPage.blockNotice()).toHaveCount(1, { timeout: 20_000 });
    await expect(page.locator('body')).not.toContainText('REASON-CANARY');

    await chatPage.sendMessage('second blocked prompt');
    await ws.waitForClientMessage(30_000);
    ws.send(chatBlockFrame('privacy', PRIVACY_TEXT, REASON));
    ws.close();
    await expect(chatPage.blockNotice()).toHaveCount(2, { timeout: 20_000 });
    await expect(chatPage.blockNotice('moderation')).toHaveCount(1);
    await expect(chatPage.blockNotice('privacy')).toHaveCount(1);
    await expectNoReplyNoToastNoReason(page, chatPage);
  });

  test('sfr-09: after a reload a saved reply withheld_by safety_system shows as the safety notice, and one withheld_by output_controls stays an ordinary agent reply', async ({
    page,
    chatPage,
  }) => {
    await navigateToMentorApp(page);
    const url = page.url();
    const { tenantKey, mentorId } = await getPlatformContext(page);
    const sessionId = crypto.randomUUID();
    await chatPage.mockChatWebSocket();
    await chatPage.mockSessionHistory(sessionId, [
      { type: 'human', content: 'How do lighthouses work?' },
      {
        type: 'ai',
        content: 'Lighthouses flash a pattern unique to each one.',
      },
      { type: 'human', content: 'Tell me more, step by step.' },
      {
        type: 'ai',
        content: SAFETY_TEXT,
        additional_kwargs: { withheld_by: 'safety_system' },
      },
      { type: 'human', content: 'Then just summarise it.' },
      {
        type: 'ai',
        content: 'OUTPUT-CONTROLS reply stays ordinary.',
        additional_kwargs: { withheld_by: 'output_controls' },
      },
    ]);
    await chatPage.seedCachedSessionId(mentorId, sessionId, tenantKey);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);

    const notice = chatPage.blockNotice('safety');
    await expect(notice).toBeVisible({ timeout: 30_000 });
    await expect(notice).toContainText('Reply Blocked by Safety Settings');
    await expect(notice).toContainText(SAFETY_TEXT);
    await expect(chatPage.blockNotice()).toHaveCount(1);
    await expect(
      chatPage.aiMessages.filter({ hasText: 'OUTPUT-CONTROLS reply' }),
    ).toHaveCount(1);
    await expect(
      chatPage.aiMessages.filter({ hasText: SAFETY_TEXT }),
    ).toHaveCount(0);
  });
});
