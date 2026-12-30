/**
 * Journey 134: Sending before the chat is ready (#810) and changing an agent's
 * settings in the middle of a chat (#122)
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import type { ChatPage } from '../page-objects/chat.page';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';

const isCreateSession = (url: URL) => /\/sessions\/$/.test(url.pathname);

/** Session ids of every chat message the page sends over its socket. */
function watchSentSessions(page: Page) {
  const sent: string[] = [];
  page.on('websocket', (ws) => {
    if (!ws.url().includes('/ws/langflow/')) return;
    ws.on('framesent', ({ payload }) => {
      try {
        const frame = JSON.parse(String(payload)) as {
          session_id?: string;
          prompt?: string;
        };
        if (frame.session_id && frame.prompt) sent.push(frame.session_id);
      } catch {
        // Heartbeats are not JSON.
      }
    });
  });
  return sent;
}

/** Sends one message and waits for its own reply to finish. */
async function exchange(page: Page, chatPage: ChatPage, word: string) {
  const replies = await chatPage.aiMessages.count();
  await chatPage.sendMessage(`Reply with the single word: ${word}`);
  await expect(chatPage.aiMessages).toHaveCount(replies + 1, {
    timeout: 90_000,
  });
  await expect(chatPage.aiMessages.last()).toContainText(
    new RegExp(word, 'i'),
    {
      timeout: 90_000,
    },
  );
  await expect(
    page.getByRole('button', { name: /stop (generating|streaming)/i }),
  ).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByText(/sorry about that/i)).toHaveCount(0);
}

async function saveSettings(editMentorPage: EditMentorPage) {
  await editMentorPage.settings.saveConfirmingAdminVisibility();
}

async function changeEverything(
  page: Page,
  editMentorPage: EditMentorPage,
  round: { name: string; instruction: string; model: string; users: string },
) {
  await editMentorPage.open('Settings');
  await editMentorPage.dialog
    .getByRole('textbox', { name: /agent name|^name/i })
    .first()
    .fill(round.name);
  await editMentorPage.settings.setVisibility(round.users);
  await saveSettings(editMentorPage);
  await editMentorPage.close();

  await editMentorPage.open('Prompts');
  await editMentorPage.prompts.systemPromptEditButton.click();
  await editMentorPage.prompts.setSystemPrompt(round.instruction);
  await editMentorPage.close();

  await editMentorPage.open('LLM');
  await editMentorPage.llm.selectProviderAndModel('ibl.ai', round.model);
  await editMentorPage.close();
  await waitForPageReady(page);
}

test.describe('Journey 134: Chat readiness and mid-chat changes', () => {
  test.setTimeout(420_000);

  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    expect(await checkAdminStatus(page), 'admin account').toBe(true);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
  });

  test('message box and Send stay off until the new session arrives, Enter sends nothing, then a message gets a reply', async ({
    page,
    chatPage,
  }) => {
    const { mentorId } = await getPlatformContext(page);
    const ws = await chatPage.mockChatWebSocket();
    let sentFrames = 0;
    const firstFrame = ws.waitForClientMessage(120_000).then((frame) => {
      sentFrames += 1;
      return frame;
    });

    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    let holding = 0;
    await page.route(isCreateSession, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      holding += 1;
      await held;
      await route.fallback();
    });
    await chatPage.forgetCachedSession(mentorId);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(() => holding, { timeout: 60_000 }).toBeGreaterThan(0);

    const composer = page.locator('#chat-input-textarea');
    await expect(composer).toBeVisible({ timeout: 30_000 });
    await expect(composer).toBeDisabled();
    await expect(chatPage.sendButton).toBeDisabled();
    await composer.click({ force: true });
    await page.keyboard.type('too early');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(3_000);
    await expect(composer).toHaveValue('');
    await expect(chatPage.userMessages).toHaveCount(0);
    expect(sentFrames, 'nothing was sent').toBe(0);

    release();
    await expect(composer).toBeEnabled({ timeout: 60_000 });
    await composer.fill('now it is ready');
    await expect(chatPage.sendButton).toBeEnabled();
    await composer.press('Enter');
    const frame = await firstFrame;
    const sessionId = frame.session_id as string;
    ws.send({ generation_id: `e2e-810-${Date.now()}`, session_id: sessionId });
    ws.send({ data: 'Ready reply', session_id: sessionId });
    ws.send({ eos: true, session_id: sessionId });
    await expect(chatPage.aiMessages.last()).toContainText('Ready reply', {
      timeout: 30_000,
    });
  });

  test('changing name, instructions, model, tool and who can use the agent keeps the same chat answering, with and without a reload', async ({
    page,
    chatPage,
    editMentorPage,
  }) => {
    const sent = watchSentSessions(page);
    // The socket listener only sees sockets opened after it is attached.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    await exchange(page, chatPage, 'alpha');

    await changeEverything(page, editMentorPage, {
      name: `E2E Mentor ${Date.now()}`,
      instruction: 'You are a helpful assistant. Answer as briefly as asked.',
      model: 'iblai-pro',
      users: 'All Members',
    });
    await editMentorPage.open('Settings');
    const first = await editMentorPage.capabilities.openAndSet(
      'web-search',
      true,
    );
    expect(first?.ok, 'the tool switch is saved').toBe(true);
    await editMentorPage.close();
    await exchange(page, chatPage, 'bravo');

    await changeEverything(page, editMentorPage, {
      name: `E2E Mentor ${Date.now()}`,
      instruction: 'You are a concise assistant. Answer as asked.',
      model: 'iblai-fast',
      users: 'Admins Only',
    });
    await editMentorPage.open('Settings');
    const second = await editMentorPage.capabilities.openAndSet(
      'web-search',
      false,
    );
    expect(second?.ok, 'the tool switch is saved').toBe(true);
    await editMentorPage.close();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    await expect(chatPage.aiMessages).toHaveCount(2, { timeout: 60_000 });
    await exchange(page, chatPage, 'charlie');

    expect(sent).toHaveLength(3);
    expect(new Set(sent).size, `one chat: ${sent.join(', ')}`).toBe(1);
  });

  test("a chat holding another agent's session is refused by the server and recovers", async ({
    page,
    chatPage,
    createMentorPage,
  }) => {
    const first = await getPlatformContext(page);
    await createMentorPage.openAndCreate();
    await waitForPageReady(page);
    const { tenantKey, mentorId } = await getPlatformContext(page);
    await expect
      .poll(() => chatPage.getCachedSessionId(mentorId), { timeout: 60_000 })
      .not.toBeNull();
    const foreign = (await chatPage.getCachedSessionId(mentorId))!;

    await page.goto(
      page.url().replace(mentorId, first.mentorId).split('?')[0],
      { waitUntil: 'domcontentloaded' },
    );
    await waitForPageReady(page);
    await page.evaluate(
      ({ key, value }) => {
        const cache = JSON.parse(localStorage.getItem('session_id') ?? '{}');
        cache[key] = value;
        localStorage.setItem('session_id', JSON.stringify(cache));
      },
      { key: `${tenantKey}:${first.mentorId}`, value: foreign },
    );
    const sent = watchSentSessions(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);

    const composer = page.locator('#chat-input-textarea');
    await expect(composer).toBeEnabled({ timeout: 60_000 });
    await chatPage.sendMessage('Reply with the single word: delta');
    await expect(chatPage.aiMessages.last()).toContainText(/delta/i, {
      timeout: 120_000,
    });
    const healed = await chatPage.getCachedSessionId(first.mentorId);
    expect(healed).not.toBeNull();
    expect(healed).not.toBe(foreign);
    expect(sent.at(-1)).toBe(healed);
  });
});
