/**
 * Journey 116: Chat on Channels (iblai-platform#3072)
 *
 * The "Channels" row at the end of the composer's "+" menu (after MCP): one
 * app per channel (Telegram, WhatsApp, Microsoft Teams, Slack, SMS) where the
 * signed-in user can also chat with the agent, from
 * GET /v1/agents/{agentId}/channels/links. On a computer the row opens a
 * submenu; on a phone the "+" sheet turns to a Channels page. An app the user
 * has linked opens the chat at once; any other opens the "Chat on {channel}"
 * popup after the menu has closed, whose in-text Channels link opens
 * Profile on that tab and which, closed, returns focus to "+". The row is
 * absent while the list loads, on an error, or without a link that can be
 * opened, and the welcome message no longer carries a "Chat on" row. Behind
 * NEXT_PUBLIC_ENABLE_AGENT_CHANNELS. Claude, ChatGPT, Gemini and Copilot
 * head the row whatever the flag (con-15), so a signed-in user always has it:
 * "no channel" below means the row lists only those four.
 *
 * No real bot can be verified on staging, so only con-01 reads the real list;
 * every other checkpoint answers it from `channels-mock`, which builds it from
 * the mocked agent channels as the backend does. `window.open` is recorded
 * instead of opening a tab, and Open is never pressed for an `sms:` or
 * `slack:` link, which would leave the page.
 *
 * Checkpoints:
 *  con-01 flag on, real backend: a new agent with no channels asks for its
 *         links and its Channels row lists no channel
 *  con-02 (mocked) flag off: no channel in Channels and no request, though
 *         the agent has a channel; turning the flag on shows it
 *  con-03 (mocked) Channels is the last row of "+"; a linked Telegram app shows
 *         its logo and name, opens the chat in a new tab with no popup, and
 *         the welcome screen has no "Chat on" row
 *  con-04 (mocked) not linked: the popup says what to do, Cancel opens nothing
 *         and returns focus to "+", Open in Telegram opens the chat
 *  con-05 (mocked) the Channels link in the popup opens Profile on the
 *         Channels tab; closing Profile or switching tabs clears it from
 *         the address
 *  con-06 (mocked) a channel without a chat link has no app; with none left
 *         Channels lists no channel
 *  con-07 (mocked) a 403 or a 404 hides the channels with no toast
 *  con-08 (mocked) SMS on a computer shows the number to text and only Close
 *  con-09 (mocked) a slack:// link says it opens the Slack app, even linked
 *  con-10 (mocked) a non-admin user sees the Channels row and opens a chat the same way
 *  con-11 (mocked) a visitor who is not signed in, on an agent anyone can chat
 *         with: no Channels row and no request
 *  con-12 (mocked) embed: no Channels row and no request
 *  con-13 (mocked) phone: the "+" sheet's Channels page lists the apps in order
 *         within the screen with nothing scrolling sideways, and SMS shows the
 *         number to text, with Open in Messages
 *  con-14 (mocked) linking on Channels turns the app into a one-click
 *         link
 *  con-15 (mocked) with the flag off, Claude, ChatGPT, Gemini and Copilot
 *         head Channels; Claude's popup gives the agent's link with three
 *         steps, Copy Link copies it and keeps the popup open, Close returns
 *         focus to "+"
 */
import type { Browser, Page, TestInfo } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { getPlatformContext, navigateToMentorApp } from '../utils/auth';
import {
  enableAgentChannels,
  orgKey,
  turnAgentChannelsOff,
  turnAgentChannelsOn,
  waitForAgentChannelsFlag,
} from '../utils/agent-channels-flag';
import { channelStamp, type ChannelId } from '../utils/channels-api';
import {
  mockChannelsApi,
  mockedLogoUrl,
  type ChannelsMock,
  type MockBotProfile,
} from '../utils/channels-mock';
import { deleteMentorById } from '../utils/mentor-cleanup';
import { waitForPageReady } from '../utils/resilient';
import {
  CHAT_ON_CHANNELS_LABELS as L,
  ChatOnChannelsPage,
} from '../page-objects/chat-on-channels.page';
import { CreateMentorPage } from '../page-objects/create-mentor.page';
import { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';

const LINKS = /^\/agents\/[^/]+\/channels\/links$/;
const TELEGRAM = 'Telegram';
const SLACK = 'Slack';
const TELEGRAM_BOT = 'StudyBuddyBot';
const TELEGRAM_URL = `https://t.me/${TELEGRAM_BOT}`;
const NEW_TAB = ['_blank', 'noopener,noreferrer'];
const SMS_NUMBER = '+14155550123';
const WHATSAPP_NUMBER_ID = '106540352242922';
const CODE = 'AB23CD45';
const AGENT_NAME = 'Study Buddy';
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function linksRequests(mock: ChannelsMock) {
  return mock.requestsTo('GET', LINKS);
}

/** A verified bot on `channel`, connected to the agent. */
function connect(
  mock: ChannelsMock,
  agentId: string,
  channel: ChannelId,
  options: { profile?: MockBotProfile | null; address?: string } = {},
) {
  const bot = mock.seedBot({ channel, label: channelStamp('Mock Bot') });
  if (options.profile !== undefined) {
    mock.setBotProfile(bot.credential_id, options.profile);
  }
  mock.seedAgentChannel(agentId, {
    channel,
    credential_id: bot.credential_id,
    ...(options.address === undefined ? {} : { address: options.address }),
  });
  return bot;
}

/**
 * Lands on the agent's new chat and mocks the channels API, with the flag not
 * yet applied: seed, then `showWithFlag`. The composer asks for the links as it
 * mounts, so the mock has to be in place before that load.
 */
async function mockedChat(page: Page) {
  await navigateToMentorApp(page);
  const { mentorId: agentId } = await getPlatformContext(page);
  const chatOn = new ChatOnChannelsPage(page);
  await chatOn.recordOpenedLinks();
  const mock = await mockChannelsApi(page);
  return { mock, agentId, chatOn };
}

async function showWithFlag(
  page: Page,
  agentId: string,
  chatOn: ChatOnChannelsPage,
) {
  await turnAgentChannelsOn(page);
  expect(page.url()).toContain(agentId);
  await expect(chatOn.welcome).toBeVisible({ timeout: 30_000 });
}

async function reloadChat(page: Page, chatOn: ChatOnChannelsPage) {
  const browserName = page.context().browser()?.browserType().name();
  await page.reload({
    waitUntil: browserName === 'webkit' ? 'load' : 'domcontentloaded',
    timeout: 60_000,
  });
  await waitForAgentChannelsFlag(page);
  await expect(chatOn.welcome).toBeVisible({ timeout: 60_000 });
}

test.describe('Journey 116: Chat on Channels', () => {
  test('con-01 flag on, real backend: a new agent with no channels asks for its links and its Channels row lists no channel', async ({
    page,
    createMentorPage,
  }) => {
    test.setTimeout(240_000);
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    const { mentorId: agentId } = await getPlatformContext(page);
    const chatOn = new ChatOnChannelsPage(page);
    try {
      const answered = chatOn.waitForLinksResponse();
      await turnAgentChannelsOn(page);
      const response = await answered;
      expect(page.url()).toContain(agentId);

      const request = response.request();
      expect(new URL(request.url()).pathname).toMatch(
        new RegExp(`/v1/agents/${agentId.toLowerCase()}/channels/links$`),
      );
      expect(await request.headerValue('iblai-org')).toBe(orgKey(page));
      expect(await request.headerValue('iblai-user')).toBeNull();
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({ count: 0, results: [] });

      await expect(chatOn.welcome).toBeVisible();
      await chatOn.expectNoChannelApps();
    } finally {
      await deleteMentorById(page, agentId);
    }
  });

  test('con-02 (mocked) flag off: no channel in Channels and no request, though the agent has a channel; turning the flag on shows it', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram');
    mock.seedLinkedAccount({ channel: 'telegram' });

    await turnAgentChannelsOff(page);
    await expect(chatOn.welcome).toBeVisible({ timeout: 30_000 });
    await expect(chatOn.composer).toBeVisible();
    await chatOn.expectNoChannelApps();
    expect(linksRequests(mock)).toHaveLength(0);

    await turnAgentChannelsOn(page);
    await chatOn.openChannelsMenu();
    await expect(chatOn.app(TELEGRAM)).toBeVisible();
    expect(linksRequests(mock).length).toBeGreaterThan(0);
    mock.assertClean();
  });

  test('con-03 (mocked) Channels is the last row of "+"; a linked Telegram app shows its logo and name and opens the chat in a new tab, with no popup', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram', { profile: { username: TELEGRAM_BOT } });
    mock.seedLinkedAccount({ channel: 'telegram' });
    await showWithFlag(page, agentId, chatOn);

    await expect(chatOn.legacyRow).toHaveCount(0);
    await chatOn.openPlusMenu();
    await expect(chatOn.channelsRow).toBeVisible({ timeout: 30_000 });
    await expect(chatOn.plusMenuRows.last()).toHaveAttribute(
      'data-testid',
      'composer-channels-trigger',
    );
    await expect(chatOn.channelsRow).toContainText(L.channels);
    await chatOn.openChannelsMenu();
    await expect(chatOn.apps).toHaveCount(1);
    await expect(chatOn.app(TELEGRAM)).toHaveText(TELEGRAM);
    await expect(chatOn.logo(TELEGRAM)).toHaveAttribute(
      'src',
      mockedLogoUrl('telegram'),
    );

    const sent = linksRequests(mock);
    expect(sent.length).toBeGreaterThan(0);
    for (const request of sent) {
      expect(request.path).toBe(
        `/agents/${agentId.toLowerCase()}/channels/links`,
      );
      expect(request.headers['iblai-org']).toBe(orgKey(page));
      expect(request.headers['iblai-user']).toBeUndefined();
    }

    const before = page.url();
    await chatOn.pick(TELEGRAM);
    await expect
      .poll(() => chatOn.openedLinks())
      .toEqual([[TELEGRAM_URL, ...NEW_TAB]]);
    await expect(chatOn.anyDialog).toHaveCount(0);
    await expect(chatOn.channelsMenu).toBeHidden();
    expect(page.url()).toBe(before);
    mock.assertClean();
  });

  test('con-04 (mocked) not linked: the popup says what to do, Cancel opens nothing and returns focus to "+", Open in Telegram opens the chat', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram', { profile: { username: TELEGRAM_BOT } });
    await showWithFlag(page, agentId, chatOn);

    await chatOn.pick(TELEGRAM);
    const dialog = chatOn.dialog(TELEGRAM);
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(chatOn.channelsMenu).toBeHidden();
    await expect(dialog).toContainText(L.openAndSend(TELEGRAM));
    await expect(dialog).toContainText(L.codeHint);
    await expect(dialog).not.toContainText(L.slackApp);
    await chatOn.cancelButton(TELEGRAM).click();
    await expect(dialog).toBeHidden();
    await expect(chatOn.plusButton).toBeFocused();
    expect(await chatOn.openedLinks()).toEqual([]);

    await chatOn.pick(TELEGRAM);
    await chatOn.openButton(TELEGRAM).click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() => chatOn.openedLinks())
      .toEqual([[TELEGRAM_URL, ...NEW_TAB]]);
    mock.assertClean();
  });

  test('con-05 (mocked) the Channels link in the popup opens Profile on the Channels tab; closing Profile or switching tabs clears it from the address', async ({
    page,
    connectedAppsPage,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram');
    await showWithFlag(page, agentId, chatOn);

    const openFromPopup = async () => {
      await chatOn.pick(TELEGRAM);
      await chatOn.connectedAppsLink(TELEGRAM).click();
      await expect(chatOn.dialog(TELEGRAM)).toBeHidden();
      await expect(page).toHaveURL(/[?&]profileTab=connectedApps(&|$)/, {
        timeout: 15_000,
      });
      await expect(connectedAppsPage.dialog).toBeVisible({ timeout: 15_000 });
      await expect(connectedAppsPage.railButton).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(connectedAppsPage.root).toBeVisible({ timeout: 30_000 });
    };

    await openFromPopup();
    await connectedAppsPage.close();
    await expect(page).not.toHaveURL(/profileTab=/);

    // A reload or a copied address must not bring Channels back once
    // the user has moved on to another tab.
    await openFromPopup();
    await connectedAppsPage.rail
      .getByRole('tab', { name: 'Basic', exact: true })
      .click();
    await expect(page).not.toHaveURL(/profileTab=/);
    await expect(connectedAppsPage.dialog).toBeVisible();
    await expect(connectedAppsPage.root).toHaveCount(0);
    await connectedAppsPage.close();
    mock.assertClean();
  });

  test('con-06 (mocked) a channel without a chat link has no app; with none left Channels lists no channel', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    const telegram = connect(mock, agentId, 'telegram');
    connect(mock, agentId, 'slack', { profile: null });
    mock.seedLinkedAccount({ channel: 'telegram' });
    await showWithFlag(page, agentId, chatOn);

    await chatOn.openChannelsMenu();
    await expect(chatOn.apps).toHaveCount(1);
    await expect(chatOn.app(TELEGRAM)).toBeVisible();
    await expect(chatOn.app(SLACK)).toHaveCount(0);
    await chatOn.closePlusMenu();

    const askedBefore = linksRequests(mock).length;
    mock.setBotProfile(telegram.credential_id, null);
    await reloadChat(page, chatOn);
    await expect
      .poll(() => linksRequests(mock).length)
      .toBeGreaterThan(askedBefore);
    await chatOn.expectNoChannelApps();
    mock.assertClean();
  });

  test('con-07 (mocked) a 403 or a 404 hides the channels with no toast', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram');
    mock.seedLinkedAccount({ channel: 'telegram' });

    mock.refuseLinks(403);
    await showWithFlag(page, agentId, chatOn);
    await expect.poll(() => linksRequests(mock).length).toBeGreaterThan(0);
    await chatOn.expectNoChannelApps();
    await expect(chatOn.toasts).toHaveCount(0);

    const askedBefore = linksRequests(mock).length;
    mock.refuseLinks(404);
    await reloadChat(page, chatOn);
    await expect
      .poll(() => linksRequests(mock).length)
      .toBeGreaterThan(askedBefore);
    await chatOn.expectNoChannelApps();
    await expect(chatOn.toasts).toHaveCount(0);

    mock.refuseLinks(null);
    await reloadChat(page, chatOn);
    await chatOn.openChannelsMenu();
    await expect(chatOn.app(TELEGRAM)).toBeVisible();
    mock.assertClean();
  });

  test('con-08 (mocked) SMS on a computer shows the number to text and only Close', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'twilio', { address: SMS_NUMBER });
    mock.seedLinkedAccount({ channel: 'twilio', external_id: '+14155550199' });
    await showWithFlag(page, agentId, chatOn);

    await chatOn.openChannelsMenu();
    await expect(chatOn.app(L.sms)).toHaveText(L.sms);
    await chatOn.pick(L.sms);
    const dialog = chatOn.dialog(L.sms);
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog).toContainText(L.textNumber(SMS_NUMBER));
    await expect(chatOn.closeButton(L.sms)).toBeVisible();
    await expect(chatOn.cancelButton(L.sms)).toHaveCount(0);
    await expect(dialog.getByTestId('chat-on-dialog-open')).toHaveCount(0);

    await chatOn.closeButton(L.sms).click();
    await expect(dialog).toBeHidden();
    expect(await chatOn.openedLinks()).toEqual([]);
    mock.assertClean();
  });

  test('con-09 (mocked) a slack:// link says it opens the Slack app, even linked', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'slack', {
      profile: { team_id: 'TE2E0001', user_id: 'UE2EBOT01' },
    });
    mock.seedLinkedAccount({
      channel: 'slack',
      external_id: 'TE2E0001:UE2EUSER01',
    });
    await showWithFlag(page, agentId, chatOn);

    await chatOn.pick(SLACK);
    const dialog = chatOn.dialog(SLACK);
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog).toContainText(L.slackApp);
    await expect(dialog).not.toContainText(L.openAndSend(SLACK));
    await expect(chatOn.openButton(SLACK)).toBeVisible();

    await chatOn.cancelButton(SLACK).click();
    await expect(dialog).toBeHidden();
    expect(await chatOn.openedLinks()).toEqual([]);
    mock.assertClean();
  });

  test('con-10 (mocked) a non-admin user sees the Channels row and opens a chat the same way', async ({
    nonadminPage,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(nonadminPage);
    connect(mock, agentId, 'telegram', { profile: { username: TELEGRAM_BOT } });
    mock.seedLinkedAccount({ channel: 'telegram' });
    await showWithFlag(nonadminPage, agentId, chatOn);

    await chatOn.openChannelsMenu();
    await expect(chatOn.app(TELEGRAM)).toBeVisible();
    await expect(chatOn.logo(TELEGRAM)).toHaveAttribute(
      'src',
      mockedLogoUrl('telegram'),
    );
    for (const request of linksRequests(mock)) {
      expect(request.headers['iblai-org']).toBe(orgKey(nonadminPage));
    }

    await chatOn.pick(TELEGRAM);
    await expect
      .poll(() => chatOn.openedLinks())
      .toEqual([[TELEGRAM_URL, ...NEW_TAB]]);
    await expect(chatOn.anyDialog).toHaveCount(0);
    mock.assertClean();
  });

  test('con-12 (mocked) embed: no Channels row and no request', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram');
    mock.seedLinkedAccount({ channel: 'telegram' });
    await enableAgentChannels(page);

    const embedUrl = new URL(page.url());
    embedUrl.searchParams.set('embed', 'true');
    await page.goto(embedUrl.toString(), {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await waitForAgentChannelsFlag(page);
    await expect(chatOn.composer).toBeVisible({ timeout: 60_000 });
    await chatOn.expectNoChannelsRow();
    expect(linksRequests(mock)).toHaveLength(0);
    mock.assertClean();
  });

  test('con-14 (mocked) linking on Channels turns the app into a one-click link', async ({
    page,
    connectedAppsPage,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    connect(mock, agentId, 'telegram', { profile: { username: TELEGRAM_BOT } });
    mock.seedLinkCode({
      code: CODE,
      channel: 'telegram',
      external_id: '5550123',
      agent_id: agentId,
      agent_name: AGENT_NAME,
    });
    await showWithFlag(page, agentId, chatOn);

    await chatOn.pick(TELEGRAM);
    await chatOn.connectedAppsLink(TELEGRAM).click();
    await expect(connectedAppsPage.root).toBeVisible({ timeout: 30_000 });
    await connectedAppsPage.openCodeDialog();
    await connectedAppsPage.submitCode(CODE);
    await expect(connectedAppsPage.confirmDialog(TELEGRAM)).toBeVisible();
    const asked = linksRequests(mock).length;
    await connectedAppsPage.confirmLinkButton(TELEGRAM).click();
    await expect(connectedAppsPage.confirmDialog(TELEGRAM)).toBeHidden();
    expect(mock.linkedAccounts).toHaveLength(1);
    await expect.poll(() => linksRequests(mock).length).toBeGreaterThan(asked);
    await connectedAppsPage.close();

    await chatOn.pick(TELEGRAM);
    await expect
      .poll(() => chatOn.openedLinks())
      .toEqual([[TELEGRAM_URL, ...NEW_TAB]]);
    await expect(chatOn.anyDialog).toHaveCount(0);
    mock.assertClean();
  });

  test('con-15 (mocked) with the flag off, Claude, ChatGPT, Gemini and Copilot head Channels, and the popup gives the agent link to add there', async ({
    page,
  }) => {
    const { mock, agentId, chatOn } = await mockedChat(page);
    await turnAgentChannelsOff(page);
    await expect(chatOn.composer).toBeVisible({ timeout: 30_000 });

    await chatOn.openChannelsMenu();
    await expect(chatOn.aiApps).toHaveText([...L.aiApps]);
    await expect(chatOn.apps).toHaveCount(0);

    await chatOn.pick('Claude');
    const dialog = chatOn.dialog('Claude');
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(chatOn.channelsMenu).toBeHidden();
    await expect(dialog).toContainText(L.aiAppDescription('Claude'));
    await expect(
      dialog.getByRole('textbox', { name: L.agentLink, exact: true }),
    ).toHaveValue(new RegExp(`^https://[^/]+/mcp/agent-chat/${agentId}$`, 'i'));
    await expect(dialog.getByRole('listitem')).toHaveCount(3);
    await expect(
      dialog.getByRole('button', { name: L.guide, exact: true }),
    ).toBeVisible();

    await dialog.getByRole('button', { name: L.copyLink, exact: true }).click();
    await expect(
      dialog.getByRole('button', { name: L.copied, exact: true }),
    ).toBeVisible();
    await expect(dialog).toBeVisible();

    await chatOn.closeButton('Claude').click();
    await expect(dialog).toBeHidden();
    await expect(chatOn.plusButton).toBeFocused();
    expect(await chatOn.openedLinks()).toEqual([]);
    mock.assertClean();
  });

  test.describe('phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, userAgent: ANDROID_UA });

    test('con-13 (mocked) phone: the Channels page of the "+" sheet lists the apps in order within the screen, and SMS offers Open in Messages', async ({
      page,
    }) => {
      const { mock, agentId, chatOn } = await mockedChat(page);
      connect(mock, agentId, 'msteams');
      connect(mock, agentId, 'slack');
      connect(mock, agentId, 'telegram');
      connect(mock, agentId, 'twilio', { address: SMS_NUMBER });
      connect(mock, agentId, 'whatsapp', { address: WHATSAPP_NUMBER_ID });
      mock.seedLinkedAccount({ channel: 'telegram' });
      await showWithFlag(page, agentId, chatOn);

      await chatOn.openChannelsMenu();
      await expect(chatOn.plusSheet).toBeVisible();
      await expect(chatOn.channelsSheetPage).toBeVisible();
      const names = ['Microsoft Teams', SLACK, TELEGRAM, L.sms, 'WhatsApp'];
      await expect(chatOn.apps).toHaveText(names);
      const sheet = await chatOn.plusSheet.boundingBox();
      expect(sheet!.x).toBeGreaterThanOrEqual(0);
      expect(sheet!.x + sheet!.width).toBeLessThanOrEqual(390);
      for (const name of names) {
        const box = await chatOn.app(name).boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(390);
      }
      expect(await chatOn.scrollsSideways()).toBe(false);

      await chatOn.pick(L.sms);
      const dialog = chatOn.dialog(L.sms);
      await expect(dialog).toBeVisible({ timeout: 15_000 });
      await expect(chatOn.plusSheet).toBeHidden();
      await expect(dialog).toContainText(L.textNumber(SMS_NUMBER));
      await expect(dialog).not.toContainText(L.openAndSend(L.sms));
      await expect(chatOn.openButton(L.sms, L.openInMessages)).toBeVisible();
      await chatOn.cancelButton(L.sms).click();
      await expect(dialog).toBeHidden();
      mock.assertClean();
    });
  });
});

// A sibling describe, not nested: hooks cascade into nested describes, and the
// visitor's page must never be signed in.
test.describe('Journey 116: Chat on Channels, visitor not signed in', () => {
  let agentUrl = '';
  let agentId = '';

  async function withAdminPage(
    browser: Browser,
    testInfo: TestInfo,
    work: (page: Page) => Promise<void>,
  ): Promise<void> {
    const storageState = testInfo.project.use.storageState as
      | string
      | undefined;
    const context = await browser.newContext(
      storageState ? { storageState } : {},
    );
    try {
      const page = await context.newPage();
      await navigateToMentorApp(page);
      await work(page);
    } finally {
      await context.close();
    }
  }

  test.beforeAll(async ({ browser }, testInfo) => {
    test.setTimeout(300_000);
    await withAdminPage(browser, testInfo, async (page) => {
      await new CreateMentorPage(page).openAndCreate();
      ({ mentorId: agentId } = await getPlatformContext(page));
      const { origin, pathname } = new URL(page.url());
      agentUrl = `${origin}${pathname}`;

      const editMentorPage = new EditMentorPage(page);
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibilityAnyone();
      await editMentorPage.settings.setChatAccessAnyone();
      // Closing before this save is answered leaves the agent refusing
      // visitors who are not signed in.
      const saved = page.waitForResponse(
        async (response) =>
          response.request().method() === 'PUT' &&
          /\/settings\/$/.test(response.url().split('?')[0]) &&
          response.ok() &&
          (await response.json().catch(() => null))?.allow_anonymous === true,
        { timeout: 60_000 },
      );
      await editMentorPage.settings.saveConfirmingAdminVisibility();
      await saved;
      await editMentorPage.close();
    });
  });

  test.afterAll(async ({ browser }, testInfo) => {
    test.setTimeout(120_000);
    if (!agentId) return;
    await withAdminPage(browser, testInfo, (page) =>
      deleteMentorById(page, agentId),
    );
  });

  test.use({ storageState: { cookies: [], origins: [] } });

  test('con-11 (mocked) a visitor who is not signed in, on an agent anyone can chat with: no Channels row and no request', async ({
    page,
  }) => {
    const chatOn = new ChatOnChannelsPage(page);
    const mock = await mockChannelsApi(page);
    connect(mock, agentId, 'telegram');
    await enableAgentChannels(page);

    // The composer would ask as soon as the agent's settings give it the agent's
    // id, so "no request" only counts once they have arrived and the page
    // has had time to send one.
    const settingsAnswered = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        response.url().includes('/public-settings/') &&
        response.ok(),
      { timeout: 120_000 },
    );
    await page.goto(agentUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await settingsAnswered;
    await expect(chatOn.composer).toBeVisible({ timeout: 120_000 });
    await waitForAgentChannelsFlag(page);
    await expect(chatOn.welcome).toBeVisible();
    await waitForPageReady(page);
    await chatOn.expectNoChannelsRow();
    expect(linksRequests(mock)).toHaveLength(0);
    mock.assertClean();
  });
});
