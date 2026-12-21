import {
  expect,
  type Locator,
  type Page,
  type Response,
} from '@playwright/test';

import { BOT_SAVE_TIMEOUT_MS } from '../utils/channels-api';

/**
 * English copy of the SDK's shared channel account form (`ChannelBotDialog`,
 * `@iblai/web-containers`, i18n namespace `channelBots`), as rendered.
 */
export const CHANNEL_BOT_LABELS = {
  addTitle: 'Add Channel Account',
  editTitle: 'Edit Channel Account',
  description:
    'A channel account is what users message in a chat app to reach one of your agents.',
  channel: 'Channel',
  channelPlaceholder: 'Choose a Channel',
  name: 'Name',
  steps: 'How to Get these Details',
  advanced: 'Advanced',
  save: 'Save',
  cancel: 'Cancel',
  done: 'Done',
  oneMoreStep: 'One More Step',
  keepCurrentValue: 'Leave blank to keep the current value.',
  // A made-up Telegram account is saved Not Verified with one of these two,
  // depending on whether staging reached Telegram in time.
  telegramNotVerified:
    /^Telegram (did not accept these details\. Check each one and save again\.|did not answer just now\. Press Save to try again\.)$/,
  /** What a made-up `channelName` account is saved Not Verified with (provider refused or did not answer in time). */
  notVerifiedFor: (channelName: string): RegExp =>
    new RegExp(
      `^${channelName} (did not accept these details\\. Check each one and save again\\.|did not answer just now\\. Press Save to try again\\.)$`,
    ),
  /** What the form calls a catalog field, by its key. */
  fieldLabels: {
    botToken: 'Access Token',
  },
  fieldPlaceholder: (label: string) => `Enter ${label}`,
  /** Shown only while the catalog asks for exactly the fields in `CHANNEL_STEP_FIELDS`. */
  setupSteps: {
    telegram: [
      'In Telegram, open @BotFather, send /newbot and answer its questions.',
      '@BotFather replies with a token like 123456:ABC-DEF… Paste it into Access Token below.',
      'Save. Telegram is connected for you when you turn it on for an agent.',
    ],
    msteams: [
      'In the Azure portal, create an Azure Bot resource (or, in the Teams Developer Portal, add one under Bot management).',
      'In its Microsoft Entra app, create a client secret.',
      'Paste the App ID, the client secret as App Password, and the directory (tenant) ID as Tenant ID below, then save.',
      'Copy the Webhook URL shown after saving into the messaging endpoint setting.',
    ],
    whatsapp: [
      'In Meta for Developers, create an app with the WhatsApp product, and a system user access token for it.',
      "Paste your WhatsApp Business Account ID, Access Token, and the App Secret from the app's Basic settings below, then save.",
      "In the app's WhatsApp webhook settings, paste the Webhook URL shown after saving into Callback URL and the Verify Token into Verify token, then subscribe to the messages field.",
      "When you turn WhatsApp on for an agent, enter one of the account's Phone Number IDs.",
      'Optional, under Advanced: in Reengagement Template, the name of an approved message template with no variables, sent instead of a reply when the user last wrote more than 24 hours ago. If the template is not in US English, put its language in Template Language.',
    ],
    slack: [
      'Create a Slack app for your workspace. Under OAuth & Permissions, add the chat:write and im:history scopes, and users:read so users can open the chat in a web browser.',
      'Under App Home, turn on the Messages tab and allow users to send messages from it. Then install the app to your workspace.',
      'Paste its Bot User OAuth Token, which starts with xoxb-, into Access Token, and the Signing Secret from Basic Information into Signing Secret below, then save.',
      'Under Event Subscriptions, turn events on, paste the Webhook URL shown after saving as the Request URL, and add the message.im bot event.',
    ],
    twilio: [
      'Paste your Twilio Account SID and Auth Token below, then save.',
      "In Twilio, open each phone number's Messaging settings. Under “A message comes in”, choose Webhook and HTTP POST, and paste the Webhook URL shown after saving exactly as it is.",
      "When you turn Twilio SMS on for an agent, enter one of the account's numbers in Phone Number, with the country code (for example +14155550123).",
    ],
  },
  fieldErrors: {
    channel: 'Choose a channel.',
    name: 'Enter a name.',
    required: (label: string) => `Enter the ${label}.`,
    /** A value that misses its catalog pattern, for a field patternFor does not name. */
    pattern: (label: string) =>
      `That doesn't look right. Check the ${label} and try again.`,
    /** The same, in the field's own words, keyed by channel and field. */
    patternFor: {
      'msteams.tenantId':
        'Enter the directory (tenant) ID: a long code with dashes, not a web address.',
      'whatsapp.businessAccountId':
        'Enter the WhatsApp Business Account ID using digits only.',
      'whatsapp.appSecret':
        "Enter the App Secret from the Meta app's Basic settings. It is 32 letters and numbers.",
      'telegram.botToken':
        'Paste the token @BotFather sent you. It looks like 123456:ABC-DEF…',
    },
  },
  formErrors: {
    invalid:
      'Some of these details are not in the right form. Check each one and try again.',
    forbidden: "You don't have permission to change channel accounts.",
    failed: 'The channel account could not be saved. Try again.',
  },
} as const;

/**
 * The catalog fields the SDK's own steps for a channel were written for, each
 * with the kind of box the form makes of it (`CHANNEL_STEP_FIELDS` in
 * `channel-ui.ts`). A catalog that asks for any other set, or marks one of them
 * differently, gets its own `setup_steps` as sent, so a check on our steps needs
 * these.
 */
export const CHANNEL_STEP_FIELDS = {
  telegram: { botToken: 'required', webhookSecret: 'generated' },
  whatsapp: {
    businessAccountId: 'required',
    accessToken: 'required',
    appSecret: 'required',
    verifyToken: 'generated',
    reengagementTemplate: 'optional',
    templateLanguage: 'optional',
  },
  msteams: { appId: 'required', appPassword: 'required', tenantId: 'required' },
  slack: { botToken: 'required', signingSecret: 'required' },
  twilio: { accountSid: 'required', authToken: 'required' },
} as const;

/** What `CHANNEL_STEP_FIELDS` compares a catalog entry's schema by. */
export function stepFieldKinds(
  schema: Record<string, { system_managed?: boolean; optional?: boolean }>,
): Record<string, 'required' | 'optional' | 'generated'> {
  return Object.fromEntries(
    Object.entries(schema).map(([field, meta]) => [
      field,
      meta.system_managed
        ? 'generated'
        : meta.optional
          ? 'optional'
          : 'required',
    ]),
  );
}

/**
 * The shared Add Channel Account / Edit Channel Account form. One component with one set of test ids,
 * opened from the organization's Channels page and, in place, from an agent's
 * Channels tab (where it stacks on top of the Connect / Configure dialog).
 *
 * While it is open Radix hides every dialog beneath it from the accessibility
 * tree, so role queries rooted on the organization or Edit Agent dialog resolve
 * to nothing until it has closed; test-id queries still work. The dialog itself
 * is found by role and name, and everything else inside it.
 */
export class ChannelBotDialog {
  readonly page: Page;

  readonly addDialog: Locator;
  readonly editDialog: Locator;
  /** Whichever title it carries; the two never exist together. */
  readonly dialog: Locator;

  readonly channelSelect: Locator;
  readonly nameInput: Locator;
  readonly steps: Locator;
  readonly advanced: Locator;
  readonly copyWebhookUrl: Locator;
  readonly formError: Locator;
  readonly saveButton: Locator;
  readonly doneButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addDialog = page.getByRole('dialog', {
      name: CHANNEL_BOT_LABELS.addTitle,
      exact: true,
    });
    this.editDialog = page.getByRole('dialog', {
      name: CHANNEL_BOT_LABELS.editTitle,
      exact: true,
    });
    this.dialog = this.addDialog.or(this.editDialog);

    this.channelSelect = this.dialog.getByTestId('channel-bot-channel');
    this.nameInput = this.dialog.getByTestId('channel-bot-name');
    this.steps = this.dialog.getByTestId('channel-bot-steps');
    this.advanced = this.dialog.getByTestId('channel-bot-advanced');
    this.copyWebhookUrl = this.dialog.getByTestId(
      'channel-bot-copy-webhook-url',
    );
    this.formError = this.dialog.getByTestId('channel-bot-form-error');
    this.saveButton = this.dialog.getByTestId('channel-bot-save');
    this.doneButton = this.dialog.getByTestId('channel-bot-done');
    this.cancelButton = this.dialog.getByRole('button', {
      name: CHANNEL_BOT_LABELS.cancel,
      exact: true,
    });
  }

  /** The box of one credential field, by its catalog key (`botToken`, `appId`, ...). */
  field(key: string): Locator {
    return this.dialog.getByTestId(`channel-bot-field-${key}`);
  }

  /** Every credential box the form shows right now, by catalog key. */
  async shownFieldKeys(): Promise<string[]> {
    const ids = await this.dialog
      .locator('[data-testid^="channel-bot-field-"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-testid') ?? ''),
      );
    return ids.map((id) => id.replace('channel-bot-field-', '')).sort();
  }

  /** The "Copy to {channel}" block of a saved channel account. */
  copyGroup(channelName: string): Locator {
    return this.dialog.getByRole('group', { name: `Copy to ${channelName}` });
  }

  /** The eye button of a sensitive field; its name flips between Show and Hide. */
  eyeButton(label: string, state: 'Show' | 'Hide' = 'Show'): Locator {
    return this.dialog.getByRole('button', {
      name: `${state} ${label}`,
      exact: true,
    });
  }

  copyField(key: string): Locator {
    return this.dialog.getByTestId(`channel-bot-copy-${key}`);
  }

  async expectOpen(mode: 'add' | 'edit' = 'add'): Promise<void> {
    await expect(mode === 'add' ? this.addDialog : this.editDialog).toBeVisible(
      { timeout: 15_000 },
    );
  }

  async expectClosed(): Promise<void> {
    await expect(this.dialog).toBeHidden({ timeout: 15_000 });
  }

  /** Picks a channel by its catalog name ("Telegram"); the form then shows that channel's fields. */
  async chooseChannel(name: string): Promise<void> {
    await this.channelSelect.click();
    await this.page
      .getByRole('listbox')
      .getByRole('option', { name, exact: true })
      .click();
    await expect(this.channelSelect).toContainText(name);
  }

  async fillField(key: string, value: string): Promise<void> {
    await this.field(key).fill(value);
  }

  /**
   * Clicks Save and returns the credential request's response. The backend asks
   * the provider before it answers (up to 10 s per call), hence the long timeout.
   * The response is registered before the click so a fast answer is never missed.
   */
  async saveAndWait(method: 'POST' | 'PATCH' = 'POST'): Promise<Response> {
    const response = this.page.waitForResponse(
      (candidate) =>
        candidate.request().method() === method &&
        /\/v1\/channels\/credentials(\/\d+)?$/.test(
          new URL(candidate.url()).pathname,
        ),
      { timeout: BOT_SAVE_TIMEOUT_MS },
    );
    await this.saveButton.click();
    return response;
  }
}
