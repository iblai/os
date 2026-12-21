/**
 * Journey 125: Organization Channel Accounts
 *
 * A channel account is the chat app account (Microsoft Teams, Telegram,
 * WhatsApp, Slack, Twilio SMS) users message to reach an agent. Admins manage
 * them in Organization settings > Integrations > Channels (SDK `ChannelsTab`, with the
 * shared `ChannelBotDialog`). The screen exists only while
 * `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS` is on, which the app as served leaves
 * off, so every test turns it on (or off) for its own page.
 *
 * REAL backend (staging; no provider credentials exist, so a channel account
 * saved from made-up values is always "Not Verified"):
 *   chb-01  Flag on: the rail lists Channels right after Network; description, banner and Add Channel Account
 *   chb-02  Flag off: no Channels entry
 *   chb-03  Add Channel Account (Telegram): the Channel box comes from the catalog
 *           the page received, the steps are ours for Telegram's fields, Save
 *           posts {channel, label, value} with the
 *           iblai-org header, the channel account is kept Not Verified as
 *           "Edit Channel Account" with a reason
 *   chb-04  Blank name / blank field / pattern mismatch / pasted masked value each
 *           show their sentence under the field and send no request
 *   chb-05  Rename a Not Verified channel account: the PATCH is exactly {label, value: {}}, with
 *           iblai-org, no unmask read; it stays Not Verified with its reason
 *   chb-06  A second channel account with the same name on the same channel is refused under Name
 *   chb-07  Delete: confirmation, DELETE answers 204 with iblai-org, the row goes, toast
 *   chb-19  Add Channel Account (Microsoft Teams): the fields the catalog lists, POST body,
 *           kept Not Verified as "Edit Channel Account" with a reason
 *   chb-20  Add Channel Account (WhatsApp): our steps for the fields the catalog lists,
 *           and the Edit Channel Account form shows Copy to WhatsApp with the
 *           webhook URL the POST returned
 *   chb-23  Add Channel Account (Slack): offered, the catalog's fields match our
 *           steps, POST body, kept Not Verified with a reason, the Webhook URL
 *           in Edit Channel Account, then deleted
 *   chb-24  The same for Twilio SMS
 *
 * MOCKED dataset (`channels-mock`; every "Verified" state needs it):
 *   chb-08  Channel logo and status words per row, and pagination past ten
 *           channel accounts (mocked)
 *   chb-09  Empty state (mocked)
 *   chb-10  The list fails, then recovers through Try Again (mocked)
 *   chb-11  A refused list shows only the permission sentence (mocked)
 *   chb-12  The catalog drives the form: available channels only, optional
 *           fields under Advanced, system-managed fields get no input (mocked)
 *   chb-13  WhatsApp saved Verified turns into One More Step: Webhook URL as
 *           returned, verify token copied through ?unmask=true (mocked)
 *   chb-14  Save a Verified channel account: unchanged the PATCH is {value: {}},
 *           renamed it is {label, value: {}}, so it is checked again (mocked)
 *   chb-15  Edit a Verified channel account, one field: the PATCH is that field alone (mocked)
 *   chb-16  Unmask refused: Copy for hidden values goes, one permission sentence (mocked)
 *   chb-17  Delete refused with 409: "still using this channel account" inside the dialog (mocked)
 *   chb-18  A non-admin has no Channels entry with the flag on
 *   chb-21  Eye of a saved secret reads ?unmask=true once and shows the value;
 *           a refused read removes the eye with one permission sentence (mocked)
 *   chb-22  Telegram's token box is named Access Token, the steps are ours, and
 *           "Bot Token" appears nowhere in the form (mocked)
 *   chb-25  Channels for All Agents (#3143): on, its switch in the blue banner
 *           at the right of the banner's sentence; turning it off asks first
 *           (Cancel sends nothing), then PATCHes {enabled: false} with
 *           iblai-org and adds its sentence after the banner's; turning it on
 *           sends {enabled: true} without asking (mocked)
 *   chb-26  A user the setting answers 403 sees no switch in the banner, and
 *           the rest of the page as usual (mocked)
 *
 * Tests share the organization with other workers and browsers: each creates
 * its own stamped channel account, finds its row by walking the pages, and
 * removes it in `afterEach` through the API.
 */
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import {
  channelToast,
  orgKey,
  turnAgentChannelsOff,
  turnAgentChannelsOn,
} from '../utils/agent-channels-flag';
import {
  channelStamp,
  cleanupChannelBot,
  createChannelBot,
  findChannelBotByLabel,
  madeUpChannelValues,
  resolveChannelsApiContext,
  type ChannelCatalogEntry,
  type ChannelCredential,
  type ChannelId,
} from '../utils/channels-api';
import { mockChannelsApi, mockedLogoUrl } from '../utils/channels-mock';
import {
  CHANNEL_BOTS_LABELS,
  type ChannelBotsPage,
} from '../page-objects/channel-bots.page';
import {
  CHANNEL_BOT_LABELS,
  CHANNEL_STEP_FIELDS,
  stepFieldKinds,
} from '../page-objects/channel-bot.dialog';
import { readPlatformName } from '../page-objects/virtual-machine-admin.page';

const CREDENTIALS_URL_PATH = /\/v1\/channels\/credentials$/;
// The mock matches paths after /v1.
const CREDENTIALS_PATH = /^\/channels\/credentials$/;
const SETTINGS_PATH = /^\/channels\/settings$/;
const CREDENTIAL_PATH = /^\/channels\/credentials\/\d+$/;
const CATALOG_PATH = /\/v1\/channels$/;
const MASKED_SENTENCE =
  'This looks like a hidden copy of the value (it contains ***). Paste the full value.';
const ACCESS_TOKEN = CHANNEL_BOT_LABELS.fieldLabels.botToken;

function pathOf(url: string): string {
  return new URL(url).pathname;
}

function waitForCatalog(page: import('@playwright/test').Page) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      CATALOG_PATH.test(pathOf(response.url())),
  );
}

async function expectBotSavedNotVerified(
  page: import('@playwright/test').Page,
  saved: import('@playwright/test').Response,
  expected: {
    channel: ChannelId;
    label: string;
    value: Record<string, string>;
  },
): Promise<ChannelCredential> {
  expect(saved.status()).toBe(201);
  const request = saved.request();
  const context = await resolveChannelsApiContext(page);
  expect(request.headers()['iblai-org']).toBe(context?.tenantKey);
  expect(request.postDataJSON()).toEqual(expected);
  const created = (await saved.json()) as ChannelCredential;
  expect(created.verified).toBe(false);
  return created;
}

test.describe('Journey 125: Organization Channel Accounts', () => {
  test.describe('real backend', () => {
    const labels = new Set<string>();
    test.setTimeout(240_000);

    test.beforeEach(async ({ page }) => {
      labels.clear();
      await navigateToMentorApp(page);
      await turnAgentChannelsOn(page);
    });

    test.afterEach(async ({ page }) => {
      for (const label of labels) {
        try {
          for (
            let bot = await findChannelBotByLabel(page, label);
            bot;
            bot = await findChannelBotByLabel(page, label)
          ) {
            await cleanupChannelBot(page, bot.credential_id);
          }
        } catch (error) {
          console.warn(`[journey 125] could not clean up "${label}": ${error}`);
        }
      }
    });

    async function makeBot(page: import('@playwright/test').Page): Promise<{
      bot: ChannelCredential;
      values: Record<string, string>;
    }> {
      const label = channelStamp('Bot');
      labels.add(label);
      const values = madeUpChannelValues('telegram');
      const bot = await createChannelBot(page, {
        channel: 'telegram',
        label,
        value: values,
      });
      return { bot, values };
    }

    test('chb-01 admin sees Channels right after Network in Integrations, with its description, the banner and Add Channel Account', async ({
      channelBotsPage,
    }) => {
      await channelBotsPage.open();

      // The API entry waits for the mentor permissions, so read the rail until
      // the three entries this checkpoint is about are in place.
      await expect
        .poll(
          async () => {
            const entries = await channelBotsPage.rail
              .getByRole('button')
              .allInnerTexts();
            const network = entries.indexOf('Network');
            return network < 0
              ? []
              : entries.slice(Math.max(0, network - 1), network + 2);
          },
          { timeout: 30_000 },
        )
        .toEqual(['Secrets', 'Network', 'Channels']);

      await expect(channelBotsPage.description).toBeVisible();
      await expect(channelBotsPage.banner).toBeVisible();
      await expect(channelBotsPage.addBotButton).toHaveText(
        CHANNEL_BOTS_LABELS.addBot,
      );
    });

    test('chb-03 admin adds a Telegram account from the catalog and it is kept Not Verified', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const label = channelStamp('Bot');
      labels.add(label);
      const values = madeUpChannelValues('telegram');
      const catalogResponse = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          pathOf(response.url()).endsWith('/v1/channels'),
      );

      await channelBotsPage.open();
      const catalog = (await (await catalogResponse).json()) as {
        results: ChannelCatalogEntry[];
      };
      const available = catalog.results.filter((entry) => entry.available);
      const telegram = available.find((entry) => entry.channel === 'telegram');
      expect(telegram, 'the catalog offers Telegram').toBeDefined();

      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.channelSelect.click();
      await expect(page.getByRole('listbox').getByRole('option')).toHaveText(
        available.map((entry) => entry.name),
      );
      await page
        .getByRole('listbox')
        .getByRole('option', { name: 'Telegram', exact: true })
        .click();

      expect(
        stepFieldKinds(telegram!.credential_schema),
        'the catalog asks for the fields our Telegram steps were written for',
      ).toEqual(CHANNEL_STEP_FIELDS.telegram);
      await expect(bot.steps.getByRole('listitem')).toHaveText(
        CHANNEL_BOT_LABELS.setupSteps.telegram,
      );

      await bot.nameInput.fill(label);
      await bot.fillField('botToken', values.botToken);
      const saved = await bot.saveAndWait('POST');
      expect(saved.status()).toBe(201);

      const request = saved.request();
      const context = await resolveChannelsApiContext(page);
      expect(request.headers()['iblai-org']).toBe(context?.tenantKey);
      expect(request.postDataJSON()).toEqual({
        channel: 'telegram',
        label,
        value: { botToken: values.botToken },
      });
      const created = (await saved.json()) as ChannelCredential;
      expect(created.verified).toBe(false);
      expect(created.webhook_url).toContain('/v1/webhooks/channels/');

      await bot.expectOpen('edit');
      await expect(bot.formError).toHaveText(
        CHANNEL_BOT_LABELS.telegramNotVerified,
      );
      await bot.cancelButton.click();
      await bot.expectClosed();

      await channelBotsPage.findRow(label);
      await expect(channelBotsPage.status(created.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
      await expect(channelBotsPage.row(created.credential_id)).toBeVisible();
    });

    test('chb-04 admin gets a sentence under the field and no request for a bad form', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const posts: string[] = [];
      page.on('request', (request) => {
        if (
          request.method() === 'POST' &&
          CREDENTIALS_URL_PATH.test(pathOf(request.url()))
        ) {
          posts.push(request.url());
        }
      });

      await channelBotsPage.open();
      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');

      await bot.saveButton.click();
      await expect(bot.channelSelect).toHaveAccessibleDescription(
        CHANNEL_BOT_LABELS.fieldErrors.channel,
      );
      await expect(bot.nameInput).toHaveAccessibleDescription(
        CHANNEL_BOT_LABELS.fieldErrors.name,
      );

      await bot.chooseChannel('Telegram');
      await bot.saveButton.click();
      await expect(bot.nameInput).toHaveAccessibleDescription(
        CHANNEL_BOT_LABELS.fieldErrors.name,
      );
      await expect(bot.field('botToken')).toHaveAccessibleDescription(
        CHANNEL_BOT_LABELS.fieldErrors.required(ACCESS_TOKEN),
      );

      const stampedName = channelStamp('Bot');
      labels.add(stampedName);
      await bot.nameInput.fill(stampedName);
      await bot.fillField('botToken', 'not-a-token');
      await bot.saveButton.click();
      await expect(bot.field('botToken')).toHaveAccessibleDescription(
        CHANNEL_BOT_LABELS.fieldErrors.patternFor['telegram.botToken'],
      );
      await expect(bot.nameInput).not.toHaveAccessibleDescription(/.+/);

      await bot.fillField('botToken', '123456:ABCDEFGHIJKLMNOPQRST***');
      await bot.saveButton.click();
      await expect(bot.field('botToken')).toHaveAccessibleDescription(
        MASKED_SENTENCE,
      );

      expect(posts).toEqual([]);
      await bot.cancelButton.click();
      await bot.expectClosed();
    });

    test('chb-05 admin renames a Not Verified channel account and only the name and an empty value are sent', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const { bot: existing } = await makeBot(page);
      const renamed = channelStamp('Renamed');
      labels.add(renamed);
      const unmaskReads: string[] = [];
      page.on('request', (request) => {
        if (
          request.method() === 'GET' &&
          new URL(request.url()).searchParams.get('unmask') === 'true'
        ) {
          unmaskReads.push(request.url());
        }
      });

      await channelBotsPage.open();
      await channelBotsPage.findRow(existing.label);
      await channelBotsPage.editButton(existing.credential_id).click();
      await bot.expectOpen('edit');
      await expect(bot.nameInput).toHaveValue(existing.label);
      await expect(bot.field('botToken')).toBeVisible();
      await expect(bot.field('botToken')).toHaveValue('');
      expect(existing.value.botToken).toContain('***');
      await expect(bot.field('botToken')).toHaveAttribute(
        'placeholder',
        existing.value.botToken,
      );

      await bot.nameInput.fill(renamed);
      const saved = await bot.saveAndWait('PATCH');
      expect(saved.status()).toBe(200);

      const request = saved.request();
      const context = await resolveChannelsApiContext(page);
      expect(request.headers()['iblai-org']).toBe(context?.tenantKey);
      expect(request.postDataJSON()).toEqual({ label: renamed, value: {} });
      expect(unmaskReads).toEqual([]);

      const renamedBot = (await saved.json()) as ChannelCredential;
      expect(renamedBot.verified).toBe(false);
      await bot.expectOpen('edit');
      await expect(bot.formError).toHaveText(
        CHANNEL_BOT_LABELS.telegramNotVerified,
      );
      await bot.cancelButton.click();
      await bot.expectClosed();
      await expect(channelBotsPage.row(existing.credential_id)).toContainText(
        renamed,
      );
      await expect(channelBotsPage.status(existing.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
    });

    test('chb-06 admin cannot add a second channel account with the same name on the same channel', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const { bot: existing } = await makeBot(page);

      await channelBotsPage.open();
      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel('Telegram');
      await bot.nameInput.fill(existing.label);
      await bot.fillField('botToken', madeUpChannelValues('telegram').botToken);
      const saved = await bot.saveAndWait('POST');
      expect(saved.status()).toBe(400);

      await expect(bot.nameInput).toHaveAccessibleDescription(
        'Another Telegram account in your organization already has this name. Choose a different one.',
      );
      await bot.expectOpen('add');
      await bot.cancelButton.click();
      await bot.expectClosed();
    });

    test('chb-07 admin deletes a channel account after confirming and the row goes', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot: existing } = await makeBot(page);

      await channelBotsPage.open();
      await channelBotsPage.findRow(existing.label);
      await channelBotsPage.deleteButton(existing.credential_id).click();
      await expect(channelBotsPage.deleteDialog).toBeVisible();
      await expect(channelBotsPage.deleteDialog).toContainText(
        `Delete ${existing.label}? Agents can no longer use it to chat on Telegram.`,
      );

      const deleted = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          pathOf(response.url()).endsWith(
            `/v1/channels/credentials/${existing.credential_id}`,
          ),
      );
      await channelBotsPage.deleteConfirmButton.click();
      const response = await deleted;
      expect(response.status()).toBe(204);
      const context = await resolveChannelsApiContext(page);
      expect(response.request().headers()['iblai-org']).toBe(
        context?.tenantKey,
      );

      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.deletedToast(existing.label)),
      ).toBeVisible();
      await expect(channelBotsPage.deleteDialog).toBeHidden();
      await expect(channelBotsPage.row(existing.credential_id)).toHaveCount(0);
    });

    test('chb-19 admin adds a Microsoft Teams account with the fields the catalog lists and it is kept Not Verified', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const label = channelStamp('Bot');
      labels.add(label);
      const values = madeUpChannelValues('msteams');
      const catalogResponse = waitForCatalog(page);

      await channelBotsPage.open();
      const catalog = (await (await catalogResponse).json()) as {
        results: ChannelCatalogEntry[];
      };
      const teams = catalog.results.find(
        (entry) => entry.channel === 'msteams' && entry.available,
      );
      expect(teams, 'the catalog offers Microsoft Teams').toBeDefined();
      const schemaEntries = Object.entries(teams!.credential_schema).filter(
        ([, meta]) => !meta.system_managed,
      );

      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel('Microsoft Teams');
      expect(
        stepFieldKinds(teams!.credential_schema),
        'the catalog asks for the fields our Teams steps were written for',
      ).toEqual(CHANNEL_STEP_FIELDS.msteams);
      await expect(bot.steps.getByRole('listitem')).toHaveText(
        CHANNEL_BOT_LABELS.setupSteps.msteams,
      );
      if (schemaEntries.some(([, meta]) => meta.optional)) {
        await bot.advanced.click();
      }
      await expect
        .poll(() => bot.shownFieldKeys())
        .toEqual(schemaEntries.map(([key]) => key).sort());

      await bot.nameInput.fill(label);
      for (const [key] of schemaEntries.filter(([, meta]) => !meta.optional)) {
        await bot.fillField(key, values[key]);
      }
      const saved = await bot.saveAndWait('POST');
      const created = await expectBotSavedNotVerified(page, saved, {
        channel: 'msteams',
        label,
        value: values,
      });

      await bot.expectOpen('edit');
      await expect(bot.formError).toHaveText(
        CHANNEL_BOT_LABELS.notVerifiedFor('Microsoft Teams'),
      );
      await bot.cancelButton.click();
      await bot.expectClosed();

      const row = await channelBotsPage.findRow(label);
      await expect(channelBotsPage.status(created.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
      await expect(row).toContainText('Microsoft Teams');
      await expect(channelBotsPage.row(created.credential_id)).toBeVisible();
    });

    test('chb-20 admin adds a WhatsApp account with our steps and its Edit Channel Account form shows the webhook URL the save returned', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const label = channelStamp('Bot');
      labels.add(label);
      const values = madeUpChannelValues('whatsapp');
      const catalogResponse = waitForCatalog(page);

      await channelBotsPage.open();
      const catalog = (await (await catalogResponse).json()) as {
        results: ChannelCatalogEntry[];
      };
      const whatsapp = catalog.results.find(
        (entry) => entry.channel === 'whatsapp' && entry.available,
      );
      expect(whatsapp, 'the catalog offers WhatsApp').toBeDefined();
      expect(
        stepFieldKinds(whatsapp!.credential_schema),
        'the catalog asks for the fields our WhatsApp steps were written for',
      ).toEqual(CHANNEL_STEP_FIELDS.whatsapp);

      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel('WhatsApp');
      await expect(bot.steps.getByRole('listitem')).toHaveText(
        CHANNEL_BOT_LABELS.setupSteps.whatsapp,
      );
      await bot.nameInput.fill(label);
      await bot.fillField('businessAccountId', values.businessAccountId);
      await bot.fillField('accessToken', values.accessToken);
      await bot.fillField('appSecret', values.appSecret);
      const saved = await bot.saveAndWait('POST');
      const created = await expectBotSavedNotVerified(page, saved, {
        channel: 'whatsapp',
        label,
        value: values,
      });
      expect(created.webhook_url).toContain('/v1/webhooks/channels/');

      await bot.expectOpen('edit');
      const group = bot.copyGroup('WhatsApp');
      await expect(group).toBeVisible();
      await expect(
        group.getByRole('textbox', { name: 'Webhook URL', exact: true }),
      ).toHaveValue(created.webhook_url);
      await bot.cancelButton.click();
      await bot.expectClosed();

      await channelBotsPage.findRow(label);
      await expect(channelBotsPage.status(created.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
    });

    /**
     * Adds a made-up `channel` account through the form, checks what the form
     * and the save show, then deletes it through the page again.
     */
    async function addAndDeleteAccount(
      page: import('@playwright/test').Page,
      channelBotsPage: ChannelBotsPage,
      channel: 'slack' | 'twilio',
      channelName: string,
    ): Promise<void> {
      const { bot } = channelBotsPage;
      const label = channelStamp('Bot');
      labels.add(label);
      const values = madeUpChannelValues(channel);
      const catalogResponse = waitForCatalog(page);

      await channelBotsPage.open();
      const catalog = (await (await catalogResponse).json()) as {
        results: ChannelCatalogEntry[];
      };
      const entry = catalog.results.find(
        (candidate) => candidate.channel === channel && candidate.available,
      );
      expect(entry, `the catalog offers ${channelName}`).toBeDefined();
      expect(
        stepFieldKinds(entry!.credential_schema),
        `the catalog asks for the fields our ${channelName} steps were written for`,
      ).toEqual(CHANNEL_STEP_FIELDS[channel]);

      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel(channelName);
      await expect(bot.steps.getByRole('listitem')).toHaveText(
        CHANNEL_BOT_LABELS.setupSteps[channel],
      );
      await expect
        .poll(() => bot.shownFieldKeys())
        .toEqual(Object.keys(values).sort());

      await bot.nameInput.fill(label);
      for (const [key, value] of Object.entries(values)) {
        await bot.fillField(key, value);
      }
      const saved = await bot.saveAndWait('POST');
      const created = await expectBotSavedNotVerified(page, saved, {
        channel,
        label,
        value: values,
      });

      await bot.expectOpen('edit');
      await expect(bot.formError).toHaveText(
        CHANNEL_BOT_LABELS.notVerifiedFor(channelName),
      );
      await expect(
        bot
          .copyGroup(channelName)
          .getByRole('textbox', { name: 'Webhook URL', exact: true }),
      ).toHaveValue(created.webhook_url);
      await bot.cancelButton.click();
      await bot.expectClosed();

      await channelBotsPage.findRow(label);
      await expect(channelBotsPage.status(created.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
      await channelBotsPage.deleteButton(created.credential_id).click();
      await expect(channelBotsPage.deleteDialog).toContainText(
        CHANNEL_BOTS_LABELS.deleteConfirm(label, channelName),
      );
      const deleted = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          pathOf(response.url()).endsWith(
            `/v1/channels/credentials/${created.credential_id}`,
          ),
      );
      await channelBotsPage.deleteConfirmButton.click();
      expect((await deleted).status()).toBe(204);
      await expect(channelBotsPage.deleteDialog).toBeHidden();
      await expect(channelBotsPage.row(created.credential_id)).toHaveCount(0);
    }

    test('chb-23 admin adds a Slack account with our steps for the fields the catalog lists, it is kept Not Verified with its Webhook URL, and deletes it', async ({
      page,
      channelBotsPage,
    }) => {
      await addAndDeleteAccount(page, channelBotsPage, 'slack', 'Slack');
    });

    test('chb-24 admin adds a Twilio SMS account with our steps for the fields the catalog lists, it is kept Not Verified with its Webhook URL, and deletes it', async ({
      page,
      channelBotsPage,
    }) => {
      await addAndDeleteAccount(page, channelBotsPage, 'twilio', 'Twilio SMS');
    });
  });

  test.describe('mocked dataset', () => {
    test.beforeEach(async ({ page }) => {
      await navigateToMentorApp(page);
      // The real clipboard refuses a write made after a network call on WebKit,
      // so the page gets one that only records what it is handed.
      await page.addInitScript(() => {
        const copied: string[] = [];
        (window as unknown as { __copied: string[] }).__copied = copied;
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: async (text: string) => {
              copied.push(text);
            },
            readText: async () => copied[copied.length - 1] ?? '',
          },
        });
      });
      await turnAgentChannelsOn(page);
    });

    const copiedTexts = (page: import('@playwright/test').Page) =>
      page.evaluate(
        () => (window as unknown as { __copied?: string[] }).__copied ?? [],
      );

    test('chb-08 admin sees the channel of each channel account with its logo, Verified and Not Verified, and pages past ten channel accounts (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);
      const stamp = channelStamp('Bot');
      for (let index = 1; index <= 10; index += 1) {
        mock.seedBot({
          channel: 'telegram',
          label: `${stamp} filler ${String(index).padStart(2, '0')}`,
        });
      }
      const verified = mock.seedBot({
        channel: 'telegram',
        label: `${stamp} good`,
        verified: true,
        verification_error: '',
      });
      const failing = mock.seedBot({
        channel: 'msteams',
        label: `${stamp} bad`,
        verified: false,
        verification_error:
          'Microsoft Entra ID rejected the app id, password or tenant id.',
      });

      await channelBotsPage.open();
      await expect(channelBotsPage.rows).toHaveCount(10);
      await expect(channelBotsPage.status(verified.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.verified,
      );
      await expect(channelBotsPage.status(failing.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.notVerified,
      );
      await expect(channelBotsPage.row(verified.credential_id)).toContainText(
        'Telegram',
      );
      await expect(channelBotsPage.row(failing.credential_id)).toContainText(
        'Microsoft Teams',
      );
      await expect(
        channelBotsPage.logo(verified.credential_id),
      ).toHaveAttribute('src', mockedLogoUrl('telegram'));
      await expect(channelBotsPage.logo(failing.credential_id)).toHaveAttribute(
        'src',
        mockedLogoUrl('msteams'),
      );

      await channelBotsPage.nextPageButton.click();
      await expect(channelBotsPage.rows).toHaveCount(2);
      await expect(channelBotsPage.row(verified.credential_id)).toHaveCount(0);
      expect(
        mock
          .requestsTo('GET', CREDENTIALS_PATH)
          .some((request) => request.query.page === '2'),
      ).toBe(true);
      mock.assertClean();
    });

    test('chb-09 admin sees the empty state when there are no channel accounts (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);

      await channelBotsPage.open();
      await expect(channelBotsPage.empty).toHaveText(CHANNEL_BOTS_LABELS.empty);
      await expect(channelBotsPage.rows).toHaveCount(0);
      await expect(channelBotsPage.addBotButton).toBeVisible();
      mock.assertClean();
    });

    test('chb-10 admin recovers a failed list with Try Again (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);
      const label = channelStamp('Bot');
      const seeded = mock.seedBot({ channel: 'telegram', label });
      mock.forceNext('GET', CREDENTIALS_PATH, { status: 500 });

      await channelBotsPage.open();
      await expect(channelBotsPage.failed).toContainText(
        CHANNEL_BOTS_LABELS.loadFailed,
      );
      await expect(channelBotsPage.rows).toHaveCount(0);

      await channelBotsPage.retryButton.click();
      await expect(channelBotsPage.row(seeded.credential_id)).toContainText(
        label,
      );
      await expect(channelBotsPage.failed).toHaveCount(0);
      mock.assertClean();
    });

    test('chb-11 admin without permission sees only the permission sentence (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);
      mock.forceNext(
        'GET',
        CREDENTIALS_PATH,
        {
          status: 403,
          body: { detail: 'You are not allowed to access this resource.' },
        },
        5,
      );

      await channelBotsPage.open();
      await expect(channelBotsPage.forbidden).toHaveText(
        CHANNEL_BOTS_LABELS.forbiddenView,
      );
      await expect(channelBotsPage.table).toHaveCount(0);
      await expect(channelBotsPage.addBotButton).toHaveCount(0);
      mock.assertClean();
    });

    test('chb-12 the catalog decides which channels and fields the form offers (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const signal: ChannelCatalogEntry = {
        channel: 'signal' as ChannelId,
        name: 'Signal',
        available: true,
        credential_schema: {
          apiKey: { type: 'string', is_sensitive: true },
          region: { type: 'string', is_sensitive: false, optional: true },
          signingKey: {
            type: 'string',
            is_sensitive: true,
            system_managed: true,
          },
        },
        address_label: null,
        auto_link_email: false,
        verifiable: true,
        setup_steps: ['Create a Signal bot.', 'Copy its API key.'],
      };
      const zulip: ChannelCatalogEntry = {
        ...signal,
        channel: 'zulip' as ChannelId,
        name: 'Zulip',
        available: false,
      };
      mock.addCatalogEntries(signal, zulip);
      const label = channelStamp('Bot');

      await channelBotsPage.open();
      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.channelSelect.click();
      const options = page.getByRole('listbox').getByRole('option');
      await expect(options).toHaveText(
        mock.catalog.filter((entry) => entry.available).map((e) => e.name),
      );
      await expect(
        options.filter({ hasText: /^(Zulip|Google Chat)$/ }),
      ).toHaveCount(0);
      await options.filter({ hasText: /^Signal$/ }).click();

      await expect(bot.steps.getByRole('listitem')).toHaveText(
        signal.setup_steps,
      );
      await expect(bot.field('apiKey')).toBeVisible();
      await expect(bot.field('signingKey')).toHaveCount(0);
      await expect(bot.field('region')).toHaveCount(0);
      await bot.advanced.click();
      await expect(bot.field('region')).toBeVisible();

      await bot.nameInput.fill(label);
      await bot.fillField('apiKey', 'signal-api-key-123');
      const saved = await bot.saveAndWait('POST');
      expect(saved.request().postDataJSON()).toEqual({
        channel: 'signal',
        label,
        value: { apiKey: 'signal-api-key-123' },
      });

      await expect(
        bot.dialog.getByRole('group', { name: 'One More Step' }),
      ).toBeVisible();
      await expect(bot.copyField('signingKey')).toBeVisible();
      await bot.doneButton.click();
      await bot.expectClosed();
      mock.assertClean();
    });

    test('chb-13 admin saves a Verified WhatsApp account and copies its webhook URL and verify token (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const label = channelStamp('Bot');

      await channelBotsPage.open();
      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel('WhatsApp');
      await bot.nameInput.fill(label);
      await bot.fillField('businessAccountId', '123456789012345');
      await bot.fillField('accessToken', 'EAAB-mock-access-token-value');
      await bot.fillField('appSecret', 'a1b2c3d4e5f60718293a4b5c6d7e8f90');
      const saved = await bot.saveAndWait('POST');
      expect(saved.status()).toBe(201);
      const created = (await saved.json()) as ChannelCredential;
      expect(created.verified).toBe(true);

      const group = bot.dialog.getByRole('group', {
        name: CHANNEL_BOT_LABELS.oneMoreStep,
      });
      await expect(group).toBeVisible();
      await expect(
        group.getByRole('textbox', { name: 'Webhook URL', exact: true }),
      ).toHaveValue(created.webhook_url);
      await expect(
        group.getByRole('textbox', { name: 'Verify Token', exact: true }),
      ).toHaveValue(/\*/);

      const unmasked = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          pathOf(response.url()).endsWith(
            `/v1/channels/credentials/${created.credential_id}`,
          ) &&
          new URL(response.url()).searchParams.get('unmask') === 'true',
      );
      await bot.copyField('verifyToken').click();
      const hidden = (await (await unmasked).json()) as ChannelCredential;
      await expect(bot.copyField('verifyToken')).toHaveAccessibleName(
        'Copied Verify Token',
      );
      await expect
        .poll(() => copiedTexts(page))
        .toEqual([hidden.value.verifyToken]);
      expect(hidden.value.verifyToken).not.toContain('*');

      await bot.copyWebhookUrl.click();
      await expect(bot.copyWebhookUrl).toHaveAccessibleName(
        'Copied Webhook URL',
      );
      await expect
        .poll(() => copiedTexts(page))
        .toEqual([hidden.value.verifyToken, created.webhook_url]);

      await bot.doneButton.click();
      await bot.expectClosed();
      await expect(channelBotsPage.status(created.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.verified,
      );
      mock.assertClean();
    });

    const SEEDED_TOKEN = '123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw';

    test('chb-14 admin saves a Verified channel account and it is checked again: unchanged it sends an empty value, renamed the name and an empty value (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const seeded = mock.seedBot({
        channel: 'telegram',
        label: channelStamp('Bot'),
        verified: true,
        verification_error: '',
        value: { botToken: SEEDED_TOKEN },
      });
      const renamed = channelStamp('Renamed');

      await channelBotsPage.open();
      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await expect(bot.field('botToken')).toHaveValue('');
      await expect(bot.field('botToken')).toHaveAttribute(
        'placeholder',
        /^123\*+aw$/,
      );
      await expect(
        bot.dialog.getByText(CHANNEL_BOT_LABELS.keepCurrentValue),
      ).toBeVisible();

      const unchanged = await bot.saveAndWait('PATCH');
      expect(unchanged.request().postDataJSON()).toEqual({ value: {} });
      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.savedToast(seeded.label)),
      ).toBeVisible();
      await bot.expectClosed();

      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await bot.nameInput.fill(renamed);
      const saved = await bot.saveAndWait('PATCH');
      expect(saved.request().postDataJSON()).toEqual({
        label: renamed,
        value: {},
      });

      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.savedToast(renamed)),
      ).toBeVisible();
      await bot.expectClosed();
      await expect(channelBotsPage.row(seeded.credential_id)).toContainText(
        renamed,
      );
      await expect(channelBotsPage.status(seeded.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.verified,
      );
      expect(
        mock
          .requestsTo('GET', CREDENTIAL_PATH)
          .filter((request) => request.query.unmask === 'true'),
      ).toHaveLength(0);
      for (const request of mock.requests) {
        expect(JSON.stringify(request.body ?? '')).not.toContain('***');
      }
      mock.assertClean();
    });

    test('chb-15 admin changes one field of a Verified channel account and only that field is sent (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const seeded = mock.seedBot({
        channel: 'telegram',
        label: channelStamp('Bot'),
        verified: true,
        verification_error: '',
        value: { botToken: SEEDED_TOKEN },
      });
      const newToken = '987654321:ZYXWVUTSRQPONMLKJIHGFEDCBA987654';

      await channelBotsPage.open();
      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await bot.fillField('botToken', newToken);
      const saved = await bot.saveAndWait('PATCH');
      expect(saved.request().postDataJSON()).toEqual({
        value: { botToken: newToken },
      });

      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.savedToast(seeded.label)),
      ).toBeVisible();
      await bot.expectClosed();
      await expect(channelBotsPage.status(seeded.credential_id)).toHaveText(
        CHANNEL_BOTS_LABELS.verified,
      );
      for (const request of mock.requests) {
        expect(JSON.stringify(request.body ?? '')).not.toContain('***');
      }
      mock.assertClean();
    });

    test('chb-16 admin refused the hidden values loses Copy and sees one permission sentence (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const seeded = mock.seedBot({
        channel: 'whatsapp',
        label: channelStamp('Bot'),
        verified: true,
        verification_error: '',
        value: {
          businessAccountId: '123456789012345',
          accessToken: 'EAAB-mock-access-token-value',
          appSecret: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
          verifyToken: 'mock-verify-token-value-1234',
        },
      });
      mock.forceNext('GET', CREDENTIAL_PATH, {
        status: 403,
        body: { detail: 'You are not allowed to access this resource.' },
      });

      await channelBotsPage.open();
      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await expect(bot.copyField('verifyToken')).toBeVisible();
      await expect(
        bot.dialog.getByRole('button', {
          name: 'Show Access Token',
          exact: true,
        }),
      ).toBeVisible();

      await bot.copyField('verifyToken').click();
      const sentence = bot.dialog.getByRole('alert').filter({
        hasText:
          "You don't have permission to see this channel account's hidden values.",
      });
      await expect(sentence).toHaveCount(1);
      await expect(bot.copyField('verifyToken')).toHaveCount(0);
      await expect(
        bot.dialog.getByRole('button', {
          name: 'Show Access Token',
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(bot.copyWebhookUrl).toBeVisible();
      mock.assertClean();
    });

    test('chb-17 admin is told an agent still uses the channel account when delete is refused (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);
      const seeded = mock.seedBot({
        channel: 'telegram',
        label: channelStamp('Bot'),
        verified: true,
        verification_error: '',
      });
      mock.forceNext('DELETE', CREDENTIAL_PATH, {
        status: 409,
        body: {
          detail:
            'The credential is used by an agent channel; disconnect it first.',
        },
      });

      await channelBotsPage.open();
      await channelBotsPage.deleteButton(seeded.credential_id).click();
      await expect(channelBotsPage.deleteDialog).toBeVisible();
      await channelBotsPage.deleteConfirmButton.click();

      await expect(channelBotsPage.deleteError).toHaveText(
        "An agent is still using this channel account. Open that agent's settings, go to Channels and disconnect Telegram first.",
      );
      await expect(channelBotsPage.deleteDialog).toBeVisible();

      await channelBotsPage.deleteDialog
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await expect(channelBotsPage.deleteDialog).toBeHidden();
      await expect(channelBotsPage.row(seeded.credential_id)).toBeVisible();
      expect(mock.bots.map((row) => row.credential_id)).toContain(
        seeded.credential_id,
      );
      mock.assertClean();
    });

    test('chb-21 admin reveals a saved secret with its eye, and a refused read removes the eye with one sentence (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);
      const seeded = mock.seedBot({
        channel: 'telegram',
        label: channelStamp('Bot'),
        verified: true,
        verification_error: '',
        value: { botToken: SEEDED_TOKEN },
      });
      const unmaskReads = () =>
        mock
          .requestsTo('GET', CREDENTIAL_PATH)
          .filter((request) => request.query.unmask === 'true');

      await channelBotsPage.open();
      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await expect(bot.field('botToken')).toHaveAttribute('type', 'password');
      expect(unmaskReads()).toHaveLength(0);

      await bot.eyeButton(ACCESS_TOKEN).click();
      await expect(bot.field('botToken')).toHaveValue(SEEDED_TOKEN);
      await expect(bot.field('botToken')).toHaveAttribute('type', 'text');
      expect(unmaskReads()).toHaveLength(1);

      await bot.eyeButton(ACCESS_TOKEN, 'Hide').click();
      await expect(bot.field('botToken')).toHaveAttribute('type', 'password');
      await expect(bot.eyeButton(ACCESS_TOKEN)).toBeVisible();
      expect(unmaskReads()).toHaveLength(1);

      await bot.cancelButton.click();
      await bot.expectClosed();

      mock.forceNext('GET', CREDENTIAL_PATH, {
        status: 403,
        body: { detail: 'You are not allowed to access this resource.' },
      });
      await channelBotsPage.editButton(seeded.credential_id).click();
      await bot.expectOpen('edit');
      await bot.eyeButton(ACCESS_TOKEN).click();
      const sentence = bot.dialog.getByRole('alert').filter({
        hasText:
          "You don't have permission to see this channel account's hidden values.",
      });
      await expect(sentence).toHaveCount(1);
      await expect(bot.eyeButton(ACCESS_TOKEN)).toHaveCount(0);
      await expect(bot.field('botToken')).toHaveValue('');
      mock.assertClean();
    });

    test('chb-22 admin choosing Telegram sees Access Token and our steps, and Bot Token nowhere in the form (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const { bot } = channelBotsPage;
      const mock = await mockChannelsApi(page);

      await channelBotsPage.open();
      await channelBotsPage.addBotButton.click();
      await bot.expectOpen('add');
      await bot.chooseChannel('Telegram');

      await expect(bot.field('botToken')).toHaveAccessibleName(ACCESS_TOKEN);
      await expect(bot.field('botToken')).toHaveAttribute(
        'placeholder',
        CHANNEL_BOT_LABELS.fieldPlaceholder(ACCESS_TOKEN),
      );
      await expect(bot.eyeButton(ACCESS_TOKEN)).toBeVisible();
      await expect(bot.steps.getByRole('listitem')).toHaveText(
        CHANNEL_BOT_LABELS.setupSteps.telegram,
      );
      await expect(bot.dialog).not.toContainText(/bot token/i);
      await expect(
        bot.dialog.locator(
          '[placeholder*="bot token" i], [aria-label*="bot token" i]',
        ),
      ).toHaveCount(0);

      await bot.cancelButton.click();
      await bot.expectClosed();
      mock.assertClean();
    });

    test('chb-25 admin turns channels off for all agents after confirming, and back on without a question (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page);
      const label = channelStamp('Bot');
      const seeded = mock.seedBot({ channel: 'telegram', label });

      await channelBotsPage.open();
      await expect(channelBotsPage.row(seeded.credential_id)).toContainText(
        label,
      );
      await expect(channelBotsPage.allAgentsSwitch).toBeVisible();
      await expect(channelBotsPage.allAgentsSwitch).toBeChecked();
      await expect(channelBotsPage.allAgentsNote).toHaveCount(0);
      await expect(channelBotsPage.banner).toHaveText(
        CHANNEL_BOTS_LABELS.banner,
      );
      const [bannerBox, switchBox] = await Promise.all([
        channelBotsPage.banner.boundingBox(),
        channelBotsPage.allAgentsSwitch.boundingBox(),
      ]);
      expect(switchBox!.x).toBeGreaterThanOrEqual(
        bannerBox!.x + bannerBox!.width,
      );

      await channelBotsPage.allAgentsSwitch.click();
      await expect(channelBotsPage.allAgentsTurnOffDialog).toBeVisible();
      await expect(channelBotsPage.allAgentsTurnOffDialog).toContainText(
        CHANNEL_BOTS_LABELS.allAgentsTurnOffConfirm,
      );
      await expect(channelBotsPage.allAgentsTurnOffConfirmButton).toHaveText(
        CHANNEL_BOTS_LABELS.turnOff,
      );
      await channelBotsPage.allAgentsTurnOffCancelButton.click();
      await expect(channelBotsPage.allAgentsTurnOffDialog).toHaveCount(0);
      await expect(channelBotsPage.allAgentsSwitch).toBeChecked();
      expect(mock.requestsTo('PATCH', SETTINGS_PATH)).toHaveLength(0);

      await channelBotsPage.allAgentsSwitch.click();
      await channelBotsPage.allAgentsTurnOffConfirmButton.click();
      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.allAgentsOffToast),
      ).toBeVisible();
      await expect(channelBotsPage.allAgentsSwitch).not.toBeChecked();
      await expect(channelBotsPage.allAgentsNote).toBeVisible();
      await expect(channelBotsPage.banner).toHaveText(
        `${CHANNEL_BOTS_LABELS.banner} ${CHANNEL_BOTS_LABELS.allAgentsOffNote}`,
      );
      const [turnedOff] = mock.requestsTo('PATCH', SETTINGS_PATH);
      expect(turnedOff.body).toEqual({ enabled: false });
      expect(turnedOff.headers['iblai-org']).toBe(orgKey(page));
      expect(mock.organizationChannels()).toBe(false);
      await expect(channelBotsPage.row(seeded.credential_id)).toContainText(
        label,
      );

      await channelBotsPage.allAgentsSwitch.click();
      await expect(
        channelToast(page, CHANNEL_BOTS_LABELS.allAgentsOnToast),
      ).toBeVisible();
      await expect(channelBotsPage.allAgentsTurnOffDialog).toHaveCount(0);
      await expect(channelBotsPage.allAgentsSwitch).toBeChecked();
      await expect(channelBotsPage.allAgentsNote).toHaveCount(0);
      expect(
        mock.requestsTo('PATCH', SETTINGS_PATH).map((request) => request.body),
      ).toEqual([{ enabled: false }, { enabled: true }]);
      mock.assertClean();
    });

    test('chb-26 a user the setting refuses sees no Channels for All Agents switch in the banner (mocked)', async ({
      page,
      channelBotsPage,
    }) => {
      const mock = await mockChannelsApi(page, { organizationChannels: 403 });
      const label = channelStamp('Bot');
      const seeded = mock.seedBot({ channel: 'telegram', label });

      const settingsRead = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          /\/v1\/channels\/settings$/.test(pathOf(response.url())),
      );
      await channelBotsPage.open();
      expect((await settingsRead).status()).toBe(403);
      await expect(channelBotsPage.row(seeded.credential_id)).toContainText(
        label,
      );
      await expect(channelBotsPage.banner).toHaveText(
        CHANNEL_BOTS_LABELS.banner,
      );
      await expect(channelBotsPage.bannerRow.getByRole('switch')).toHaveCount(
        0,
      );
      await expect(channelBotsPage.addBotButton).toBeVisible();
      mock.assertClean();
    });
  });

  test.describe('flag off', () => {
    test.beforeEach(async ({ page }) => {
      await navigateToMentorApp(page);
    });

    test('chb-02 admin sees no Channels entry while the feature is off', async ({
      page,
      channelBotsPage,
      sidebarPage,
    }) => {
      await turnAgentChannelsOff(page);
      await expect(sidebarPage.secretsButton).toBeVisible({ timeout: 30_000 });
      await sidebarPage.secretsButton.click();
      await expect(channelBotsPage.dialog).toBeVisible({ timeout: 15_000 });

      await expect(
        channelBotsPage.rail.getByRole('button', {
          name: 'Network',
          exact: true,
        }),
      ).toBeVisible();
      await expect(channelBotsPage.railButton).toHaveCount(0);
    });
  });

  test.describe('non-admin', () => {
    test('chb-18 non-admin has no way to Channels while the feature is on', async ({
      nonadminPage,
      nonadminSidebarPage,
    }) => {
      await navigateToMentorApp(nonadminPage);
      await turnAgentChannelsOn(nonadminPage);

      const moreOptions = nonadminPage.getByRole('button', {
        name: 'More options',
        exact: true,
      });
      await moreOptions.click();
      const menu = nonadminPage.getByRole('menu', { name: 'More options' });
      await expect(menu).toBeVisible();

      const tenantItem = menu.getByText(await readPlatformName(nonadminPage), {
        exact: true,
      });
      let tenantEntryShown = false;
      try {
        await tenantItem.waitFor({ state: 'visible', timeout: 10_000 });
        tenantEntryShown = true;
      } catch {
        tenantEntryShown = false;
      }

      if (tenantEntryShown) {
        await tenantItem.click();
        const dialog = nonadminPage.getByRole('dialog', {
          name: 'User Profile',
          exact: true,
        });
        let opened = false;
        try {
          await dialog.waitFor({ state: 'visible', timeout: 15_000 });
          opened = true;
        } catch {
          opened = false;
        }
        if (opened) {
          const rail = dialog.getByRole('navigation', {
            name: 'Organization settings',
            exact: true,
          });
          await expect(
            rail.getByRole('button', { name: 'Management', exact: true }),
          ).toBeVisible({ timeout: 10_000 });
          await expect(
            rail.getByRole('button', { name: 'Channels', exact: true }),
          ).toHaveCount(0);
        }
      }
      await nonadminPage.keyboard.press('Escape');
      await expect(nonadminSidebarPage.notificationsLink).toBeVisible();
      await expect(nonadminSidebarPage.secretsButton).toHaveCount(0);
    });
  });
});
