/**
 * Journey 115: chat approvals — a turn that pauses for a tool approval or a
 * question (issue iblai-platform#3062), plus the per-chat Approvals switch and
 * the agent's Approvals tab.
 *
 * Block A (hitl-01..03): the Approvals tab in the Edit Agent modal saves the
 * mode, the "Let Users Choose Automatic" switch and an "Allowed Without
 * Asking" rule. Each change is read back from the agent's settings by API.
 * It needs no organization flag.
 *
 * Block B (hitl-04): the composer's Approvals control follows the
 * organization's flag. The settings responses are patched so both states can
 * be seen without the backend flag.
 *
 * Block C (hitl-05..15): live. Each test creates its own agent with the
 * Ephemeral Virtual Machine selected (so `execute` exists), puts it in Ask Me
 * with Automatic allowed by API, and sends real chat messages: a command that
 * prints a new random id (an id in the reply proves it ran, an id that changes
 * proves it ran again) or a question for `ask_user`. It covers Allow, Always
 * Allow, Deny, a question, Stop, a reload and a draft while waiting, and the
 * modes end to end: a chat switched to Automatic, an Automatic agent and a
 * chat switched to Ask Me, an Allowed Without Asking pattern added in the tab,
 * and an agent that locks Automatic. They run only where the organization has
 * `ENABLE_CHAT_HUMAN_IN_THE_LOOP` on (off by default) and the agents run on
 * the graph runtime; otherwise each one skips with that reason.
 *
 * The agents run on ibl.ai Pro: the default model often shows a command
 * instead of running it.
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { putMentorVmNetworkSettings } from '../utils/virtual-machine-api';
import {
  getMentorToolPermissionSettings,
  isHumanInTheLoopEnabled,
  putMentorToolPermissionSettings,
} from '../utils/chat-approvals-api';
import { SandboxTab } from '../page-objects/edit-mentor/sandbox.tab';
import { ApprovalsTab } from '../page-objects/edit-mentor/approvals.tab';
import { ChatApprovalsPage } from '../page-objects/chat-approvals.page';
import type { ChatPage } from '../page-objects/chat.page';

const AGENT_MODEL = 'iblai-pro';
const FLAG_OFF_REASON =
  'Chat approvals need the organization flag ENABLE_CHAT_HUMAN_IN_THE_LOOP (off by default) and agents on the graph runtime; the agent settings report human_in_the_loop_enabled false';

// Prints a new random id on every run, which the agent cannot know without
// running it, so an id in the reply proves the command ran.
const RANDOM_ID_COMMAND = 'cat /proc/sys/kernel/random/uuid';
const RANDOM_ID_PATTERN = 'cat /proc/sys/kernel/random/*';
const RANDOM_ID =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const RUN_COMMAND_PROMPT = `In your virtual machine, run this exact command and tell me exactly what it prints: ${RANDOM_ID_COMMAND}`;
const RUN_AGAIN_PROMPT = `Run this exact command again in your virtual machine and tell me exactly what it prints now: ${RANDOM_ID_COMMAND}`;

const COLOURS = ['Teal', 'Amber', 'Violet'];
const QUESTION_PROMPT = `Before you answer, use the ask_user tool to ask me which colour I want, with exactly these options: ${COLOURS.join(', ')}. Wait for my answer, then reply with only the colour I chose.`;

/** The random id in the latest reply; fails when the reply has none. */
async function replyId(chatPage: ChatPage): Promise<string> {
  const reply = chatPage.getAiMessageBody(chatPage.aiMessages.last());
  await expect(reply).toContainText(RANDOM_ID, { timeout: 60_000 });
  return (await reply.innerText()).match(RANDOM_ID)![0].toLowerCase();
}

// Starting the machine and a real, paused-and-resumed reply take minutes.
test.describe.configure({ timeout: 10 * 60_000 });

test.describe('Journey 115: Agent Approvals tab', () => {
  let mentorId = '';

  test.beforeEach(async ({ page, createMentorPage, editMentorPage }) => {
    await navigateToMentorApp(page);
    if (!(await checkAdminStatus(page))) {
      test.skip(true, 'The Approvals tab needs admin access');
      return;
    }
    await createMentorPage.openAndCreate();
    ({ mentorId } = await getPlatformContext(page));
    await editMentorPage.open('Approvals');
    await waitForPageReady(page);
  });

  test('admin goes to the Approvals tab and changes the mode to Ask Me', async ({
    page,
    editMentorPage,
  }) => {
    const tab = new ApprovalsTab(page, editMentorPage.dialog);
    await tab.expectLoaded();
    await expect(tab.infoBox).toContainText('Each change saves right away');
    expect(await tab.selectedMode()).toContain('Automatic');

    await tab.selectMode('Ask Me');

    await expect
      .poll(
        async () =>
          (await getMentorToolPermissionSettings(page, mentorId))
            .tool_permission_mode,
        { timeout: 30_000 },
      )
      .toBe('manual');

    // Reopened, the tab shows what the server kept.
    await editMentorPage.close();
    await editMentorPage.open('Approvals');
    await tab.expectLoaded();
    await expect(tab.modeSelect).toContainText('Ask Me', { timeout: 30_000 });
  });

  test('admin goes to the Approvals tab and lets users choose Automatic', async ({
    page,
    editMentorPage,
  }) => {
    const tab = new ApprovalsTab(page, editMentorPage.dialog);
    await tab.expectLoaded();
    expect(await tab.isUserChangeAllowed()).toBe(false);
    await tab.selectMode('Ask Me');
    await expect(tab.modeHelp).toContainText(
      "Users can't switch a chat to Automatic.",
    );

    await tab.setUserChangeAllowed(true);

    await expect(tab.modeHelp).toContainText(
      'Users can switch a chat to Automatic.',
    );

    await expect
      .poll(
        async () =>
          (await getMentorToolPermissionSettings(page, mentorId))
            .allow_user_tool_permission_change,
        { timeout: 30_000 },
      )
      .toBe(true);
  });

  test('admin goes to the Approvals tab, adds two actions to Allowed Without Asking and deletes one after confirming', async ({
    page,
    editMentorPage,
  }) => {
    // Run a Command is only offered once the agent has a Virtual Machine.
    await putMentorToolPermissionSettings(page, mentorId, {
      enable_virtual_machine: true,
    });
    // The settings query stays cached while the page lives, so reload to read the change.
    await editMentorPage.close();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPageReady(page);
    await editMentorPage.open('Approvals');
    const tab = new ApprovalsTab(page, editMentorPage.dialog);
    await tab.expectLoaded();

    await tab.addTool('Save a File');
    await expect(tab.toolRow('write_file')).toContainText('Save a File');
    await expect(tab.toolRow('write_file')).toContainText('Any Use');
    await tab.addTool('Run a Command', { commandPattern: 'pytest *' });
    await expect(tab.toolRow('execute')).toContainText('Run a Command');
    await expect(tab.toolRow('execute')).toContainText(
      'Commands Matching pytest *',
    );

    await expect
      .poll(
        async () => {
          const s = await getMentorToolPermissionSettings(page, mentorId);
          return {
            exempt: s.tool_permission_exempt_tools ?? [],
            rules: s.tool_permission_rules ?? [],
          };
        },
        { timeout: 30_000 },
      )
      .toMatchObject({
        exempt: [],
        rules: [
          { tool: 'write_file' },
          { tool: 'execute', command: 'pytest *' },
        ],
      });

    await tab.deleteTool('write_file');
    await expect(tab.toolRow('write_file')).toHaveCount(0, {
      timeout: 30_000,
    });
    await expect(tab.toolRow('execute')).toBeVisible();
    await expect
      .poll(
        async () =>
          (
            (await getMentorToolPermissionSettings(page, mentorId))
              .tool_permission_rules ?? []
          ).map((r) => r.tool),
        { timeout: 30_000 },
      )
      .toEqual(['execute']);
  });
});

test.describe('Journey 115: Approvals control in the chat', () => {
  test.beforeEach(async ({ page, createMentorPage }) => {
    await navigateToMentorApp(page);
    if (!(await checkAdminStatus(page))) {
      test.skip(true, 'Creating an agent needs admin access');
      return;
    }
    await createMentorPage.openAndCreate();
  });

  test('admin goes to the chat and sees the Approvals control only when the organization has it on', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await approvals.mockHumanInTheLoopFlag(false);
    await page.reload();
    await waitForPageReady(page);
    await chatPage.sendMessage('Reply with the single word: ready');
    await chatPage.waitForAIResponse(120_000);
    await chatPage.waitForStreamingComplete();
    await expect(approvals.modeButton).toHaveCount(0);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await approvals.mockHumanInTheLoopFlag(true);
    await page.reload();
    await waitForPageReady(page);
    await expect(approvals.modeButton).toBeVisible({ timeout: 30_000 });
    await approvals.chooseMode('Ask Me');
    await approvals.chooseMode('Automatic');
  });
});

test.describe('Journey 115: Chat approvals — paused turns', () => {
  let mentorId = '';

  /** Saves the agent's approval settings by API and reloads, so the chat reads them. */
  const useApprovalSettings = async (
    page: Page,
    chatPage: ChatPage,
    settings: Parameters<typeof putMentorToolPermissionSettings>[2],
  ) => {
    await putMentorToolPermissionSettings(page, mentorId, settings);
    await page.reload();
    await waitForPageReady(page);
    await chatPage.disableCanvasTool();
  };

  test.beforeEach(
    async ({ page, createMentorPage, editMentorPage, chatPage }) => {
      await navigateToMentorApp(page);
      if (!(await checkAdminStatus(page))) {
        test.skip(true, 'Choosing a sandbox needs admin access');
        return;
      }

      await createMentorPage.openAndCreate();
      ({ mentorId } = await getPlatformContext(page));
      if (!(await isHumanInTheLoopEnabled(page, mentorId))) {
        test.skip(true, FLAG_OFF_REASON);
        return;
      }

      await editMentorPage.open('Settings');
      await editMentorPage.navigateToTab('Sandbox');
      await waitForPageReady(page);
      await new SandboxTab(page, editMentorPage.dialog).selectKind(
        'virtual-machine',
      );
      await editMentorPage.close();

      await putMentorVmNetworkSettings(page, mentorId, {
        virtual_machine_egress: 'none',
      });

      await editMentorPage.open('LLM');
      await waitForPageReady(page);
      await editMentorPage.llm.selectProviderAndModel('ibl.ai', AGENT_MODEL);
      await editMentorPage.close();

      // Last, so no tab save above can overwrite them: new chats start in
      // Ask Me and users may choose Automatic and Always Allow.
      await useApprovalSettings(page, chatPage, {
        tool_permission_mode: 'manual',
        allow_user_tool_permission_change: true,
      });
    },
  );

  test('admin asks the agent to run a command and Allow lets it run', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await expect(approvals.modeButton).toHaveAccessibleName(
      /Approvals: Ask Me/,
      { timeout: 30_000 },
    );
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);

    await approvals.waitForApprovalCard();
    await expect(approvals.cards).toContainText('needs your permission');
    await expect(approvals.cards).toContainText(RANDOM_ID_COMMAND);
    await expect(approvals.alwaysAllowButton).toHaveText(
      'Always Allow this Command',
    );

    await approvals.allowButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.allowEverything(),
    );
    await replyId(chatPage);
  });

  test('admin chooses Always Allow this Command and the same command runs again without asking', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();
    await expect(approvals.cards).toContainText(RANDOM_ID_COMMAND);
    await approvals.alwaysAllowButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.allowEverything(),
    );
    const first = await replyId(chatPage);

    await chatPage.sendMessage(RUN_AGAIN_PROMPT);
    await expect(chatPage.aiMessages).toHaveCount(2, { timeout: 180_000 });
    await approvals.finishTurn(chatPage.stopStreamingButton, null);
    // A new id can only come from running the command again.
    expect(await replyId(chatPage)).not.toBe(first);
  });

  test('admin denies a command with a message and the agent does not run it', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();

    await approvals.denyButton.click();
    await expect(approvals.denyMessage).toBeVisible();
    await approvals.denyMessage.fill(
      'Do not run it. Just say that you were told not to.',
    );
    await approvals.denyConfirmButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.denyWithoutMessage(),
    );

    const reply = chatPage.getAiMessageBody(chatPage.aiMessages.last());
    await expect(reply).not.toBeEmpty({ timeout: 60_000 });
    await expect(reply).not.toContainText(RANDOM_ID);
  });

  test('admin asks the agent a question that needs a choice, answers it and the turn continues', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(QUESTION_PROMPT);

    await approvals.waitForQuestionCard();
    await expect(approvals.sendButton).toBeDisabled();
    const picked = approvals.firstQuestionOption(2);
    const answer = await picked.getAttribute('value');
    expect(COLOURS).toContain(answer);
    await picked.check();
    await expect(approvals.sendButton).toBeEnabled();
    await approvals.sendButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, null);

    // The agent can only name the colour picked in the card.
    const reply = chatPage.getAiMessageBody(chatPage.aiMessages.last());
    await expect(reply).toContainText(answer!, { timeout: 60_000 });
    for (const other of COLOURS.filter((c) => c !== answer)) {
      await expect(reply).not.toContainText(other);
    }
  });

  test('admin presses stop while a command waits for approval and the turn ends', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();
    await expect(approvals.composerAwaiting).toBeVisible();

    await chatPage.stopStreamingButton.click();

    await approvals.expectNoCards();
    await expect(approvals.composerAwaiting).toHaveCount(0);
    await expect(chatPage.stopStreamingButton).toBeHidden({ timeout: 30_000 });
    await expect(chatPage.getComposerTextarea()).toBeEditable();
    await chatPage.getComposerTextarea().fill('Reply with the word: ready');
    await expect(chatPage.sendButton).toBeEnabled();
  });

  test('admin reloads the page while a command waits for approval and the card comes back', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();

    await page.reload();
    await waitForPageReady(page);

    await approvals.waitForApprovalCard(60_000);
    await expect(approvals.cards).toContainText(RANDOM_ID_COMMAND);
    await expect(approvals.composerAwaiting).toBeVisible();

    await approvals.allowButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.allowEverything(),
    );
    await replyId(chatPage);
  });

  test('admin types in the composer while a command waits for approval and the draft stays', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();
    await expect(approvals.composerAwaiting).toContainText(
      'waiting for your answer',
    );

    const draft = 'My next question, still being written';
    const composer = chatPage.getComposerTextarea();
    await composer.fill(draft);
    // Stop takes Send's place, or Send stays but cannot send.
    await expect(chatPage.sendButton.and(page.locator(':enabled'))).toHaveCount(
      0,
    );
    await composer.press('Enter');
    await expect(composer).toHaveValue(draft);
    await expect(approvals.cards).toBeVisible();

    await approvals.denyButton.click();
    await approvals.denyConfirmButton.click();
    await approvals.expectNoCards();
  });

  test('user switches an Ask Me chat to Automatic and the command runs without asking', async ({
    page,
    chatPage,
  }) => {
    const approvals = new ChatApprovalsPage(page);
    await approvals.chooseMode('Automatic');

    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.finishTurn(chatPage.stopStreamingButton, null);
    await replyId(chatPage);
  });

  test('an Automatic agent runs the command without asking, and a chat switched to Ask Me asks first', async ({
    page,
    chatPage,
  }) => {
    // Making a chat stricter needs no permission from the admin.
    await useApprovalSettings(page, chatPage, {
      tool_permission_mode: 'auto',
      allow_user_tool_permission_change: false,
    });
    const approvals = new ChatApprovalsPage(page);
    await expect(approvals.modeButton).toHaveAccessibleName(
      /Approvals: Automatic/,
      { timeout: 30_000 },
    );

    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.finishTurn(chatPage.stopStreamingButton, null);
    const first = await replyId(chatPage);

    await approvals.chooseMode('Ask Me');
    await chatPage.sendMessage(RUN_AGAIN_PROMPT);
    await approvals.waitForApprovalCard();
    await expect(approvals.cards).toContainText(RANDOM_ID_COMMAND);
    await approvals.allowButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.allowEverything(),
    );
    expect(await replyId(chatPage)).not.toBe(first);
  });

  test('admin allows a command pattern in the Approvals tab and a matching command runs without asking in Ask Me', async ({
    page,
    chatPage,
    editMentorPage,
  }) => {
    await editMentorPage.open('Approvals');
    const tab = new ApprovalsTab(page, editMentorPage.dialog);
    await tab.expectLoaded();
    await expect(tab.modeSelect).toContainText('Ask Me');
    await tab.addTool('Run a Command', { commandPattern: RANDOM_ID_PATTERN });
    await expect(tab.toolRow('execute')).toContainText(RANDOM_ID_PATTERN);
    await expect
      .poll(
        async () =>
          (await getMentorToolPermissionSettings(page, mentorId))
            .tool_permission_rules,
        { timeout: 30_000 },
      )
      .toEqual([
        expect.objectContaining({
          tool: 'execute',
          command: RANDOM_ID_PATTERN,
        }),
      ]);
    await editMentorPage.close();

    const approvals = new ChatApprovalsPage(page);
    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.finishTurn(chatPage.stopStreamingButton, null);
    await replyId(chatPage);

    // Any other command still asks first.
    const marker = `e2e-other-${Date.now()}`;
    await chatPage.sendMessage(
      `In your virtual machine, run this exact command and tell me what it prints: echo ${marker}`,
    );
    await approvals.waitForApprovalCard();
    await expect(approvals.cards).toContainText(marker);
    await approvals.denyWithoutMessage();
    await approvals.expectNoCards();
  });

  test('an agent that always asks first locks Automatic in the chat and offers no Always Allow', async ({
    page,
    chatPage,
  }) => {
    await useApprovalSettings(page, chatPage, {
      allow_user_tool_permission_change: false,
    });
    const approvals = new ChatApprovalsPage(page);
    await expect(approvals.modeButton).toHaveAccessibleName(
      /Approvals: Ask Me/,
      { timeout: 30_000 },
    );

    await approvals.modeButton.click();
    const automatic = approvals.modeOption('Automatic');
    await expect(automatic).toHaveAttribute('aria-disabled', 'true');
    await expect(automatic).toContainText('This agent always asks first.');
    // Playwright never clicks an aria-disabled control on its own.
    await automatic.click({ force: true });
    await page.keyboard.press('Escape');
    await expect(approvals.modeButton).toHaveAccessibleName(
      /Approvals: Ask Me/,
    );

    await chatPage.sendMessage(RUN_COMMAND_PROMPT);
    await approvals.waitForApprovalCard();
    await expect(approvals.alwaysAllowButton).toHaveCount(0);
    await approvals.allowButton.click();
    await approvals.finishTurn(chatPage.stopStreamingButton, () =>
      approvals.allowEverything(),
    );
    await replyId(chatPage);
  });
});
