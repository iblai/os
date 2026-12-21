/**
 * Journey 126: Agent Channels Tab (#3008 Channels tab, #3009 allowed users and
 * link requests)
 *
 * Edit Agent > Integrations > Channels: a table with one row per channel the
 * catalog marks available (Channel, Channel Account, Who Can Message, a gear
 * and a switch that connects the agent in the same click when it can), a
 * "Manage Channel Accounts" button that opens the organization's channel
 * accounts, and a gear that opens "Configure {channel}" (channel account,
 * address, who can message, Connection, and tabs for Allowed Users and Link
 * Requests). Behind NEXT_PUBLIC_ENABLE_AGENT_CHANNELS.
 *
 * REAL backend (staging; one fresh agent and one made-up, Not Verified Telegram
 * account per worker, both removed in afterAll, the channel disconnected first):
 *   ach-01  flag on: Integrations lists Channels, its description, one row per available channel with the catalog's logo, all off, Manage Channel Accounts shown
 *   ach-02  flag off: no Channels tab, and a ?modal= link to it opens Settings
 *   ach-03  the switch on the only channel account, Not Verified, opens Edit Channel Account in place, sends nothing
 *   ach-04  a connected channel whose channel account is Not Verified reads off with the red line, and turning it on opens Edit Channel Account
 *   ach-05  Configure: Only Users You Allow saves only dm_policy, stays open on Allowed Users; the dropdown lists Anyone as selectable
 *   ach-06  Allowed Users: add, duplicate, malformed id, remove
 *   ach-07  Disconnect through the Connection row
 *   ach-08  non-admin without the channels grant: no Channels tab, and a link to it opens Edit Agent without it (on Settings when they have that tab)
 *
 * MOCKED dataset (channels-mock, the default agent; nothing real is written;
 * every "Verified" state is mocked because no provider credentials exist; the
 * permission check's channel paths are mocked too, so the staging grants never
 * decide a checkpoint):
 *   ach-10  one ready channel account per channel: the switch connects Telegram and Microsoft Teams in the same click (POST bodies, header, toasts)
 *   ach-11  switch off then on sends PATCH enabled false / true
 *   ach-12  no channel account: the switch opens Add Channel Account in place, named after the agent, then connects
 *   ach-13  WhatsApp: its Phone Number ID label (mapped from the backend's), blank sentence, the address is sent
 *   ach-14  WhatsApp: a refused address shows the address sentence
 *   ach-15  the only channel account is used by another agent: Add Channel Account opens with the notice naming it
 *   ach-16  Connect form: the picker lists only this channel's channel accounts, no address field, a taken one shows its sentence and Add Channel Account, another connects
 *   ach-17  the Who Can Message cell follows the saved policy: pairing, allowlist and open
 *   ach-18  saved open but effective pairing: the cell's fallback line and the form's help line
 *   ach-19  a Not Verified channel account: red line in the row, the switch reads off, and turning it on opens Edit Channel Account with no PATCH
 *   ach-20  Link Requests: waiting rows with Expires, Dismiss, an expired row without Expires or Dismiss
 *   ach-21  Link Requests: a 409 on Dismiss shows "already used or has expired"
 *   ach-22  Link Requests: the status box asks for each status and shows "Nothing here yet."
 *   ach-23  no tab strip, Link Requests or Allowed Users while the saved policy is Anyone
 *   ach-24  Allowed Users is absent while the saved policy is not Only Users You Allow, and selected once it is saved
 *   ach-30  Anyone refused by the server (400): the confirm opens, Cancel leaves the form and its choice as they were
 *   ach-25  Allowed Users rows show how each user got on the list, naming who added or linked them
 *   ach-26  Allowed Users paginates
 *   ach-27  tab load failure recovers with Try Again
 *   ach-28  tab 403 sentence
 *   ach-29  no available channel sentence
 *   ach-31  Manage Channel Accounts: the Channel Accounts dialog lists the organization's channel accounts, without the Channels for All Agents switch, and one this agent uses cannot be deleted
 *   ach-32  owner (no routing): every channel listed, locked switches with their visible reason, no Manage Channel Accounts, no channel account reads
 *   ach-33  owner: turning a connected channel off asks "Turn Off {channel}" first, and it then stays locked off
 *   ach-34  owner: the form disables the channel account, does not list Anyone, and still saves who can message
 *   ach-35  owner: Disconnect adds that only an admin can connect it again
 *   ach-37  Anyone on an agent without guest chat: confirm opens with nothing sent, Cancel changes nothing, Continue sends the settings change then the channel save
 *   ach-38  Linked view: the User column comes first and names who linked, as a link; a dash when there is no pairing entry
 *   ach-39  Linked view: the name opens that user's profile over the form, and closing it leaves the form as it was
 *   ach-40  Twilio SMS: Connect shows the Phone Number box with its country code line, a number refused for its format says so, and the typed number is sent
 *   ach-41  Slack connects in the same click, and its Configure form has no address box
 *   ach-42  Slack Allowed Users: the hint asks for workspace ID and member ID, a member ID alone is refused, and a lower-case pair is listed in capitals
 *   ach-43  All Channels (#3143), the switch in the tab's description: off saves disable_channels true with no question, its sentence follows the description and the table is grayed out and out of reach; on saves false and both go
 *   ach-44  channels off for the organization: one notice above the table, the line under an on channel, nothing under an off one
 *   ach-45  channels off on the platform: the platform notice and the line under an on channel
 *   ach-46  All Channels without write permission: the switch is locked, and why shows under the description and is its accessible description
 *   ach-47  a saved Anyone that fell back: the help line offers to allow it again, Save asks, turns guest chat on and reads the channel back with no channel save
 *   ach-48  All Channels without read permission: no switch, the plain description box instead, and the table usable
 *   ach-36  non-admin owner (non-admin session, RBAC forced on, owner grants mocked): reaches Channels, locked off switches, no Manage Channel Accounts
 */

import { test, expect } from '../fixtures/mentor-test';
import { logger } from '@iblai/iblai-js/playwright';
import {
  checkAdminStatus,
  getPlatformContext,
  navigateToMentorApp,
} from '../utils/auth';
import {
  channelToast,
  enableAgentChannels,
  orgKey,
  turnAgentChannelsOff,
  turnAgentChannelsOn,
  waitForAgentChannelsFlag,
} from '../utils/agent-channels-flag';
import {
  channelStamp,
  cleanupChannelBot,
  connectAgentChannel,
  createChannelBot,
  deleteChannelBot,
  disconnectAgentChannel,
  findChannelBotByLabel,
  getChannelCatalog,
  listAgentChannels,
  listAllowEntries,
  madeUpChannelValues,
  updateAgentChannel,
  type ChannelId,
  type ChannelCredential,
} from '../utils/channels-api';
import {
  ADMIN_CHANNEL_GRANTS,
  forceRbacOn,
  LIVE_CHANNELS_CATALOG,
  mockChannelPermissions,
  mockChannelsApi,
  OWNER_CHANNEL_GRANTS,
  type AgentChannelGrants,
  type ChannelsMock,
  type ChannelsMockOptions,
  type MockPerson,
} from '../utils/channels-mock';
import { deleteMentorById } from '../utils/mentor-cleanup';
import { CHANNEL_BOT_LABELS } from '../page-objects/channel-bot.dialog';
import { CreateMentorPage } from '../page-objects/create-mentor.page';
import { AGENT_CHANNELS_LABELS as L } from '../page-objects/edit-mentor/channels.tab';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';
import type { Browser, Page, TestInfo } from '@playwright/test';

const TELEGRAM_NAME = 'Telegram';
const TEAMS_NAME = 'Microsoft Teams';
const SLACK_NAME = 'Slack';
const TWILIO_NAME = 'Twilio SMS';
const AGENT_CHANNELS_REQUEST = /\/agents\/[^/]+\/channels$/;
const AGENT_CHANNEL_REQUEST_PATH = /\/agents\/[^/]+\/channels(\/[a-z]+)?$/;
const PAIRINGS_REQUEST = /\/pairings$/;

interface MockedSetup {
  mock: ChannelsMock;
  agentId: string;
  channels: EditMentorPage['channels'];
}

const NO_CHANNEL_GRANTS: AgentChannelGrants = {
  routing: false,
  bots: false,
  channels: false,
  perChannel: false,
};

/**
 * Serves the flag and RBAC-on to every later load of `page` and reloads once.
 * The tab reads its permissions from the permission check only while RBAC is
 * on, which a staging build may not have: the owner checkpoints force it.
 */
async function reloadWithRbacOn(page: Page): Promise<void> {
  await enableAgentChannels(page);
  await forceRbacOn(page);
  const browserName = page.context().browser()?.browserType().name();
  await page.reload({
    waitUntil: browserName === 'webkit' ? 'load' : 'domcontentloaded',
    timeout: 60_000,
  });
  await waitForAgentChannelsFlag(page);
  await page.waitForFunction(
    () =>
      (window as unknown as { __ENV__?: Record<string, string> }).__ENV__
        ?.NEXT_PUBLIC_ENABLE_RBAC === 'true',
    undefined,
    { timeout: 30_000 },
  );
  await expect(
    page.getByRole('button', { name: /^More options(, .*)?$/ }),
  ).toBeVisible({ timeout: 60_000 });
}

/**
 * Mocks the channels API and the permission check's channel paths (an admin's
 * by default, the agent owner's with `viewer: 'owner'`), turns the flag on,
 * opens Edit Agent and seeds under the agent the page is really on (open() can
 * move to another agent). The tab fetches only when it mounts, so seeding
 * before `channels.open()` is in time.
 */
async function prepareMocked(
  page: Page,
  editMentorPage: EditMentorPage,
  options: ChannelsMockOptions,
  seed: (mock: ChannelsMock, agentId: string) => void = () => {},
  viewer: 'admin' | 'owner' = 'admin',
): Promise<MockedSetup> {
  const mock = await mockChannelsApi(page, options);
  await mockChannelPermissions(
    page,
    viewer === 'owner' ? OWNER_CHANNEL_GRANTS : ADMIN_CHANNEL_GRANTS,
  );
  if (viewer === 'owner') {
    await reloadWithRbacOn(page);
  } else {
    await turnAgentChannelsOn(page);
  }
  await editMentorPage.open();
  const { mentorId: agentId } = await getPlatformContext(page);
  seed(mock, agentId);
  return { mock, agentId, channels: editMentorPage.channels };
}

async function openMocked(
  page: Page,
  editMentorPage: EditMentorPage,
  options: ChannelsMockOptions,
  seed?: (mock: ChannelsMock, agentId: string) => void,
  viewer: 'admin' | 'owner' = 'admin',
): Promise<MockedSetup> {
  const setup = await prepareMocked(
    page,
    editMentorPage,
    options,
    seed,
    viewer,
  );
  await setup.channels.open();
  return setup;
}

function readyBot(mock: ChannelsMock, channel: ChannelId = 'telegram') {
  return mock.seedBot({ channel, label: channelStamp('Mock Bot') });
}

interface AgentSettingsState {
  disableChannels: boolean | null;
  allowAnonymous?: boolean;
  /** `permissions.field.disable_channels` of the settings read. */
  fieldPermission?: { read: boolean; write: boolean };
}

/**
 * Answers the agent's settings from `state`, so the real agent is never
 * written: a read is the real one with `disable_channels`, the field
 * permission and (when set) `allow_anonymous` from `state`; a save (the PUT
 * the SDK sends) moves `state` and the channels mock as the backend would.
 * Resolves with the bodies of the saves, in order, and the number of reads
 * answered: the tab shows the agent's cached settings until its own read
 * lands, so a test waits for one before it acts on them.
 */
async function mockAgentSettings(
  page: Page,
  agentId: string,
  mock: ChannelsMock,
  state: AgentSettingsState,
): Promise<{ sent: Record<string, unknown>[]; reads: () => number }> {
  const sent: Record<string, unknown>[] = [];
  let reads = 0;
  const fieldPermission = state.fieldPermission ?? { read: true, write: true };
  await page.route(
    new RegExp(`/mentors/${agentId}/settings/?(\\?|$)`),
    async (route) => {
      const method = route.request().method();
      if (method === 'PUT') {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        sent.push(body);
        if (typeof body.disable_channels === 'boolean') {
          state.disableChannels = body.disable_channels;
          mock.setAgentChannelsOff(agentId, body.disable_channels);
        }
        if (typeof body.allow_anonymous === 'boolean') {
          state.allowAnonymous = body.allow_anonymous;
          mock.setAllowAnonymous(body.allow_anonymous, true);
        }
        await route.fulfill({ status: 200, json: body });
        return;
      }
      if (method !== 'GET') return route.fallback();
      const response = await route.fetch();
      const body = await response.json();
      const headers = Object.fromEntries(
        Object.entries(response.headers()).filter(
          ([name]) =>
            !['content-length', 'content-encoding'].includes(
              name.toLowerCase(),
            ),
        ),
      );
      reads += 1;
      await route.fulfill({
        status: response.status(),
        headers,
        json: {
          ...body,
          disable_channels: state.disableChannels,
          ...(state.allowAnonymous === undefined
            ? {}
            : { allow_anonymous: state.allowAnonymous }),
          permissions: {
            ...body.permissions,
            field: {
              ...body.permissions?.field,
              disable_channels: fieldPermission,
            },
          },
        },
      });
    },
  );
  return { sent, reads: () => reads };
}

function brokenBot(mock: ChannelsMock, channel: ChannelId = 'telegram') {
  return mock.seedBot({
    channel,
    label: channelStamp('Broken Bot'),
    verified: false,
    verification_error: 'Telegram rejected the bot token.',
  });
}

test.describe('Journey 126: Agent Channels Tab', () => {
  test.describe('real backend', () => {
    // These tests share one agent and one Telegram channel on it, so they must
    // not run in parallel; each one sets the state it needs through the API.
    test.describe.configure({ mode: 'default' });

    let agentUrl = '';
    let agentId = '';
    let agentName = '';
    let bot: ChannelCredential | null = null;
    let botLabel = '';
    let isAdmin = true;

    async function withAdminPage<T>(
      browser: Browser,
      testInfo: TestInfo,
      work: (page: Page) => Promise<T>,
      settled = true,
    ): Promise<T> {
      const storageState = testInfo.project.use.storageState as
        | string
        | undefined;
      const context = await browser.newContext(
        storageState ? { storageState } : {},
      );
      try {
        const page = await context.newPage();
        if (settled) {
          await navigateToMentorApp(page);
        } else {
          await page.goto(agentUrl, { waitUntil: 'domcontentloaded' });
        }
        return await work(page);
      } finally {
        await context.close();
      }
    }

    test.beforeAll(async ({ browser }, testInfo) => {
      test.setTimeout(300_000);
      await withAdminPage(browser, testInfo, async (page) => {
        isAdmin = await checkAdminStatus(page);
        if (!isAdmin) return;
        agentName = await new CreateMentorPage(page).openAndCreate();
        ({ mentorId: agentId } = await getPlatformContext(page));
        const { origin, pathname } = new URL(page.url());
        agentUrl = `${origin}${pathname}`;
        botLabel = channelStamp('Bot');
        bot = await createChannelBot(page, {
          channel: 'telegram',
          label: botLabel,
          value: madeUpChannelValues('telegram'),
        });
        logger.info(
          `ach: agent "${agentName}" ${agentId}, bot ${bot.credential_id} verified=${bot.verified}`,
        );
      });
    });

    test.afterAll(async ({ browser }, testInfo) => {
      test.setTimeout(120_000);
      if (!agentId) return;
      try {
        await withAdminPage(
          browser,
          testInfo,
          async (page) => {
            const connections = [{ agentId, channel: 'telegram' as const }];
            const findBot = () =>
              botLabel
                ? findChannelBotByLabel(page, botLabel).catch(() => null)
                : Promise.resolve(null);
            const target = bot ?? (await findBot());
            if (target) {
              await cleanupChannelBot(page, target.credential_id, connections);
              const left = await findBot();
              if (left) {
                await disconnectAgentChannel(page, agentId, 'telegram');
                await deleteChannelBot(page, left.credential_id);
                const stillThere = await findBot();
                if (stillThere) {
                  logger.warn(
                    `ach: bot ${stillThere.credential_id} "${botLabel}" is still on staging`,
                  );
                }
              }
            }
            await deleteMentorById(page, agentId);
          },
          false,
        );
      } catch (error) {
        logger.warn(
          `ach: cleanup of agent ${agentId} and bot "${botLabel}" failed: ${error}`,
        );
      }
    });

    test.beforeEach(async ({ page }) => {
      test.skip(!isAdmin, 'Requires admin access');
      test.setTimeout(240_000);
      await navigateToMentorApp(page, agentUrl);
    });

    async function connectTelegramThroughApi(
      page: Page,
      policy?: 'allowlist',
    ): Promise<void> {
      await disconnectAgentChannel(page, agentId, 'telegram');
      await connectAgentChannel(page, agentId, {
        channel: 'telegram',
        credential_id: bot!.credential_id,
      });
      if (policy) {
        await updateAgentChannel(page, agentId, 'telegram', {
          dm_policy: policy,
        });
      }
    }

    async function openChannels(page: Page, editMentorPage: EditMentorPage) {
      await turnAgentChannelsOn(page);
      await editMentorPage.open();
      expect(page.url()).toContain(agentId);
      await editMentorPage.channels.open();
      return editMentorPage.channels;
    }

    test('ach-01: admin opens Edit Agent Integrations, sees Channels with its description, and one row per available channel with its logo, every switch off and Manage Channel Accounts', async ({
      page,
      editMentorPage,
    }) => {
      const available = (await getChannelCatalog(page)).filter(
        (entry) => entry.available,
      );
      expect(available.length).toBeGreaterThan(0);
      await disconnectAgentChannel(page, agentId, 'telegram');

      await turnAgentChannelsOn(page);
      await editMentorPage.open();
      await editMentorPage.activateCategoryOf('Channels');
      await expect(
        editMentorPage.dialog
          .getByRole('tab', { name: 'Channels', exact: true })
          .and(
            editMentorPage.dialog.locator('[aria-controls^="panel-"]:visible'),
          ),
      ).toBeVisible();

      const { channels } = editMentorPage;
      await channels.open();
      await expect(channels.rows).toHaveCount(available.length, {
        timeout: 30_000,
      });
      await expect(
        channels.root.getByRole('table', { name: L.heading, exact: true }),
      ).toBeVisible();
      await expect(channels.description).toHaveText(L.capabilityDescription);
      await expect(channels.root.getByTestId('info-banner-row')).toHaveCount(0);
      await expect(channels.manageBotsButton).toHaveText(L.manageBots);
      for (const entry of available) {
        await expect(channels.row(entry.channel)).toContainText(entry.name);
        expect(
          entry.logo_url,
          `the catalog sends a logo for ${entry.name}`,
        ).toBeTruthy();
        await expect(channels.logo(entry.channel)).toHaveAttribute(
          'src',
          entry.logo_url!,
        );
        await expect(
          channels.root.getByRole('switch', {
            name: L.switchName(entry.name, false),
            exact: true,
          }),
        ).not.toBeChecked();
        await expect(channels.toggle(entry.channel)).not.toBeChecked();
        await expect(channels.botCell(entry.channel)).toHaveText(L.notSetUp);
        await expect(channels.whoCell(entry.channel)).toHaveText('');
        await expect(channels.lockedLine(entry.channel)).toHaveCount(0);
        await expect(channels.configureButton(entry.channel)).toHaveCount(0);
      }
    });

    test('ach-02: with the flag off, Edit Agent has no Channels tab and a link to it opens Settings', async ({
      page,
      editMentorPage,
    }) => {
      await turnAgentChannelsOff(page);
      await editMentorPage.open();
      await editMentorPage.activateCategoryOf('Channels');
      await expect(
        editMentorPage.dialog
          .getByRole('tab', { name: 'LTI', exact: true })
          .and(
            editMentorPage.dialog.locator('[aria-controls^="panel-"]:visible'),
          ),
      ).toBeVisible();
      await expect(
        editMentorPage.dialog.getByRole('tab', {
          name: 'Channels',
          exact: true,
        }),
      ).toHaveCount(0);
      await editMentorPage.close();

      const modal = encodeURIComponent(
        JSON.stringify([{ name: 'edit_mentor', tab: 'channels' }]),
      );
      await navigateToMentorApp(
        page,
        `${agentUrl}?modal=${modal}`,
        editMentorPage.dialog,
      );
      await editMentorPage.waitForHydrated();
      const { dialog } = editMentorPage;
      await expect(
        dialog
          .getByRole('tab', { name: 'Settings', exact: true })
          .and(dialog.locator('[aria-controls="panel-settings"]:visible')),
      ).toHaveAttribute('data-state', 'active', { timeout: 15_000 });
      await expect(dialog.getByTestId('agent-channels-tab')).toHaveCount(0);
    });

    test('ach-03: turning Telegram on while its only channel account is Not Verified opens Edit Channel Account for it in place and sends nothing', async ({
      page,
      editMentorPage,
    }) => {
      await disconnectAgentChannel(page, agentId, 'telegram');
      const writes: string[] = [];
      page.on('request', (request) => {
        if (
          request.method() !== 'GET' &&
          AGENT_CHANNEL_REQUEST_PATH.test(new URL(request.url()).pathname)
        ) {
          writes.push(`${request.method()} ${request.url()}`);
        }
      });
      // Staging may hold other Telegram accounts (one per worker): the switch only
      // skips the Connect form when the channel has exactly one.
      await page.route(/\/v1\/channels\/credentials(\?|$)/, async (route) => {
        if (route.request().method() !== 'GET') return route.fallback();
        const real = await route.fetch();
        const body = await real.json();
        const results = (body.results ?? []).filter(
          (listed: { credential_id: number }) =>
            listed.credential_id === bot!.credential_id,
        );
        await route.fulfill({
          response: real,
          json: { ...body, count: results.length, results },
        });
      });

      const channels = await openChannels(page, editMentorPage);
      await channels.toggle('telegram').click();

      await channels.bot.expectOpen('edit');
      await expect(channels.bot.nameInput).toHaveValue(botLabel);
      await expect(channels.bot.formError).toHaveText(
        CHANNEL_BOT_LABELS.telegramNotVerified,
      );
      await expect(channels.form).toHaveCount(0);
      await channels.bot.cancelButton.click();
      await channels.bot.expectClosed();

      await expect(channels.toggle('telegram')).not.toBeChecked();
      expect(writes).toEqual([]);
      expect(await listAgentChannels(page, agentId)).toEqual([]);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    test('ach-04: a connected channel whose channel account is Not Verified reads off with the red line, and turning it on opens Edit Channel Account with no request', async ({
      page,
      editMentorPage,
    }) => {
      await connectTelegramThroughApi(page);
      const writes: string[] = [];
      page.on('request', (request) => {
        if (
          request.method() !== 'GET' &&
          AGENT_CHANNEL_REQUEST_PATH.test(new URL(request.url()).pathname)
        ) {
          writes.push(`${request.method()} ${request.url()}`);
        }
      });
      const channels = await openChannels(page, editMentorPage);

      await expect(channels.status('telegram')).toHaveText(
        L.botNotVerified(TELEGRAM_NAME),
        { timeout: 30_000 },
      );
      await expect(channels.status('telegram')).toHaveClass(/text-red-600/);
      await expect(channels.botCell('telegram')).toContainText(botLabel);
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );
      await expect(channels.toggle('telegram')).not.toBeChecked();
      await expect(channels.configureButton('telegram')).toBeVisible();

      await channels.toggle('telegram').click();
      await channels.bot.expectOpen('edit');
      await expect(channels.bot.nameInput).toHaveValue(botLabel);
      await channels.bot.cancelButton.click();
      await channels.bot.expectClosed();
      await expect(channels.toggle('telegram')).not.toBeChecked();
      expect(writes).toEqual([]);
    });

    test('ach-05: Configure with Only Users You Allow sends only dm_policy, stays open on Allowed Users; the dropdown lists all three options with Anyone selectable', async ({
      page,
      editMentorPage,
    }) => {
      await connectTelegramThroughApi(page);
      const channels = await openChannels(page, editMentorPage);
      await channels.configureButton('telegram').click();
      await expect(
        page.getByRole('dialog', { name: L.configureTitle(TELEGRAM_NAME) }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.botSelect).toContainText(botLabel, {
        timeout: 30_000,
      });
      await expect(channels.botProblem).toHaveText(L.botNotWorking(botLabel));
      await expect(channels.editBotButton).toBeVisible();
      await expect(channels.tab('general')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(channels.tab('requests')).toBeVisible();
      await expect(channels.tab('allowed')).toHaveCount(0);
      await expect(channels.allowedPeople).toHaveCount(0);
      await expect(channels.policySelect).toContainText(
        L.policyOptions.pairing,
      );
      await expect(channels.policyHelp).toHaveText(L.policyHelp.pairing);

      await channels.openPolicyList();
      for (const policy of ['pairing', 'allowlist', 'open'] as const) {
        await expect(channels.policyOption(policy)).toBeVisible();
      }
      await expect(channels.policyOption('open')).toBeEnabled();
      await channels.policyOption('allowlist').click();
      await expect(channels.policySelect).toContainText(
        L.policyOptions.allowlist,
      );
      await expect(channels.policyHelp).toHaveText(L.policyHelp.allowlist);
      const call = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.submitButton.click();
      const response = await call;
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON()).toEqual({
        dm_policy: 'allowlist',
      });
      expect(await response.request().headerValue('iblai-org')).toBe(
        orgKey(page),
      );
      await expect(channels.toast(L.saved(TELEGRAM_NAME))).toBeVisible();

      await expect(
        page.getByRole('dialog', { name: L.configureTitle(TELEGRAM_NAME) }),
      ).toBeVisible();
      await expect(channels.tab('allowed')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(channels.allowedPeople).toBeVisible();
      await expect(channels.allowedInput).toBeFocused();
    });

    test('ach-06: admin adds a Telegram user id, sees it listed, is told a repeat is already on the list and a malformed id is wrong, then removes it', async ({
      page,
      editMentorPage,
    }) => {
      await connectTelegramThroughApi(page, 'allowlist');
      const person = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

      const channels = await openChannels(page, editMentorPage);
      await channels.configureButton('telegram').click();
      await expect(channels.tab('allowed')).toBeVisible({ timeout: 30_000 });
      await channels.openTab('allowed');
      await expect(channels.allowedPeople).toBeVisible();

      const addCall = () =>
        page.waitForResponse(
          (response) =>
            response.request().method() === 'POST' &&
            /\/channels\/telegram\/allow-entries$/.test(
              new URL(response.url()).pathname,
            ),
        );
      await channels.allowedInput.fill(person);
      const added = addCall();
      await channels.allowedAddButton.click();
      const addResponse = await added;
      expect(addResponse.status()).toBe(201);
      expect(addResponse.request().postDataJSON()).toEqual({
        external_id: person,
      });
      await expect(channels.toast(L.personAdded(person))).toBeVisible();
      await expect(channels.allowedRowFor(person)).toBeVisible({
        timeout: 30_000,
      });
      await expect(channels.allowedRowFor(person)).toContainText(
        /Added by .+/,
        { timeout: 30_000 },
      );

      await channels.allowedInput.fill(person);
      const repeated = addCall();
      await channels.allowedAddButton.click();
      expect((await repeated).status()).toBe(400);
      await expect(channels.allowedError).toHaveText(L.alreadyAllowed);

      await channels.allowedInput.fill('not-a-telegram-id');
      const malformed = addCall();
      await channels.allowedAddButton.click();
      expect((await malformed).status()).toBe(400);
      await expect(channels.allowedError).toHaveText(L.telegramInvalid);

      const entry = (await listAllowEntries(page, agentId, 'telegram')).find(
        (candidate) => candidate.external_id === person,
      );
      expect(entry).toBeTruthy();
      await channels.allowedRemoveButton(entry!.entry_id).click();
      await expect(channels.removeDialog).toBeVisible();
      const removed = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          /\/allow-entries\/\d+$/.test(new URL(response.url()).pathname),
      );
      await channels.removeConfirmButton.click();
      expect((await removed).status()).toBe(204);
      await expect(channels.toast(L.personRemoved(person))).toBeVisible();
      await expect(channels.removeDialog).toBeHidden();
      await expect(channels.allowedRowFor(person)).toHaveCount(0, {
        timeout: 30_000,
      });
    });

    test('ach-07: admin disconnects Telegram through the Connection row and the row is Not Set Up again without a gear', async ({
      page,
      editMentorPage,
    }) => {
      await connectTelegramThroughApi(page);
      const channels = await openChannels(page, editMentorPage);
      await channels.configureButton('telegram').click();
      await expect(channels.connectionRow).toBeVisible({ timeout: 30_000 });
      await channels.disconnectButton.click();
      await expect(
        page.getByRole('dialog', { name: L.disconnectTitle(TELEGRAM_NAME) }),
      ).toBeVisible();

      const call = channels.waitForAgentChannelCall('DELETE', 'telegram');
      await channels.disconnectConfirmButton.click();
      expect((await call).status()).toBe(204);
      await expect(channels.toast(L.disconnected(TELEGRAM_NAME))).toBeVisible();

      await expect(channels.formDialog).toBeHidden();
      await expect(channels.toggle('telegram')).not.toBeChecked({
        timeout: 30_000,
      });
      await expect(channels.botCell('telegram')).toHaveText(L.notSetUp, {
        timeout: 30_000,
      });
      await expect(channels.whoCell('telegram')).toHaveText('');
      await expect(channels.configureButton('telegram')).toHaveCount(0, {
        timeout: 30_000,
      });
      expect(await listAgentChannels(page, agentId)).toEqual([]);
    });
  });

  test.describe('mocked dataset', () => {
    test.describe.configure({ mode: 'parallel' });
    test.setTimeout(240_000);

    test.beforeEach(async ({ page }) => {
      await navigateToMentorApp(page);
      const isAdmin = await checkAdminStatus(page);
      if (!isAdmin) test.skip(true, 'Requires admin access');
    });

    test('ach-10: with one ready channel account the switch connects in the same click and the row says which channel account and who can message', async ({
      page,
      editMentorPage,
    }) => {
      let ready!: ChannelCredential;
      let teamsBot!: ChannelCredential;
      const { mock, agentId, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          ready = readyBot(m);
          teamsBot = readyBot(m, 'msteams');
        },
      );

      const call = channels.waitForAgentChannelCall('POST');
      await channels.toggle('telegram').click();
      expect((await call).status()).toBe(201);

      const sent = mock.requestsTo('POST', AGENT_CHANNELS_REQUEST);
      expect(sent).toHaveLength(1);
      expect(sent[0].path).toBe(`/agents/${agentId}/channels`);
      expect(sent[0].body).toEqual({
        channel: 'telegram',
        credential_id: ready.credential_id,
      });
      expect(sent[0].headers['iblai-org']).toBe(orgKey(page));
      await expect(channels.toast(L.turnedOn(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.botCell('telegram')).toHaveText(ready.label);
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );
      await expect(channels.configureButton('telegram')).toBeVisible();

      const teamsCall = channels.waitForAgentChannelCall('POST');
      await channels.toggle('msteams').click();
      expect((await teamsCall).status()).toBe(201);
      expect(
        mock
          .requestsTo('POST', AGENT_CHANNELS_REQUEST)
          .map((request) => request.body),
      ).toEqual([
        { channel: 'telegram', credential_id: ready.credential_id },
        { channel: 'msteams', credential_id: teamsBot.credential_id },
      ]);
      await expect(channels.toast(L.turnedOn(TEAMS_NAME))).toBeVisible();
      await expect(channels.toggle('msteams')).toBeChecked();
      mock.assertClean();
    });

    test('ach-11: switching a connected channel off then on sends PATCH enabled false then true with their toasts', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
      );
      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );

      const off = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.toggle('telegram').click();
      expect((await off).status()).toBe(200);
      await expect(channels.toast(L.turnedOff(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.toggle('telegram')).not.toBeChecked();
      await expect(
        channels.root.getByRole('switch', {
          name: L.switchName(TELEGRAM_NAME, false),
          exact: true,
        }),
      ).toBeVisible();
      await expect(channels.configureButton('telegram')).toBeVisible();
      await expect(channels.lockedLine('telegram')).toHaveCount(0);

      await expect(channels.toggle('telegram')).toBeEnabled();
      const on = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.toggle('telegram').click();
      expect((await on).status()).toBe(200);
      await expect(channels.toast(L.turnedOn(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.toggle('telegram')).toBeChecked();

      expect(
        mock
          .requestsTo('PATCH', /\/channels\/telegram$/)
          .map((request) => request.body),
      ).toEqual([{ enabled: false }, { enabled: true }]);
      mock.assertClean();
    });

    test('ach-12: with no channel account the switch opens Add Channel Account in place with the channel locked and the agent name prefilled, and a Verified save connects the channel', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, agentId, channels } = await prepareMocked(
        page,
        editMentorPage,
        {},
      );
      const settings = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          new RegExp(`/mentors/${agentId}/settings/?$`).test(
            new URL(response.url()).pathname,
          ),
      );
      await channels.open();
      const answer = await (await settings).json();
      const agentName = (answer.mentor_name ?? answer.mentor) as string;
      expect(agentName).toBeTruthy();

      await channels.toggle('telegram').click();
      await channels.bot.expectOpen('add');
      await expect(channels.bot.channelSelect).toBeDisabled();
      await expect(channels.bot.channelSelect).toContainText(TELEGRAM_NAME);
      const botName = L.suggestedBotName(agentName);
      await expect(channels.bot.nameInput).toHaveValue(botName);

      const token = madeUpChannelValues('telegram').botToken;
      await channels.bot.fillField('botToken', token);
      const connect = channels.waitForAgentChannelCall('POST');
      const saved = await channels.bot.saveAndWait('POST');
      expect(saved.status()).toBe(201);
      await channels.bot.expectClosed();
      expect((await connect).status()).toBe(201);

      const created = mock.requestsTo('POST', '/channels/credentials');
      expect(created).toHaveLength(1);
      expect(created[0].body).toMatchObject({
        channel: 'telegram',
        label: botName,
        value: { botToken: token },
      });
      expect(mock.agentChannels).toHaveLength(1);
      expect(mock.agentChannels[0].credential_id).toBe(
        mock.bots[0].credential_id,
      );
      await expect(channels.toast(L.turnedOn(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.toggle('telegram')).toBeChecked();
      mock.assertClean();
    });

    test('ach-13: WhatsApp opens Connect with its Phone Number ID label, a blank one shows its sentence, and the typed address is sent', async ({
      page,
      editMentorPage,
    }) => {
      const label = L.whatsappAddressLabel;
      let ready!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          ready = readyBot(m, 'whatsapp');
        },
      );

      await channels.toggle('whatsapp').click();
      await expect(
        page.getByRole('dialog', { name: L.connectTitle('WhatsApp') }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.botSelect).toContainText(ready.label);
      await expect(channels.addressInput).toHaveAccessibleName(
        new RegExp(`^${label}`),
      );

      await channels.submitButton.click();
      await expect(channels.addressError).toHaveText(L.addressRequired(label));
      expect(mock.requestsTo('POST', AGENT_CHANNELS_REQUEST)).toHaveLength(0);

      await channels.addressInput.fill('104927311866432');
      const call = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await call).status()).toBe(201);
      expect(mock.requestsTo('POST', AGENT_CHANNELS_REQUEST)[0].body).toEqual({
        channel: 'whatsapp',
        credential_id: ready.credential_id,
        address: '104927311866432',
      });
      await expect(channels.toast(L.turnedOn('WhatsApp'))).toBeVisible();
      await expect(channels.formDialog).toBeHidden();
      await expect(channels.toggle('whatsapp')).toBeChecked();
      mock.assertClean();
    });

    test('ach-14: WhatsApp shows the address sentence when the server refuses the address', async ({
      page,
      editMentorPage,
    }) => {
      const label = L.whatsappAddressLabel;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          readyBot(m, 'whatsapp');
        },
      );
      await channels.toggle('whatsapp').click();
      await expect(
        page.getByRole('dialog', { name: L.connectTitle('WhatsApp') }),
      ).toBeVisible({ timeout: 30_000 });

      await channels.addressInput.fill('not-digits');
      const call = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await call).status()).toBe(400);
      await expect(channels.addressError).toHaveText(L.addressRefused(label));
      await channels.cancelButton.click();
      await expect(channels.formDialog).toBeHidden();
      await expect(channels.toggle('whatsapp')).not.toBeChecked();
      expect(mock.agentChannels).toHaveLength(0);
    });

    test('ach-15: when the only channel account is used by another agent the switch opens Add Channel Account with the notice naming that channel account', async ({
      page,
      editMentorPage,
    }) => {
      let taken!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          taken = readyBot(m);
          m.seedAgentChannel('another-agent-id', {
            channel: 'telegram',
            credential_id: taken.credential_id,
          });
        },
      );

      const call = channels.waitForAgentChannelCall('POST');
      await channels.toggle('telegram').click();
      expect((await call).status()).toBe(400);

      await channels.bot.expectOpen('add');
      await expect(
        channels.bot.dialog.getByText(
          L.botTakenNotice(TELEGRAM_NAME, taken.label),
          {
            exact: true,
          },
        ),
      ).toBeVisible();
      await channels.bot.cancelButton.click();
      await channels.bot.expectClosed();
      await expect(channels.toggle('telegram')).not.toBeChecked();
      mock.assertClean();
    });

    test('ach-16: the Connect form lists only the channel accounts of its own channel with no address field, shows the sentence and Add Channel Account for a taken one, and choosing a free one connects', async ({
      page,
      editMentorPage,
    }) => {
      let takenBot!: ChannelCredential;
      let freeBot!: ChannelCredential;
      let otherChannelBot!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          takenBot = readyBot(m);
          freeBot = readyBot(m);
          otherChannelBot = readyBot(m, 'whatsapp');
          m.seedAgentChannel('another-agent-id', {
            channel: 'telegram',
            credential_id: takenBot.credential_id,
          });
        },
      );

      await channels.toggle('telegram').click();
      await expect(
        page.getByRole('dialog', { name: L.connectTitle(TELEGRAM_NAME) }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.addressInput).toHaveCount(0);
      await expect(channels.botSelect).toBeVisible();
      const lists = mock.requestsTo('GET', '/channels/credentials');
      expect(lists.length).toBeGreaterThan(0);
      for (const list of lists) expect(list.query.channel).toBe('telegram');
      await channels.botSelect.click();
      const listbox = page.getByRole('listbox');
      await expect(listbox.getByRole('option')).toHaveCount(2);
      await expect(listbox).not.toContainText(otherChannelBot.label);
      await listbox
        .getByRole('option', { name: takenBot.label, exact: true })
        .click();
      await expect(channels.botSelect).toContainText(takenBot.label);
      const refused = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await refused).status()).toBe(400);
      await expect(channels.botProblem).toHaveText(
        L.botUsedElsewhere(takenBot.label),
      );
      await expect(channels.addBotButton).toBeVisible();

      await channels.chooseBot(freeBot.label);
      await expect(channels.botProblem).toHaveCount(0);
      await expect(channels.addBotButton).toHaveCount(0);
      const call = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await call).status()).toBe(201);
      await expect(channels.toast(L.turnedOn(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.formDialog).toBeHidden();
      expect(
        mock
          .requestsTo('POST', AGENT_CHANNELS_REQUEST)
          .map((request) => request.body),
      ).toEqual([
        { channel: 'telegram', credential_id: takenBot.credential_id },
        { channel: 'telegram', credential_id: freeBot.credential_id },
      ]);
      mock.assertClean();
    });

    test('ach-17: the Who Can Message cell follows the saved policy: pairing, allowlist and anyone', async ({
      page,
      editMentorPage,
    }) => {
      const { channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const telegram = readyBot(m, 'telegram');
          const teams = readyBot(m, 'msteams');
          const whatsapp = readyBot(m, 'whatsapp');
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: telegram.credential_id,
            dm_policy: 'pairing',
          });
          m.seedAgentChannel(agent, {
            channel: 'msteams',
            credential_id: teams.credential_id,
            dm_policy: 'allowlist',
          });
          m.seedAgentChannel(agent, {
            channel: 'whatsapp',
            credential_id: whatsapp.credential_id,
            address: '104927311866432',
            dm_policy: 'open',
            effective_dm_policy: 'open',
          });
        },
      );

      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );
      await expect(channels.whoCell('msteams')).toHaveText(
        L.policyOptions.allowlist,
      );
      await expect(channels.whoCell('whatsapp')).toHaveText(
        L.policyOptions.open,
      );
    });

    test('ach-18: a channel saved as Anyone that now behaves as link-first says so in its row and in its form', async ({
      page,
      editMentorPage,
    }) => {
      const { channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
            dm_policy: 'open',
            effective_dm_policy: 'pairing',
          });
        },
      );

      await expect(channels.whoCell('telegram')).toContainText(
        L.policyOptions.pairing,
      );
      await expect(channels.whoCell('telegram')).toContainText(
        L.policyFallback,
      );
      await channels.configureButton('telegram').click();
      await expect(
        page.getByRole('dialog', { name: L.configureTitle(TELEGRAM_NAME) }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.policyHelp).toHaveText(L.policyFallbackRestore);
      await expect(channels.policySelect).toContainText(L.policyOptions.open);
    });

    test('ach-19: a Not Verified channel account shows the red line and reads off, and turning an off channel on opens Edit Channel Account with no PATCH', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const telegram = brokenBot(m, 'telegram');
          const teams = brokenBot(m, 'msteams');
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: telegram.credential_id,
          });
          m.seedAgentChannel(agent, {
            channel: 'msteams',
            credential_id: teams.credential_id,
            enabled: false,
          });
        },
      );

      await expect(channels.status('telegram')).toHaveText(
        L.botNotVerified(TELEGRAM_NAME),
        { timeout: 30_000 },
      );
      await expect(channels.status('telegram')).toHaveClass(/text-red-600/);
      await expect(channels.toggle('telegram')).not.toBeChecked();
      await expect(channels.status('msteams')).toHaveText(
        L.botNotVerified(TEAMS_NAME),
        { timeout: 30_000 },
      );
      await expect(channels.toggle('msteams')).not.toBeChecked();
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );

      await channels.toggle('msteams').click();
      await channels.bot.expectOpen('edit');
      await expect(channels.bot.formError).toBeVisible();
      await expect(channels.form).toHaveCount(0);
      expect(mock.requestsTo('PATCH', /\/channels\/msteams$/)).toHaveLength(0);
      await channels.bot.cancelButton.click();
      await channels.bot.expectClosed();
      await expect(channels.toggle('msteams')).not.toBeChecked();
      mock.assertClean();
    });

    async function configureTelegram(
      page: Page,
      { channels }: MockedSetup,
      tab?: 'allowed' | 'requests',
    ) {
      await channels.configureButton('telegram').click();
      await expect(
        page.getByRole('dialog', { name: L.configureTitle(TELEGRAM_NAME) }),
      ).toBeVisible({ timeout: 30_000 });
      if (tab) await channels.openTab(tab);
      return channels;
    }

    test('ach-20: Link Requests lists waiting users with Expires and Dismiss, an expired one reads Expired without them, and Dismiss removes the row', async ({
      page,
      editMentorPage,
    }) => {
      let waiting!: { pairing_id: number };
      let expired!: { pairing_id: number };
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
        });
        waiting = m.seedLinkRequest(agent, 'telegram', {
          external_id: '111111111',
          // The mock's own stamp runs ahead of the real clock, and can read
          // "in less than a minute".
          created_at: new Date(Date.now() - 300_000).toISOString(),
        });
        m.seedLinkRequest(agent, 'telegram', { external_id: '222222222' });
        expired = m.seedLinkRequest(agent, 'telegram', {
          external_id: '333333333',
          expires_at: new Date(Date.now() - 3_600_000).toISOString(),
        });
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup, 'requests');

      await expect(channels.linkRows).toHaveCount(3);
      await expect(channels.linkStatusCell(waiting.pairing_id)).toContainText(
        L.linkStatuses[0],
      );
      await expect(channels.linkStatusCell(waiting.pairing_id)).toContainText(
        'Expires ',
      );
      await expect(
        channels.linkDismissButton(waiting.pairing_id),
      ).toBeVisible();
      await expect(channels.linkStatusCell(expired.pairing_id)).toContainText(
        L.linkStatuses[3],
      );
      await expect(
        channels.linkStatusCell(expired.pairing_id),
      ).not.toContainText('Expires ');
      await expect(channels.linkDismissButton(expired.pairing_id)).toHaveCount(
        0,
      );
      await expect(channels.linkSentCell(waiting.pairing_id)).toContainText(
        'minutes ago',
      );

      const call = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          PAIRINGS_REQUEST.test(
            new URL(response.url()).pathname.replace(/\/\d+$/, ''),
          ),
      );
      await channels.linkDismissButton(waiting.pairing_id).click();
      expect((await call).status()).toBe(204);
      await expect(channels.toast(L.requestDismissed)).toBeVisible();
      await expect(channels.linkRow(waiting.pairing_id)).toHaveCount(0);
      await expect(channels.linkRows).toHaveCount(2);
      expect(mock.requestsTo('DELETE', /\/pairings\/\d+$/)).toHaveLength(1);
      mock.assertClean();
    });

    test('ach-21: dismissing a request that was already used shows that it was already used or has expired', async ({
      page,
      editMentorPage,
    }) => {
      let waiting!: { pairing_id: number };
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
        });
        waiting = m.seedLinkRequest(agent, 'telegram', {
          external_id: '111111111',
        });
        m.forceNext('DELETE', /\/pairings\/\d+$/, {
          status: 409,
          body: { detail: 'The pairing request is no longer pending.' },
        });
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup, 'requests');

      await channels.linkDismissButton(waiting.pairing_id).click();
      await expect(channels.toast(L.requestGone)).toBeVisible();
      expect(mock.requestsTo('DELETE', /\/pairings\/\d+$/)).toHaveLength(1);
    });

    test('ach-22: the status box asks for each status and shows Nothing here yet when a status has no rows', async ({
      page,
      editMentorPage,
    }) => {
      let linked!: { pairing_id: number };
      let lapsed!: { pairing_id: number };
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
        });
        linked = m.seedLinkRequest(agent, 'telegram', {
          external_id: '111111111',
          status: 'redeemed',
        });
        lapsed = m.seedLinkRequest(agent, 'telegram', {
          external_id: '222222222',
          status: 'expired',
        });
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup, 'requests');
      await expect(channels.linkStatusLabel).toBeVisible();
      await expect(channels.linkStatusLabel).toHaveText(L.linkStatusLabel);
      const statusBoxId = await channels.linkStatusSelect.getAttribute('id');
      expect(statusBoxId).toBeTruthy();
      await expect(channels.linkStatusLabel).toHaveAttribute(
        'for',
        statusBoxId!,
      );
      const labelBox = await channels.linkStatusLabel.boundingBox();
      const statusBox = await channels.linkStatusSelect.boundingBox();
      expect(labelBox).not.toBeNull();
      expect(statusBox).not.toBeNull();
      const labelMiddle = labelBox!.y + labelBox!.height / 2;
      expect(labelMiddle).toBeGreaterThan(statusBox!.y);
      expect(labelMiddle).toBeLessThan(statusBox!.y + statusBox!.height);
      expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(statusBox!.x);
      await expect(channels.linkEmpty).toBeVisible();

      await channels.chooseLinkStatus('Linked');
      await expect(
        channels.linkStatusCell(linked.pairing_id, true),
      ).toContainText('Linked');
      await channels.chooseLinkStatus('Dismissed');
      await expect(channels.linkEmpty).toHaveText(L.requestsEmptyOther);
      await channels.chooseLinkStatus('Expired');
      await expect(channels.linkStatusCell(lapsed.pairing_id)).toContainText(
        'Expired',
      );

      const asked = mock
        .requestsTo('GET', PAIRINGS_REQUEST)
        .map((request) => request.query.status);
      expect(asked).toEqual(['pending', 'redeemed', 'dismissed', 'expired']);
      mock.assertClean();
    });

    test('ach-23: there is no tab strip, Link Requests or Allowed Users while the saved policy is Anyone', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(
        page,
        editMentorPage,
        { allowAnonymous: true },
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
            dm_policy: 'open',
            effective_dm_policy: 'open',
          });
        },
      );
      const { channels } = setup;
      await configureTelegram(page, setup);

      await expect(channels.policySelect).toContainText(L.policyOptions.open);
      await expect(channels.connectionRow).toBeVisible();
      await expect(channels.tabStrip).toHaveCount(0);
      await expect(channels.linkRequests).toHaveCount(0);
      await expect(channels.allowedPeople).toHaveCount(0);
    });

    test('ach-24: Allowed Users is absent while the saved policy is link-first and is selected, with its box focused, once Only Users You Allow is saved', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
        });
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup);

      await expect(channels.tabStrip).toBeVisible();
      await expect(channels.tab('requests')).toBeVisible();
      await expect(channels.tab('allowed')).toHaveCount(0);
      await expect(channels.allowedPeople).toHaveCount(0);

      await channels.choosePolicy('allowlist');
      await expect(channels.tab('allowed')).toHaveCount(0);
      const call = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.submitButton.click();
      expect((await call).status()).toBe(200);
      await expect(channels.tab('allowed')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(channels.allowedPeople).toBeVisible();
      await expect(channels.allowedEmpty).toBeVisible();
      await expect(channels.allowedInput).toBeFocused();
      expect(
        mock
          .requestsTo('PATCH', /\/channels\/telegram$/)
          .map((request) => request.body),
      ).toEqual([{ dm_policy: 'allowlist' }]);
    });

    test('ach-30: when the server refuses Anyone on an agent whose settings read allows guests, the confirm opens instead of an error, and Cancel leaves the form as it was', async ({
      page,
      editMentorPage,
    }) => {
      const agentSettings = (agentId: string) =>
        new RegExp(`/mentors/${agentId}/settings/?(\\?|$)`);
      const mock = await mockChannelsApi(page, {});
      await mockChannelPermissions(page);
      await turnAgentChannelsOn(page);
      await editMentorPage.open();
      const { mentorId: agentId } = await getPlatformContext(page);
      await page.route(agentSettings(agentId), async (route) => {
        if (route.request().method() !== 'GET') return route.fallback();
        const response = await route.fetch();
        const body = await response.json();
        const headers = Object.fromEntries(
          Object.entries(response.headers()).filter(
            ([name]) =>
              !['content-length', 'content-encoding'].includes(
                name.toLowerCase(),
              ),
          ),
        );
        await route.fulfill({
          status: response.status(),
          headers,
          json: { ...body, allow_anonymous: true },
        });
      });
      const ready = readyBot(mock);
      mock.seedAgentChannel(agentId, {
        channel: 'telegram',
        credential_id: ready.credential_id,
      });
      const setup: MockedSetup = {
        mock,
        agentId,
        channels: editMentorPage.channels,
      };
      const { channels } = setup;
      const settingsRead = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          agentSettings(agentId).test(new URL(response.url()).pathname),
      );
      await channels.open();
      await settingsRead;
      await configureTelegram(page, setup);

      await channels.choosePolicy('open');
      const call = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.submitButton.click();
      const response = await call;
      expect(response.status()).toBe(400);
      expect(response.request().postDataJSON()).toEqual({ dm_policy: 'open' });

      await expect(channels.guestDialog).toBeVisible();
      await expect(channels.guestDialog).toContainText(
        L.guestChatConfirm(TELEGRAM_NAME),
      );
      await channels.guestCancelButton.click();
      await expect(channels.guestDialog).toHaveCount(0);
      await expect(channels.formDialog).toBeVisible();
      await expect(channels.policySelect).toContainText(L.policyOptions.open);
      await expect(channelToast(page, L.saved(TELEGRAM_NAME))).toHaveCount(0);
      expect(
        mock
          .requestsTo('PATCH', /\/channels\/telegram$/)
          .map((request) => request.body),
      ).toEqual([{ dm_policy: 'open' }]);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    test('ach-25: Allowed Users rows show how each user got on the list, naming whoever added or linked them, by username when their name cannot be read', async ({
      page,
      editMentorPage,
    }) => {
      const seeded: Record<string, { entry_id: number }> = {};
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
          dm_policy: 'allowlist',
        });
        const add = (
          key: string,
          externalId: string,
          source: 'admin' | 'pairing' | 'auto_email',
          addedBy: string | null,
        ) => {
          seeded[key] = m.seedAllowEntry(agent, 'telegram', {
            external_id: externalId,
            source,
            added_by: addedBy,
          });
        };
        add('adminNamed', '111111111', 'admin', 'alice');
        add('adminAnonymous', '222222222', 'admin', null);
        add('pairingNamed', '333333333', 'pairing', 'bob');
        add('pairingAnonymous', '444444444', 'pairing', null);
        add('email', '555555555', 'auto_email', null);
        // Only alice can be looked up: bob's lookup is refused, as the backend
        // refuses a user the viewer may not see.
        m.seedPerson({
          username: 'alice',
          name: 'Alice Martin',
          email: 'alice@example.com',
        });
      });
      const { channels } = setup;
      await configureTelegram(page, setup, 'allowed');

      await expect(channels.allowedRows).toHaveCount(5);
      const added = (key: string) =>
        channels.allowedAddedCell(seeded[key].entry_id);
      await expect(added('adminNamed')).toContainText(
        L.sourceWords.adminNamed('Alice Martin'),
      );
      await expect(added('adminAnonymous')).toContainText(L.sourceWords.admin);
      await expect(added('pairingNamed')).toContainText(
        L.sourceWords.pairingNamed('bob'),
      );
      await expect(added('pairingAnonymous')).toContainText(
        L.sourceWords.pairing,
      );
      await expect(added('email')).toContainText(L.sourceWords.auto_email);
    });

    test('ach-26: Allowed Users shows ten users a page and moves to the next page', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        const ready = readyBot(m);
        m.seedAgentChannel(agent, {
          channel: 'telegram',
          credential_id: ready.credential_id,
          dm_policy: 'allowlist',
        });
        for (let person = 1; person <= 11; person += 1) {
          m.seedAllowEntry(agent, 'telegram', {
            external_id: String(100000000 + person),
          });
        }
      });
      const { channels } = setup;
      await configureTelegram(page, setup, 'allowed');

      await expect(channels.allowedRows).toHaveCount(10);
      const pagination = channels.paginationOf(channels.allowedPeople);
      await expect(pagination).toBeVisible();
      await pagination.getByLabel('Go to next page').click();
      await expect(channels.allowedRows).toHaveCount(1);
      await expect(channels.allowedRows).toContainText('100000001');
    });

    test('ach-27: when the tab cannot load it says so and Try Again brings the table back', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(page, editMentorPage, {}, (m) => {
        m.forceNext('GET', /^\/channels$/, { status: 500 });
      });
      const { channels } = setup;

      await expect(channels.failed).toContainText(L.loadFailed, {
        timeout: 30_000,
      });
      await channels.retryButton.click();
      await expect(channels.row('telegram')).toBeVisible({ timeout: 30_000 });
      await expect(channels.failed).toHaveCount(0);
    });

    test('ach-28: a 403 on the tab reads that the admin may not manage this agent channels', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(page, editMentorPage, {}, (m) => {
        m.forceNext('GET', /^\/channels$/, {
          status: 403,
          body: { detail: 'You are not allowed to access this resource.' },
        });
      });
      const { channels } = setup;

      await expect(channels.forbidden).toHaveText(L.forbidden, {
        timeout: 30_000,
      });
      await expect(channels.rows).toHaveCount(0);
    });

    test('ach-29: when no channel is available the tab says so', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(
        page,
        editMentorPage,
        {
          catalog: LIVE_CHANNELS_CATALOG.map((entry) => ({
            ...entry,
            available: false,
          })),
        },
        () => {},
      );
      const { channels } = setup;

      await expect(channels.empty).toHaveText(L.empty, { timeout: 30_000 });
      await expect(channels.rows).toHaveCount(0);
      await expect(channels.manageBotsButton).toHaveCount(0);
    });

    test('ach-31: Manage Channel Accounts opens the Channel Accounts dialog with the organization channel accounts and no Channels for All Agents switch, and one this agent uses cannot be deleted from it', async ({
      page,
      editMentorPage,
    }) => {
      let used!: ChannelCredential;
      let spare!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          used = readyBot(m);
          spare = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: used.credential_id,
          });
        },
      );

      await channels.manageBotsButton.click();
      await expect(channels.botsDialog).toBeVisible();
      await expect(
        channels.botsDialog.getByText(L.botsDialogDescription, { exact: true }),
      ).toBeVisible();
      await expect(channels.botsDialogBanner).toContainText(L.botDefinition);
      await expect(channels.botsRow(used.credential_id)).toBeVisible();
      await expect(channels.botsRow(spare.credential_id)).toBeVisible();
      await expect(channels.botsDialogBanner.getByRole('switch')).toHaveCount(
        0,
      );
      expect(mock.requestsTo('GET', /^\/channels\/settings$/)).toHaveLength(0);

      await channels.botsDeleteButton(used.credential_id).click();
      await expect(channels.botsDeleteDialog).toBeVisible();
      await channels.botsDeleteConfirmButton.click();
      await expect(channels.botsDeleteError).toHaveText(
        L.botInUseHere(TELEGRAM_NAME),
      );
      expect(
        mock.requestsTo('DELETE', /\/channels\/credentials\/\d+$/),
      ).toHaveLength(1);
      expect(mock.bots.map((listed) => listed.credential_id)).toContain(
        used.credential_id,
      );
      mock.assertClean();
    });

    test('ach-32: an agent owner without the routing permission sees every channel, locked switches say why, there is no Manage Channel Accounts and no channel account is read', async ({
      page,
      editMentorPage,
    }) => {
      let telegramBot!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          telegramBot = readyBot(m);
          const teams = readyBot(m, 'msteams');
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: telegramBot.credential_id,
          });
          m.seedAgentChannel(agent, {
            channel: 'msteams',
            credential_id: teams.credential_id,
            enabled: false,
          });
        },
        'owner',
      );

      await expect(channels.rows).toHaveCount(
        LIVE_CHANNELS_CATALOG.filter((entry) => entry.available).length,
      );
      await expect(channels.manageBotsButton).toHaveCount(0);

      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.toggle('telegram')).toBeEnabled();
      await expect(channels.lockedLine('telegram')).toHaveCount(0);
      await expect(channels.botCell('telegram')).toHaveText(telegramBot.label);
      await expect(channels.configureButton('telegram')).toBeVisible();

      for (const channel of ['msteams', 'whatsapp'] as const) {
        await expect(channels.toggle(channel)).not.toBeChecked();
        await expect(channels.toggle(channel)).toBeDisabled();
        await expect(channels.lockedLine(channel)).toHaveText(L.lockedTurnOn);
        const reasonId = await channels.lockedLine(channel).getAttribute('id');
        expect(reasonId).toBeTruthy();
        await expect(channels.toggle(channel)).toHaveAttribute(
          'aria-describedby',
          reasonId!,
        );
      }
      await expect(channels.botCell('whatsapp')).toHaveText(L.notSetUp);

      await expect(channels.status('telegram')).toHaveCount(0);
      expect(mock.requestsTo('GET', /^\/channels\/credentials/)).toHaveLength(
        0,
      );
      mock.assertClean();
    });

    test('ach-33: an agent owner turning a connected channel off is asked first, and it then stays locked off', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
        'owner',
      );
      await expect(channels.toggle('telegram')).toBeChecked();

      await channels.toggle('telegram').click();
      const confirm = channels.turnOffDialog(TELEGRAM_NAME);
      await expect(confirm).toBeVisible();
      await expect(confirm).toContainText(L.turnOffConfirm(TELEGRAM_NAME));
      await confirm
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await expect(confirm).toBeHidden();
      await expect(channels.toggle('telegram')).toBeChecked();
      expect(mock.requestsTo('PATCH', /\/channels\/telegram$/)).toHaveLength(0);

      await channels.toggle('telegram').click();
      await expect(confirm).toBeVisible();
      const off = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.turnOffConfirmButton(TELEGRAM_NAME).click();
      expect((await off).status()).toBe(200);
      await expect(channels.toast(L.turnedOff(TELEGRAM_NAME))).toBeVisible();
      await expect(confirm).toBeHidden();

      await expect(channels.toggle('telegram')).not.toBeChecked();
      await expect(channels.toggle('telegram')).toBeDisabled();
      await expect(channels.lockedLine('telegram')).toHaveText(L.lockedTurnOn);
      expect(
        mock
          .requestsTo('PATCH', /\/channels\/telegram$/)
          .map((request) => request.body),
      ).toEqual([{ enabled: false }]);
      mock.assertClean();
    });

    test('ach-34: an agent owner has the channel account locked in the form, is not offered Anyone, and can still choose who may message', async ({
      page,
      editMentorPage,
    }) => {
      let ready!: ChannelCredential;
      const setup = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
        'owner',
      );
      const { mock, channels } = setup;
      await configureTelegram(page, setup);

      await expect(channels.botSelect).toBeDisabled();
      await expect(channels.botSelect).toContainText(ready.label);
      await expect(channels.addBotButton).toHaveCount(0);
      await expect(channels.editBotButton).toHaveCount(0);
      await expect(channels.policySelect).toBeEnabled();
      await channels.openPolicyList();
      await expect(channels.policyOption('pairing')).toBeVisible();
      await expect(channels.policyOption('allowlist')).toBeVisible();
      await expect(channels.policyOption('open')).toHaveCount(0);
      await channels.policyOption('allowlist').click();
      await expect(channels.policySelect).toContainText(
        L.policyOptions.allowlist,
      );
      await expect(channels.tab('requests')).toBeVisible();
      await expect(channels.disconnectButton).toBeVisible();

      const call = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.submitButton.click();
      expect((await call).status()).toBe(200);
      await expect(channels.tab('allowed')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(channels.allowedInput).toBeVisible();
      expect(
        mock
          .requestsTo('PATCH', /\/channels\/telegram$/)
          .map((request) => request.body),
      ).toEqual([{ dm_policy: 'allowlist' }]);
      expect(mock.requestsTo('GET', /^\/channels\/credentials/)).toHaveLength(
        0,
      );
      mock.assertClean();
    });

    test('ach-35: an agent owner disconnecting a channel is told that only an organization admin can connect it again, and the row is then locked', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
        'owner',
      );
      const { mock, channels } = setup;
      await configureTelegram(page, setup);

      await channels.disconnectButton.click();
      await expect(
        page.getByRole('dialog', { name: L.disconnectTitle(TELEGRAM_NAME) }),
      ).toBeVisible();
      await expect(channels.disconnectDialog).toContainText(
        L.disconnectConfirm(TELEGRAM_NAME),
      );
      await expect(channels.disconnectDialog).toContainText(
        L.disconnectAdminOnly,
      );

      const call = channels.waitForAgentChannelCall('DELETE', 'telegram');
      await channels.disconnectConfirmButton.click();
      expect((await call).status()).toBe(204);
      await expect(channels.toast(L.disconnected(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.formDialog).toBeHidden();

      await expect(channels.botCell('telegram')).toHaveText(L.notSetUp);
      await expect(channels.toggle('telegram')).toBeDisabled();
      await expect(channels.lockedLine('telegram')).toHaveText(L.lockedTurnOn);
      await expect(channels.configureButton('telegram')).toHaveCount(0);
      expect(mock.agentChannels).toHaveLength(0);
      mock.assertClean();
    });

    test('ach-37: saving Anyone on an agent that does not allow chat without signing in asks first, Cancel changes nothing, and Continue turns the setting on and then saves the channel', async ({
      page,
      editMentorPage,
    }) => {
      const settingsPath = (agentId: string) =>
        new RegExp(`/mentors/${agentId}/settings/?(\\?|$)`);
      const mock = await mockChannelsApi(page, {});
      await mockChannelPermissions(page);
      await turnAgentChannelsOn(page);
      await editMentorPage.open();
      const { mentorId: agentId } = await getPlatformContext(page);

      // The agent's real settings are never written: the read is answered from
      // this flag, and the save the SDK sends (PUT of the agent settings) is
      // answered here and moves the flag and the channels mock's own rule.
      let guestChatAllowed = false;
      await page.route(settingsPath(agentId), async (route) => {
        const method = route.request().method();
        if (method === 'PUT') {
          const body = route.request().postDataJSON() as {
            allow_anonymous?: boolean;
          };
          guestChatAllowed = body.allow_anonymous === true;
          mock.setAllowAnonymous(guestChatAllowed);
          await route.fulfill({ status: 200, json: body });
          return;
        }
        if (method !== 'GET') return route.fallback();
        const response = await route.fetch();
        const body = await response.json();
        const headers = Object.fromEntries(
          Object.entries(response.headers()).filter(
            ([name]) =>
              !['content-length', 'content-encoding'].includes(
                name.toLowerCase(),
              ),
          ),
        );
        await route.fulfill({
          status: response.status(),
          headers,
          json: { ...body, allow_anonymous: guestChatAllowed },
        });
      });
      const sent: { kind: string; body: unknown }[] = [];
      page.on('request', (request) => {
        const method = request.method();
        const { pathname } = new URL(request.url());
        if (method === 'PUT' && settingsPath(agentId).test(pathname)) {
          sent.push({ kind: 'settings', body: request.postDataJSON() });
        } else if (
          method === 'PATCH' &&
          AGENT_CHANNEL_REQUEST_PATH.test(pathname)
        ) {
          sent.push({ kind: 'channel', body: request.postDataJSON() });
        }
      });

      const ready = readyBot(mock);
      mock.seedAgentChannel(agentId, {
        channel: 'telegram',
        credential_id: ready.credential_id,
      });
      const setup: MockedSetup = {
        mock,
        agentId,
        channels: editMentorPage.channels,
      };
      const { channels } = setup;
      const settingsRead = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          settingsPath(agentId).test(new URL(response.url()).pathname),
      );
      await channels.open();
      await settingsRead;
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.pairing,
      );
      await configureTelegram(page, setup);

      await channels.choosePolicy('open');
      await expect(channels.policyHelp).toHaveText(L.policyHelp.open);
      await channels.submitButton.click();
      await expect(channels.guestDialog).toBeVisible();
      await expect(channels.guestDialog).toContainText(
        L.guestChatConfirm(TELEGRAM_NAME),
      );
      await expect(channels.guestConfirmButton).toHaveText(L.guestChatContinue);
      expect(sent).toEqual([]);

      await channels.guestCancelButton.click();
      await expect(channels.guestDialog).toHaveCount(0);
      await expect(channels.formDialog).toBeVisible();
      await expect(channels.policySelect).toContainText(L.policyOptions.open);
      expect(sent).toEqual([]);
      expect(guestChatAllowed).toBe(false);

      await channels.submitButton.click();
      await expect(channels.guestDialog).toBeVisible();
      const channelSave = channels.waitForAgentChannelCall('PATCH', 'telegram');
      await channels.guestConfirmButton.click();
      expect((await channelSave).status()).toBe(200);

      expect(sent).toEqual([
        { kind: 'settings', body: { allow_anonymous: true } },
        { kind: 'channel', body: { dm_policy: 'open' } },
      ]);
      await expect(channels.toast(L.saved(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.guestDialog).toHaveCount(0);
      await expect(channels.formDialog).toBeHidden();
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.open,
      );
      expect(mock.agentChannels[0].dm_policy).toBe('open');
      expect(mock.agentChannels[0].effective_dm_policy).toBe('open');
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    const LINKER: MockPerson = {
      username: 'e2e-linker',
      name: 'Omar Farooq',
      email: 'omar.farooq@example.com',
    };

    /**
     * Telegram with one waiting request and two linked ones. The first user
     * linked with their code, so the allow list carries their username; the
     * second was put on the list by an admin, and that entry names the admin,
     * not the user.
     */
    function seedLinkedPeople(m: ChannelsMock, agent: string) {
      const ready = readyBot(m);
      m.seedAgentChannel(agent, {
        channel: 'telegram',
        credential_id: ready.credential_id,
      });
      m.seedLinkRequest(agent, 'telegram', { external_id: '333333333' });
      const byPairing = m.seedLinkRequest(agent, 'telegram', {
        external_id: '111111111',
        status: 'redeemed',
      });
      const byAdmin = m.seedLinkRequest(agent, 'telegram', {
        external_id: '222222222',
        status: 'redeemed',
      });
      m.seedAllowEntry(agent, 'telegram', {
        external_id: '111111111',
        source: 'pairing',
        added_by: LINKER.username,
      });
      m.seedAllowEntry(agent, 'telegram', {
        external_id: '222222222',
        source: 'admin',
        added_by: 'e2e-someone-else',
      });
      m.seedPerson(LINKER);
      return { byPairing, byAdmin };
    }

    test('ach-38: the Linked view of Link Requests leads with a User column that names who linked, as a link and looked up only in that view, and shows a dash when the allow list has no pairing entry', async ({
      page,
      editMentorPage,
    }) => {
      let linked!: ReturnType<typeof seedLinkedPeople>;
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        linked = seedLinkedPeople(m, agent);
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup, 'requests');

      await expect(channels.linkRows).toHaveCount(1);
      await expect(
        channels.linkTable.getByRole('columnheader', {
          name: L.linkUserColumn,
          exact: true,
        }),
      ).toHaveCount(0);
      expect(mock.personLookups).toEqual([]);

      await channels.chooseLinkStatus('Linked');
      await expect(channels.linkRows).toHaveCount(2);
      // The ID's heading also holds the phone's "User", hidden here; only the
      // rendered text leaves it out.
      await expect(channels.linkTable.getByRole('columnheader')).toHaveText(
        [
          L.linkUserColumn,
          L.telegramPersonId,
          L.linkStatusLabel,
          L.linkSentColumn,
        ],
        { useInnerText: true },
      );

      const { byPairing, byAdmin } = linked;
      await expect(
        channels.linkRow(byPairing.pairing_id).getByRole('cell').first(),
      ).toHaveText(LINKER.name);
      await expect(
        channels.linkUserLink(byPairing.pairing_id, LINKER.name),
      ).toBeVisible();
      await expect(
        channels.linkIdCell(byPairing.pairing_id, true),
      ).toContainText('111111111');
      await expect(
        channels.linkStatusCell(byPairing.pairing_id, true),
      ).toContainText('Linked');

      const noUser = channels.linkUserCell(byAdmin.pairing_id);
      await expect(noUser).toHaveText(`—${L.linkUserUnknown}`);
      await expect(noUser.getByRole('button')).toHaveCount(0);
      await expect(channels.linkIdCell(byAdmin.pairing_id, true)).toContainText(
        '222222222',
      );

      expect(mock.personLookups).toEqual([LINKER.username]);
      mock.assertClean();
    });

    test('ach-39: the name of a linked user opens their profile on top of the form, and closing the profile leaves the form on Link Requests with Linked still selected', async ({
      page,
      editMentorPage,
    }) => {
      let linked!: ReturnType<typeof seedLinkedPeople>;
      const setup = await openMocked(page, editMentorPage, {}, (m, agent) => {
        linked = seedLinkedPeople(m, agent);
      });
      const { mock, channels } = setup;
      await configureTelegram(page, setup, 'requests');
      await channels.chooseLinkStatus('Linked');

      const name = channels.linkUserLink(
        linked.byPairing.pairing_id,
        LINKER.name,
      );
      await name.click();
      await expect(channels.profileDialog).toBeVisible({ timeout: 15_000 });
      await expect(channels.profileDialog).toContainText(LINKER.name);
      await expect(channels.form).toBeVisible();

      await channels.profileCloseButton.click();
      await expect(channels.profileDialog).toBeHidden();
      await expect(
        page.getByRole('dialog', {
          name: L.configureTitle(TELEGRAM_NAME),
          exact: true,
        }),
      ).toBeVisible();
      await expect(channels.tab('requests')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(channels.linkStatusSelect).toContainText('Linked');
      await expect(name).toBeVisible();

      // The profile shows the user from the lookup the row already made.
      expect(mock.personLookups).toEqual([LINKER.username]);
      mock.assertClean();
    });

    test('ach-40: Twilio SMS opens Connect with the Phone Number box and its country code line, a number refused for its format says so, and the typed number is sent', async ({
      page,
      editMentorPage,
    }) => {
      const label = L.twilioAddressLabel;
      let ready!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          ready = readyBot(m, 'twilio');
        },
      );

      await channels.toggle('twilio').click();
      await expect(
        page.getByRole('dialog', {
          name: L.connectTitle(TWILIO_NAME),
          exact: true,
        }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.botSelect).toContainText(ready.label);
      await expect(channels.addressInput).toHaveAccessibleName(
        new RegExp(`^${label}`),
      );
      await expect(channels.addressHint).toHaveText(L.twilioAddressHint);
      await expect(channels.addressInput).toHaveAccessibleDescription(
        L.twilioAddressHint,
      );

      await channels.addressInput.fill('12345');
      const refused = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await refused).status()).toBe(400);
      await expect(channels.addressError).toHaveText(
        L.addressRefusedFormat(label),
      );
      await expect(channels.addressHint).toHaveCount(0);

      await channels.addressInput.fill('+14155550123');
      const call = channels.waitForAgentChannelCall('POST');
      await channels.submitButton.click();
      expect((await call).status()).toBe(201);
      expect(
        mock
          .requestsTo('POST', AGENT_CHANNELS_REQUEST)
          .map((request) => request.body),
      ).toEqual([
        {
          channel: 'twilio',
          credential_id: ready.credential_id,
          address: '12345',
        },
        {
          channel: 'twilio',
          credential_id: ready.credential_id,
          address: '+14155550123',
        },
      ]);
      await expect(channels.toast(L.turnedOn(TWILIO_NAME))).toBeVisible();
      await expect(channels.formDialog).toBeHidden();
      await expect(channels.toggle('twilio')).toBeChecked();
      mock.assertClean();
    });

    test('ach-41: Slack connects in the same click, and its Configure form has no address box', async ({
      page,
      editMentorPage,
    }) => {
      let ready!: ChannelCredential;
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m) => {
          ready = readyBot(m, 'slack');
        },
      );

      const call = channels.waitForAgentChannelCall('POST');
      await channels.toggle('slack').click();
      expect((await call).status()).toBe(201);
      expect(
        mock
          .requestsTo('POST', AGENT_CHANNELS_REQUEST)
          .map((request) => request.body),
      ).toEqual([{ channel: 'slack', credential_id: ready.credential_id }]);
      await expect(channels.toast(L.turnedOn(SLACK_NAME))).toBeVisible();
      await expect(channels.toggle('slack')).toBeChecked();
      await expect(channels.botCell('slack')).toHaveText(ready.label);

      await channels.configureButton('slack').click();
      await expect(
        page.getByRole('dialog', {
          name: L.configureTitle(SLACK_NAME),
          exact: true,
        }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(channels.botSelect).toContainText(ready.label);
      await expect(channels.addressInput).toHaveCount(0);
      await channels.cancelButton.click();
      await expect(channels.formDialog).toBeHidden();
      mock.assertClean();
    });

    test('ach-42: Slack Allowed Users asks for the workspace ID and member ID, refuses a member ID alone, and lists a lower-case pair in capitals', async ({
      page,
      editMentorPage,
    }) => {
      const pair = 'T0123ABCD:U0123ABCD';
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m, 'slack');
          m.seedAgentChannel(agent, {
            channel: 'slack',
            credential_id: ready.credential_id,
            dm_policy: 'allowlist',
          });
        },
      );
      await channels.configureButton('slack').click();
      await expect(
        page.getByRole('dialog', {
          name: L.configureTitle(SLACK_NAME),
          exact: true,
        }),
      ).toBeVisible({ timeout: 30_000 });
      await channels.openTab('allowed');
      await expect(channels.allowedInput).toHaveAccessibleName(L.slackPersonId);
      await expect(channels.allowedInput).toHaveAccessibleDescription(
        L.slackHint,
      );

      const addCall = () =>
        page.waitForResponse(
          (response) =>
            response.request().method() === 'POST' &&
            /\/channels\/slack\/allow-entries$/.test(
              new URL(response.url()).pathname,
            ),
        );
      await channels.allowedInput.fill('U0123ABCD');
      const refused = addCall();
      await channels.allowedAddButton.click();
      expect((await refused).status()).toBe(400);
      await expect(channels.allowedError).toHaveText(L.slackInvalid);

      await channels.allowedInput.fill(pair.toLowerCase());
      const added = addCall();
      await channels.allowedAddButton.click();
      expect((await added).status()).toBe(201);
      await expect(channels.toast(L.personAdded(pair))).toBeVisible();
      await expect(channels.allowedRows).toHaveCount(1);
      await expect(channels.allowedRows).toContainText(pair);
      expect(
        mock
          .requestsTo('POST', /\/channels\/slack\/allow-entries$/)
          .map((request) => request.body),
      ).toEqual([
        { external_id: 'U0123ABCD' },
        { external_id: pair.toLowerCase() },
      ]);
      expect(mock.allowEntries.map((entry) => entry.external_id)).toEqual([
        pair,
      ]);
      mock.assertClean();
    });

    test('ach-43: All Channels in the description turns every channel of the agent off and on with no question, graying out the table while off', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, agentId, channels } = await prepareMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
      );
      const settings = await mockAgentSettings(page, agentId, mock, {
        disableChannels: false,
      });
      await channels.open();
      await expect.poll(settings.reads, { timeout: 30_000 }).toBeGreaterThan(0);

      const table = channels.root.getByRole('table', {
        name: L.heading,
        exact: true,
      });
      await expect(channels.allChannelsSwitch).toBeChecked({ timeout: 30_000 });
      await expect(channels.allChannelsNote).toHaveCount(0);
      await expect(channels.description).toHaveText(L.capabilityDescription);
      await expect(channels.gatedContent).toHaveAttribute(
        'data-enabled',
        'true',
      );
      await expect(table).toBeVisible();
      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.notAnsweringLine('telegram')).toHaveCount(0);
      await expect(channels.widerSwitchNotice).toHaveCount(0);

      await channels.allChannelsSwitch.click();
      await expect(channels.toast(L.allChannelsTurnedOff)).toBeVisible({
        timeout: 30_000,
      });
      await expect(page.getByRole('dialog', { name: /^Turn Off/ })).toHaveCount(
        0,
      );
      expect(settings.sent).toEqual([{ disable_channels: true }]);
      await expect(channels.allChannelsSwitch).not.toBeChecked();
      await expect(channels.allChannelsNote).toBeVisible();
      await expect(channels.description).toHaveText(
        `${L.capabilityDescription} ${L.allChannelsOffNote}`,
      );
      await expect(channels.gatedContent).toHaveAttribute(
        'data-enabled',
        'false',
      );
      await expect(channels.gatedContent).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      await expect(table).toHaveCount(0);
      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.notAnsweringLine('telegram')).toHaveCount(0);
      await expect(channels.widerSwitchNotice).toHaveCount(0);
      expect(mock.requestsTo('PATCH', AGENT_CHANNEL_REQUEST_PATH)).toHaveLength(
        0,
      );

      await channels.allChannelsSwitch.click();
      await expect(channels.toast(L.allChannelsTurnedOn)).toBeVisible({
        timeout: 30_000,
      });
      expect(settings.sent).toEqual([
        { disable_channels: true },
        { disable_channels: false },
      ]);
      await expect(channels.allChannelsSwitch).toBeChecked();
      await expect(channels.allChannelsNote).toHaveCount(0);
      await expect(channels.gatedContent).toHaveAttribute(
        'data-enabled',
        'true',
      );
      await expect(table).toBeVisible();
      await expect(channels.notAnsweringLine('telegram')).toHaveCount(0);
      mock.assertClean();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    test('ach-44: with channels off for the organization the tab says so once above the table, and an on channel says it is not answering', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, channels } = await openMocked(
        page,
        editMentorPage,
        { organizationChannels: false },
        (m, agent) => {
          const telegram = readyBot(m);
          const teams = readyBot(m, 'msteams');
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: telegram.credential_id,
          });
          m.seedAgentChannel(agent, {
            channel: 'msteams',
            credential_id: teams.credential_id,
            enabled: false,
          });
        },
      );

      await expect(channels.widerSwitchNotice).toHaveText(
        L.organizationChannelsOff,
        { timeout: 30_000 },
      );
      await expect(channels.widerSwitchNotice).toHaveCount(1);
      const [noticeBox, tableBox] = await Promise.all([
        channels.widerSwitchNotice.boundingBox(),
        channels.table.boundingBox(),
      ]);
      expect(tableBox!.y).toBeGreaterThan(noticeBox!.y);
      await expect(channels.toggle('telegram')).toBeChecked();
      await expect(channels.notAnsweringLine('telegram')).toHaveText(
        L.notAnswering.tenant_off,
      );
      await expect(channels.toggle('msteams')).not.toBeChecked();
      await expect(channels.notAnsweringLine('msteams')).toHaveCount(0);
      mock.assertClean();
    });

    test('ach-45: with channels off on the platform the tab says so, and an on channel says it is not answering', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, channels } = await prepareMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
          });
        },
      );
      mock.setPlatformChannelsOff(true);
      await channels.open();

      await expect(channels.widerSwitchNotice).toHaveText(
        L.platformChannelsOff,
        { timeout: 30_000 },
      );
      await expect(channels.notAnsweringLine('telegram')).toHaveText(
        L.notAnswering.instance_off,
      );
      mock.assertClean();
    });

    test('ach-46: All Channels is locked, saying why, for a user who may read it but not change it', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, agentId, channels } = await prepareMocked(
        page,
        editMentorPage,
        {},
      );
      const settings = await mockAgentSettings(page, agentId, mock, {
        disableChannels: null,
        fieldPermission: { read: true, write: false },
      });
      await channels.open();
      await expect.poll(settings.reads, { timeout: 30_000 }).toBeGreaterThan(0);

      await expect(channels.allChannelsSwitch).toBeChecked({ timeout: 30_000 });
      await expect(channels.allChannelsSwitch).toBeDisabled();
      await expect(channels.allChannelsLockedReason).toBeVisible();
      await expect(channels.allChannelsLockedReason).toHaveText(
        L.changeForbidden,
      );
      await expect(channels.allChannelsSwitch).toHaveAccessibleDescription(
        L.changeForbidden,
      );
      await expect(channels.gatedContent).toHaveAttribute(
        'data-enabled',
        'true',
      );
      expect(settings.sent).toEqual([]);
      mock.assertClean();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    test('ach-47: a saved Anyone that fell back offers to allow it again, and Save asks, turns guest chat on and reads the channel back without saving it', async ({
      page,
      editMentorPage,
    }) => {
      const setup = await prepareMocked(
        page,
        editMentorPage,
        {},
        (m, agent) => {
          const ready = readyBot(m);
          m.seedAgentChannel(agent, {
            channel: 'telegram',
            credential_id: ready.credential_id,
            dm_policy: 'open',
            effective_dm_policy: 'pairing',
          });
        },
      );
      const { mock, agentId, channels } = setup;
      const settings = await mockAgentSettings(page, agentId, mock, {
        disableChannels: false,
        allowAnonymous: false,
      });
      await channels.open();
      await expect.poll(settings.reads, { timeout: 30_000 }).toBeGreaterThan(0);

      await expect(channels.whoCell('telegram')).toContainText(
        L.policyFallback,
        { timeout: 30_000 },
      );
      await configureTelegram(page, setup);
      await expect(channels.policySelect).toContainText(L.policyOptions.open);
      await expect(channels.policyHelp).toHaveText(L.policyFallbackRestore);
      await expect(channels.submitButton).toBeEnabled();

      await channels.submitButton.click();
      await expect(channels.guestDialog).toBeVisible();
      expect(settings.sent).toEqual([]);
      const readBack = channels.waitForAgentChannelCall('GET', 'telegram');
      await channels.guestConfirmButton.click();
      expect((await readBack).status()).toBe(200);

      await expect(channels.toast(L.saved(TELEGRAM_NAME))).toBeVisible();
      await expect(channels.formDialog).toBeHidden();
      expect(settings.sent).toEqual([{ allow_anonymous: true }]);
      expect(mock.requestsTo('PATCH', /\/channels\/telegram$/)).toHaveLength(0);
      await expect(channels.whoCell('telegram')).toHaveText(
        L.policyOptions.open,
      );
      mock.assertClean();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });

    test('ach-48: a user who may not read All Channels gets no switch, the plain description box instead, and a usable table', async ({
      page,
      editMentorPage,
    }) => {
      const { mock, agentId, channels } = await prepareMocked(
        page,
        editMentorPage,
        {},
      );
      const settings = await mockAgentSettings(page, agentId, mock, {
        disableChannels: null,
        fieldPermission: { read: false, write: false },
      });
      await channels.open();
      await expect.poll(settings.reads, { timeout: 30_000 }).toBeGreaterThan(0);

      await expect(channels.infoBox).toHaveText(L.banner, { timeout: 30_000 });
      await expect(
        channels.root.getByRole('switch', {
          name: L.allChannels,
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        channels.root.getByRole('table', { name: L.heading, exact: true }),
      ).toBeVisible();
      mock.assertClean();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });
  });

  test.describe('non-admin', () => {
    test.setTimeout(240_000);

    test('ach-08: with the flag on, a non-admin without the channels grant has no Channels tab, and a link to it opens Edit Agent without it', async ({
      nonadminPage,
      nonadminEditMentorPage,
    }) => {
      await navigateToMentorApp(nonadminPage);
      await mockChannelPermissions(nonadminPage, NO_CHANNEL_GRANTS);
      await turnAgentChannelsOn(nonadminPage);
      const { dialog } = nonadminEditMentorPage;

      const base = new URL(nonadminPage.url());
      const modal = encodeURIComponent(
        JSON.stringify([{ name: 'edit_mentor', tab: 'channels' }]),
      );
      await nonadminPage.goto(`${base.origin}${base.pathname}?modal=${modal}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(dialog).toBeVisible({ timeout: 120_000 });
      // The tab list replaces the spinner once the agent's settings and this
      // person's permissions are in, and it is there even with no tab in it.
      await expect(
        dialog.getByRole('tablist', {
          name: 'Agent settings tabs',
          exact: true,
        }),
      ).toBeAttached({ timeout: 90_000 });

      // Every tab a person may open keeps a panel in the dialog, whichever
      // category is showing, so a missing panel means no Channels tab at all.
      await expect(dialog.locator('#panel-channels')).toHaveCount(0);
      await expect(dialog.getByTestId('agent-channels-tab')).toHaveCount(0);
      // Only someone who may open Settings has that tab to land on.
      const settingsPanel = dialog.locator('#panel-settings');
      if ((await settingsPanel.count()) > 0) {
        await expect(settingsPanel).toHaveAttribute('data-state', 'active');
      }
    });

    test('ach-36: a non-admin who owns the agent is let in through the channels grant, sees the table with locked off switches and no Manage Channel Accounts', async ({
      nonadminPage,
      nonadminEditMentorPage,
    }) => {
      await navigateToMentorApp(nonadminPage);
      const mock = await mockChannelsApi(nonadminPage, {});
      await mockChannelPermissions(nonadminPage, OWNER_CHANNEL_GRANTS);
      await enableAgentChannels(nonadminPage);
      await forceRbacOn(nonadminPage);
      const { dialog, channels } = {
        dialog: nonadminEditMentorPage.dialog,
        channels: nonadminEditMentorPage.channels,
      };

      const base = new URL(nonadminPage.url());
      const modal = encodeURIComponent(
        JSON.stringify([{ name: 'edit_mentor', tab: 'channels' }]),
      );
      await nonadminPage.goto(`${base.origin}${base.pathname}?modal=${modal}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(dialog).toBeVisible({ timeout: 120_000 });
      await expect(
        dialog.getByRole('tablist', {
          name: 'Agent settings tabs',
          exact: true,
        }),
      ).toBeAttached({ timeout: 90_000 });

      await nonadminEditMentorPage.activateCategoryOf('Channels');
      await expect(
        dialog
          .getByRole('tab', { name: 'Channels', exact: true })
          .and(dialog.locator('[aria-controls^="panel-"]:visible')),
      ).toBeVisible({ timeout: 30_000 });
      await channels.open();

      await expect(channels.rows).toHaveCount(
        LIVE_CHANNELS_CATALOG.filter((entry) => entry.available).length,
        { timeout: 30_000 },
      );
      await expect(channels.manageBotsButton).toHaveCount(0);
      for (const entry of LIVE_CHANNELS_CATALOG.filter((c) => c.available)) {
        await expect(channels.toggle(entry.channel)).not.toBeChecked();
        await expect(channels.toggle(entry.channel)).toBeDisabled();
        await expect(channels.lockedLine(entry.channel)).toHaveText(
          L.lockedTurnOn,
        );
      }
      mock.assertClean();
    });
  });
});
