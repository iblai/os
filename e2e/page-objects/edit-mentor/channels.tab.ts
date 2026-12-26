import {
  expect,
  type Locator,
  type Page,
  type Response,
} from '@playwright/test';

import { channelToast } from '../../utils/agent-channels-flag';
import type { ChannelId } from '../../utils/channels-api';
import { ChannelBotDialog } from '../channel-bot.dialog';

export const AGENT_CHANNELS_LABELS = {
  heading: 'Channels',
  banner:
    "Turn on a channel and users can message this agent from that app. Each channel needs a channel account, which is what they message there. Use a channel's gear button to choose who can message.",
  /** The description beside the All Channels switch; `banner` shows instead when the switch is hidden. */
  capabilityDescription:
    "Let users message this agent from chat apps like Microsoft Teams, Telegram or WhatsApp. When this is on, turn on the channels it answers on below, and use a channel's gear button to choose who can message.",
  loading: 'Loading channels...',
  loadFailed: 'Channels could not be loaded.',
  tryAgain: 'Try Again',
  empty: 'No channels are available yet.',
  forbidden: "You don't have permission to manage this agent's channels.",
  botDefinition:
    'A channel account is what users message in a chat app to reach one of your agents.',
  manageBots: 'Manage Channel Accounts',
  botsDialogTitle: 'Channel Accounts',
  botsDialogDescription:
    'Channel accounts belong to your organization, not to one agent.',
  botInUseHere: (channel: string) =>
    `This agent is still using this channel account. Disconnect ${channel} from this agent first.`,
  notSetUp: 'Not Set Up',
  botNotVerified: (channel: string) =>
    `Not Verified. Turn ${channel} on to fix it.`,
  switchName: (channel: string, on: boolean) =>
    `${channel}: ${on ? 'On' : 'Off'} for this agent`,
  lockedTurnOn: 'Only an organization admin can turn this on.',
  turnOffTitle: (channel: string) => `Turn Off ${channel}`,
  turnOffConfirm: (channel: string) =>
    `Turn off ${channel} for this agent? Only an organization admin can turn it on again.`,
  turnOff: 'Turn Off',
  connectTitle: (channel: string) => `Connect ${channel}`,
  configureTitle: (channel: string) => `Configure ${channel}`,
  submitConnect: 'Connect',
  submitSave: 'Save',
  disconnect: 'Disconnect',
  disconnectTitle: (channel: string) => `Disconnect ${channel}`,
  disconnectConfirm: (channel: string) =>
    `Disconnect ${channel} from this agent? Its allowed users, link requests and conversations on ${channel} are deleted. The channel account stays in your organization.`,
  disconnectAdminOnly: 'Only an organization admin can connect it again.',
  botField: 'Channel Account',
  addBot: 'Add Channel Account',
  editBot: 'Edit Channel Account',
  suggestedBotName: (agent: string) => agent,
  policy: 'Who Can Message this Agent',
  policyOptions: {
    pairing: 'Users in Your Organization',
    allowlist: 'Only Users You Allow',
    open: 'Anyone',
  },
  policyHelp: {
    pairing:
      'Any user in your organization. The first time, the agent sends them a code to enter under Channels.',
    allowlist:
      'Only the users on your list. They also enter a code the first time.',
    open: 'Anyone can chat, without signing in.',
  },
  tabs: {
    general: 'General',
    allowed: 'Allowed Users',
    requests: 'Link Requests',
  },
  allowedPeople: 'Allowed Users',
  linkRequests: 'Link Requests',
  linkStatuses: ['Waiting', 'Linked', 'Dismissed', 'Expired'],
  linkStatusLabel: 'Status',
  linkUserColumn: 'User',
  linkSentColumn: 'Sent',
  telegramPersonId: 'Telegram User ID',
  slackPersonId: 'Slack Member ID',
  linkUserUnknown: 'Unknown',
  viewProfile: (name: string) => `View profile for ${name}`,
  profileDialogTitle: 'User profile',
  removePersonTitle: 'Remove User',
  turnedOn: (channel: string) => `${channel} is on for this agent`,
  turnedOff: (channel: string) => `${channel} is off for this agent`,
  saved: (channel: string) => `${channel} saved`,
  disconnected: (channel: string) => `${channel} disconnected`,
  personAdded: (id: string) => `${id} added`,
  personRemoved: (id: string) => `${id} removed`,
  alreadyAllowed: 'This user is already on the list.',
  telegramHint: 'Numbers only, for example 123456789. It is not the @username.',
  telegramInvalid:
    "That doesn't look right. Numbers only, for example 123456789. It is not the @username.",
  slackHint:
    "Your workspace ID, a colon, then the user's member ID, for example T0123ABCD:U0123ABCD. In Slack, open the user's profile and choose Copy member ID. The workspace ID starts with T and is in Slack's web address when you open it in a browser.",
  slackInvalid:
    "That doesn't look right. Your workspace ID, a colon, then the user's member ID, for example T0123ABCD:U0123ABCD. In Slack, open the user's profile and choose Copy member ID. The workspace ID starts with T and is in Slack's web address when you open it in a browser.",
  guestChatTitle: 'Allow Chat Without Signing In?',
  guestChatConfirm: (channel: string) =>
    `Choosing Anyone also turns on Allow Chat Without Signing In for this agent. Visitors and users from other organizations can then chat with it as guests, on ${channel} and anywhere else it is shared. You can turn it off again in Settings > Discovery.`,
  guestChatContinue: 'Continue',
  policyFallback:
    'This agent no longer allows chat without signing in, so users must link their account first. You can turn Allow Chat Without Signing In back on in Settings > Discovery.',
  policyFallbackRestore:
    'This agent no longer allows chat without signing in, so users must link their account first. Save to allow it again.',
  allChannels: 'All Channels',
  allChannelsOffNote:
    'This agent does not answer on any channel until you turn this back on.',
  allChannelsTurnedOn: 'All channels are on for this agent',
  allChannelsTurnedOff: 'All channels are off for this agent',
  allChannelsTurnOffFailed: "Couldn't turn off all channels. Try again.",
  changeForbidden: "You don't have permission to change this.",
  organizationChannelsOff:
    "Channels are off for your organization, so this agent does not answer on them. An organization admin can turn them back on under Channels in the organization's settings.",
  platformChannelsOff:
    'Channels are off on this platform, so no agent answers on them. Contact ibl.ai support.',
  notAnswering: {
    tenant_off: 'Not answering while channels are off for your organization.',
    instance_off: 'Not answering while channels are off on this platform.',
  },
  botNotWorking: (bot: string) =>
    `“${bot}” is not working, so messages can't reach this agent.`,
  botTakenNotice: (channel: string, bot: string) =>
    `The ${channel} account “${bot}” is already connected to another agent. Add a new one for this agent.`,
  botUsedElsewhere: (bot: string) =>
    `“${bot}” is already connected to another agent. Choose a different one, or add a new one.`,
  whatsappAddressLabel: 'Phone Number ID',
  twilioAddressLabel: 'Phone Number',
  twilioAddressHint: 'Include the country code, for example +14155550123.',
  addressRequired: (label: string) => `Enter the ${label}.`,
  addressRefused: (label: string) =>
    `This ${label} can't be used. Check it and make sure no other agent uses it.`,
  addressRefusedFormat: (label: string) =>
    `This ${label} can't be used. Include the country code, for example +14155550123.`,
  requestDismissed: 'Request dismissed',
  requestGone: 'That request was already used or has expired.',
  requestsEmptyOther: 'Nothing here yet.',
  sourceWords: {
    admin: 'Added by an admin',
    adminNamed: (name: string) => `Added by ${name}`,
    pairing: 'Linked their account',
    pairingNamed: (name: string) => `${name} linked their account`,
    auto_email: 'Matched by work email',
  },
} as const;

const AGENT_CHANNEL_CALL = /\/v1\/agents\/[^/]+\/channels(\/[a-z]+)?$/;

/**
 * The agent's Channels tab: the SDK `AgentChannelsTab` (`@iblai/web-containers/next`)
 * behind OS's `ChannelsTab` wrapper, the "Channels" segment of the Edit Agent
 * dialog's Integrations category (flag on). Only the active tab's content is
 * mounted: every other `panel-*` stays in the DOM as an empty shell.
 *
 * The page opens with the box every switchable agent-settings tab opens with
 * (`capability-gate-header`): the description, and at its right the "All
 * Channels" switch (the agent's `disable_channels`). While All Channels is off
 * a sentence follows the description, and everything below the box is grayed
 * out and hidden from the accessibility tree (`capability-gate-content`), so
 * role queries find nothing there. A user who may not read All Channels gets
 * `banner` alone in a grey box (`infoBox`) and no switch. Below: the amber
 * notice while the organization's or the platform's switch is off, then, for
 * users who may list channel accounts, "Manage Channel Accounts" at the right,
 * which opens the organization's channel
 * accounts in a dialog that keeps the organization page's blue banner
 * (`info-banner-row`), then a table with one row per available catalog channel
 * (Channel, Channel Account, Who Can Message, then the gear and the switch).
 * Connect / Configure, the channel account form (`ChannelBotDialog`, in place), Disconnect,
 * Turn Off and the Remove User confirmation are dialogs that portal to the
 * body on top of Edit Agent. Radix hides every dialog beneath the topmost one
 * from the accessibility tree, so a role query on a dialog that has another
 * open on top of it finds nothing: the form is therefore rooted on its test id
 * (`form`), which stays queryable, and found by role and name (`formDialog`)
 * only to assert which one is open. The confirmations are always the topmost
 * dialog, so each is found by role and name and queried from there.
 *
 * In every row the second line of the first cell (phone fold) and in every
 * Allowed Users / Link Requests row the source and sent lines are in the DOM
 * twice, one copy hidden by the screen width, and so is the user's name in a
 * Linked row. Assert on a cell (`getByRole('cell')`) or the row's text, never
 * with `getByText` on a row.
 *
 * A user's name in a Linked row opens the shared profile viewer on top of the
 * form (`profileDialog`); closing it leaves the form as it was.
 */
export class ChannelsTab {
  readonly page: Page;
  readonly dialog: Locator;

  /** Category-aware navigation injected by `EditMentorPage` (`bindTabNav`). */
  private navigateToTab?: (tabName: string) => Promise<void>;

  readonly root: Locator;
  /**
   * The description beside the All Channels switch, with `allChannelsNote`
   * after it while All Channels is off. A user who may not read All Channels
   * gets `banner` in `infoBox` instead. Only shown with the table.
   */
  readonly description: Locator;
  /** The box with the description and the All Channels switch. */
  readonly descriptionBox: Locator;
  readonly loading: Locator;
  readonly failed: Locator;
  readonly retryButton: Locator;
  readonly empty: Locator;
  readonly forbidden: Locator;
  readonly table: Locator;
  readonly rows: Locator;
  readonly manageBotsButton: Locator;
  /** "All Channels", the agent's `disable_channels`, by role and exact name inside `descriptionBox`. */
  readonly allChannelsSwitch: Locator;
  /** The sentence after the description while All Channels is off. */
  readonly allChannelsNote: Locator;
  /** Why All Channels is locked, under `descriptionBox`; the switch's accessible description. */
  readonly allChannelsLockedReason: Locator;
  /** The plain grey box holding `banner` that replaces `descriptionBox` for a user who may not read All Channels. */
  readonly infoBox: Locator;
  /** Manage Channel Accounts and the table: grayed out, `aria-hidden` and inert while All Channels is off. */
  readonly gatedContent: Locator;
  /** The amber notice above the table while the organization's or the platform's switch is off. */
  readonly widerSwitchNotice: Locator;

  /** The "Channel Accounts" dialog opened by Manage Channel Accounts, by role and name. */
  readonly botsDialog: Locator;
  /** The organization page's blue banner, inside the Channel Accounts dialog. */
  readonly botsDialogBanner: Locator;
  readonly botsDeleteDialog: Locator;
  readonly botsDeleteConfirmButton: Locator;
  readonly botsDeleteError: Locator;

  /** "Connect {channel}" / "Configure {channel}", by role and name; only one is ever open. */
  readonly formDialog: Locator;
  /** The same dialog by its test id, for queries made while another dialog is open on top of it. */
  readonly form: Locator;
  readonly tabStrip: Locator;
  readonly botSelect: Locator;
  readonly addBotButton: Locator;
  readonly editBotButton: Locator;
  readonly botProblem: Locator;
  readonly botsFailed: Locator;
  readonly botsRetry: Locator;
  readonly addressInput: Locator;
  /** The help line under the address box; only on channels that have one (Twilio SMS). */
  readonly addressHint: Locator;
  readonly addressError: Locator;
  readonly policyHelp: Locator;
  readonly policySelect: Locator;
  readonly connectionRow: Locator;
  readonly disconnectButton: Locator;
  readonly formError: Locator;
  readonly submitButton: Locator;
  readonly cancelButton: Locator;

  /** "Allow Chat Without Signing In?", asked before a channel is saved as Anyone; always the topmost dialog. */
  readonly guestDialog: Locator;
  readonly guestConfirmButton: Locator;
  readonly guestCancelButton: Locator;
  readonly guestError: Locator;

  readonly disconnectDialog: Locator;
  readonly disconnectConfirmButton: Locator;
  readonly disconnectError: Locator;

  readonly allowedPeople: Locator;
  readonly allowedTable: Locator;
  readonly allowedInput: Locator;
  readonly allowedAddButton: Locator;
  readonly allowedError: Locator;
  readonly allowedEmpty: Locator;
  readonly allowedForbidden: Locator;
  readonly allowedFailed: Locator;
  readonly allowedRetry: Locator;
  readonly allowedRows: Locator;
  readonly removeDialog: Locator;
  readonly removeConfirmButton: Locator;
  readonly removeError: Locator;

  readonly linkRequests: Locator;
  readonly linkTable: Locator;
  readonly linkStatusSelect: Locator;
  readonly linkStatusLabel: Locator;
  readonly linkRows: Locator;
  readonly linkEmpty: Locator;
  readonly linkFailed: Locator;
  readonly linkRetry: Locator;
  readonly linkForbidden: Locator;
  /** The shared profile viewer a user's name opens, by role and name; always the topmost dialog. */
  readonly profileDialog: Locator;
  readonly profileCloseButton: Locator;

  /** The shared Add Channel Account / Edit Channel Account form, opened in place from the switch, the Connect / Configure dialog or Manage Channel Accounts. */
  readonly bot: ChannelBotDialog;

  constructor(page: Page, dialog: Locator) {
    this.page = page;
    this.dialog = dialog;

    this.root = this.dialog.getByTestId('agent-channels-tab');
    // Not exact: with All Channels off the paragraph also holds `allChannelsNote`.
    this.description = this.root.getByText(
      AGENT_CHANNELS_LABELS.capabilityDescription,
    );
    this.descriptionBox = this.root.getByTestId('capability-gate-header');
    this.loading = this.root.getByTestId('agent-channels-loading');
    this.failed = this.root.getByTestId('agent-channels-failed');
    this.retryButton = this.root.getByTestId('agent-channels-retry');
    this.empty = this.root.getByTestId('agent-channels-empty');
    this.forbidden = this.root.getByTestId('agent-channels-forbidden');
    this.table = this.root.getByTestId('agent-channels-table');
    this.rows = this.table.getByTestId(/^agent-channel-row-[a-z]+$/);
    this.manageBotsButton = this.root.getByTestId('agent-channels-manage-bots');
    this.allChannelsSwitch = this.descriptionBox.getByRole('switch', {
      name: AGENT_CHANNELS_LABELS.allChannels,
      exact: true,
    });
    this.allChannelsNote = this.descriptionBox.getByText(
      AGENT_CHANNELS_LABELS.allChannelsOffNote,
      { exact: true },
    );
    this.allChannelsLockedReason = this.root.getByTestId(
      'capability-gate-reason',
    );
    this.infoBox = this.root.getByTestId('agent-channels-info-box');
    this.gatedContent = this.root.getByTestId('capability-gate-content');
    this.widerSwitchNotice = this.root.getByTestId('agent-channels-wider-off');

    this.botsDialog = page.getByRole('dialog', {
      name: AGENT_CHANNELS_LABELS.botsDialogTitle,
      exact: true,
    });
    this.botsDialogBanner = this.botsDialog.getByTestId('info-banner-row');
    this.botsDeleteDialog = page.getByRole('dialog', {
      name: 'Delete Channel Account',
      exact: true,
    });
    this.botsDeleteConfirmButton = this.botsDeleteDialog.getByTestId(
      'channel-bot-delete-confirm',
    );
    this.botsDeleteError = this.botsDeleteDialog.getByTestId(
      'channel-bot-delete-error',
    );

    this.formDialog = page.getByRole('dialog', {
      name: /^(Connect|Configure) .+$/,
    });
    this.form = page.getByTestId('agent-channel-dialog');
    this.tabStrip = this.form.getByTestId('agent-channel-tabs');
    this.botSelect = this.form.getByTestId('agent-channel-bot');
    this.addBotButton = this.form.getByTestId('agent-channel-add-bot');
    this.editBotButton = this.form.getByTestId('agent-channel-edit-bot');
    this.botProblem = this.form.getByTestId('agent-channel-bot-problem');
    this.botsFailed = this.form.getByTestId('agent-channel-bots-failed');
    this.botsRetry = this.form.getByTestId('agent-channel-bots-retry');
    this.addressInput = this.form.getByTestId('agent-channel-address');
    this.addressHint = this.form.getByTestId('agent-channel-address-hint');
    this.addressError = this.form.getByTestId('agent-channel-address-error');
    this.policyHelp = this.form.getByTestId('agent-channel-policy-help');
    this.policySelect = this.form.getByTestId('agent-channel-policy');
    this.connectionRow = this.form.getByTestId('agent-channel-connection-row');
    this.disconnectButton = this.form.getByTestId('agent-channel-disconnect');
    this.formError = this.form.getByTestId('agent-channel-form-error');
    this.submitButton = this.form.getByTestId('agent-channel-submit');
    this.cancelButton = this.form.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });

    this.guestDialog = page.getByRole('dialog', {
      name: AGENT_CHANNELS_LABELS.guestChatTitle,
      exact: true,
    });
    this.guestConfirmButton = this.guestDialog.getByTestId(
      'agent-channel-guest-chat-confirm',
    );
    this.guestCancelButton = this.guestDialog.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
    this.guestError = this.guestDialog.getByTestId(
      'agent-channel-guest-chat-error',
    );

    this.disconnectDialog = page.getByRole('dialog', {
      name: /^Disconnect .+$/,
    });
    this.disconnectConfirmButton = this.disconnectDialog.getByTestId(
      'agent-channel-disconnect-confirm',
    );
    this.disconnectError = this.disconnectDialog.getByTestId(
      'agent-channel-disconnect-error',
    );

    this.allowedPeople = this.form.getByTestId('agent-channel-allowed-people');
    this.allowedTable = this.allowedPeople.getByTestId(
      'agent-channel-allowed-table',
    );
    this.allowedInput = this.allowedPeople.getByTestId(
      'agent-channel-allowed-input',
    );
    this.allowedAddButton = this.allowedPeople.getByTestId(
      'agent-channel-allowed-add',
    );
    this.allowedError = this.allowedPeople.getByTestId(
      'agent-channel-allowed-error',
    );
    this.allowedEmpty = this.allowedPeople.getByTestId(
      'agent-channel-allowed-empty',
    );
    this.allowedForbidden = this.allowedPeople.getByTestId(
      'agent-channel-allowed-forbidden',
    );
    this.allowedFailed = this.allowedPeople.getByTestId(
      'agent-channel-allowed-failed',
    );
    this.allowedRetry = this.allowedPeople.getByTestId(
      'agent-channel-allowed-retry',
    );
    this.allowedRows = this.allowedPeople.getByTestId(
      /^agent-channel-allowed-row-\d+$/,
    );
    this.removeDialog = page.getByRole('dialog', {
      name: AGENT_CHANNELS_LABELS.removePersonTitle,
      exact: true,
    });
    this.removeConfirmButton = this.removeDialog.getByTestId(
      'agent-channel-allowed-remove-confirm',
    );
    this.removeError = this.removeDialog.getByTestId(
      'agent-channel-allowed-remove-error',
    );

    this.linkRequests = this.form.getByTestId('agent-channel-link-requests');
    this.linkTable = this.linkRequests.getByTestId('agent-channel-link-table');
    this.linkStatusSelect = this.linkRequests.getByTestId(
      'agent-channel-link-status',
    );
    this.linkStatusLabel = this.linkRequests
      .locator('label')
      .filter({ hasText: /^Status$/ });
    this.linkRows = this.linkRequests.getByTestId(
      /^agent-channel-link-row-\d+$/,
    );
    this.linkEmpty = this.linkRequests.getByTestId('agent-channel-link-empty');
    this.linkFailed = this.linkRequests.getByTestId(
      'agent-channel-link-failed',
    );
    this.linkRetry = this.linkRequests.getByTestId('agent-channel-link-retry');
    this.linkForbidden = this.linkRequests.getByTestId(
      'agent-channel-link-forbidden',
    );
    this.profileDialog = page.getByRole('dialog', {
      name: AGENT_CHANNELS_LABELS.profileDialogTitle,
      exact: true,
    });
    this.profileCloseButton = this.profileDialog.getByRole('button', {
      name: 'Close',
      exact: true,
    });

    this.bot = new ChannelBotDialog(page);
  }

  bindTabNav(navigateToTab: (tabName: string) => Promise<void>): void {
    this.navigateToTab = navigateToTab;
  }

  /**
   * Opens the tab from the open Edit Agent dialog: switches to the Integrations
   * category and clicks Channels. Resolves once the tab is mounted, whatever
   * state it shows (table, empty, failed or forbidden).
   */
  async open(): Promise<void> {
    if (!this.navigateToTab) {
      throw new Error(
        'ChannelsTab.open() needs the tab navigation bound by EditMentorPage; use editMentorPage.channels',
      );
    }
    await this.navigateToTab('Channels');
    await expect(this.root).toBeVisible({ timeout: 30_000 });
  }

  row(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-row-${channel}`);
  }

  /** The channel's logo, before its name in the Channel cell. */
  logo(channel: ChannelId): Locator {
    return this.row(channel).locator('img');
  }

  /** The Channel Account cell: the channel account's name, or "Not Set Up", and the red Not Verified line. */
  botCell(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-bot-${channel}`);
  }

  /** The Who Can Message cell: the saved choice, and the fallback sentence under it. */
  whoCell(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-who-${channel}`);
  }

  /** The red "Not Verified. Turn {channel} on to fix it." line; only while the channel account is Not Verified. */
  status(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-status-${channel}`);
  }

  /**
   * Why a channel whose switch is on does not answer while channels are off for
   * the organization or the platform, under its name; only then.
   */
  notAnsweringLine(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-not-answering-${channel}`);
  }

  /** The visible reason under the channel name of a locked switch. */
  lockedLine(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-locked-${channel}`);
  }

  toggle(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-toggle-${channel}`);
  }

  configureButton(channel: ChannelId): Locator {
    return this.root.getByTestId(`agent-channel-configure-${channel}`);
  }

  /** "Turn Off {channel}", asked of a user who cannot turn a channel back on, by role and name. */
  turnOffDialog(channelName: string): Locator {
    return this.page.getByRole('dialog', {
      name: AGENT_CHANNELS_LABELS.turnOffTitle(channelName),
      exact: true,
    });
  }

  turnOffConfirmButton(channelName: string): Locator {
    return this.turnOffDialog(channelName).getByTestId(
      'agent-channel-turn-off-confirm',
    );
  }

  tab(name: 'general' | 'allowed' | 'requests'): Locator {
    return this.form.getByTestId(`agent-channel-tab-${name}`);
  }

  /** Selects a tab of the open form and waits until it reads selected. */
  async openTab(name: 'general' | 'allowed' | 'requests'): Promise<void> {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  /** An option of the open Who Can Message dropdown; the list renders in a portal, so it is found from the page. */
  policyOption(policy: 'pairing' | 'allowlist' | 'open'): Locator {
    return this.page.getByRole('listbox').getByRole('option', {
      name: AGENT_CHANNELS_LABELS.policyOptions[policy],
      exact: true,
    });
  }

  /** Opens the Who Can Message dropdown and waits for its list. */
  async openPolicyList(): Promise<void> {
    await this.policySelect.click();
    await expect(this.page.getByRole('listbox')).toBeVisible();
  }

  /** Picks an option of the Who Can Message dropdown and waits until the box shows it. */
  async choosePolicy(policy: 'pairing' | 'allowlist' | 'open'): Promise<void> {
    await this.openPolicyList();
    await this.policyOption(policy).click();
    await expect(this.policySelect).toContainText(
      AGENT_CHANNELS_LABELS.policyOptions[policy],
    );
  }

  allowedRow(entryId: number): Locator {
    return this.allowedPeople.getByTestId(
      `agent-channel-allowed-row-${entryId}`,
    );
  }

  allowedRowFor(externalId: string): Locator {
    return this.allowedRows.filter({ hasText: externalId });
  }

  /** The Added cell of an Allowed Users row: the time and, under it, how the user got on the list. */
  allowedAddedCell(entryId: number): Locator {
    return this.allowedRow(entryId).getByRole('cell').nth(1);
  }

  allowedRemoveButton(entryId: number): Locator {
    return this.allowedPeople.getByTestId(
      `agent-channel-allowed-remove-${entryId}`,
    );
  }

  linkRow(pairingId: number): Locator {
    return this.linkRequests.getByTestId(`agent-channel-link-row-${pairingId}`);
  }

  /**
   * The ID cell of a Link Requests row. The Linked view leads with its User
   * column, so pass `linkedView` there (here and for the two cells below).
   */
  linkIdCell(pairingId: number, linkedView = false): Locator {
    return this.linkRow(pairingId)
      .getByRole('cell')
      .nth(linkedView ? 1 : 0);
  }

  /** The Status cell of a Link Requests row: the status word and, while waiting, "Expires ...". */
  linkStatusCell(pairingId: number, linkedView = false): Locator {
    return this.linkRow(pairingId)
      .getByRole('cell')
      .nth(linkedView ? 2 : 1);
  }

  /** The Sent cell of a Link Requests row, as a desktop shows it: the time alone. */
  linkSentCell(pairingId: number, linkedView = false): Locator {
    return this.linkRow(pairingId)
      .getByRole('cell')
      .nth(linkedView ? 3 : 2);
  }

  /**
   * The User cell of a Linked row, its first (desktop only): who linked, by
   * name or email, or a dash that reads "Unknown" when the allow list does not say.
   */
  linkUserCell(pairingId: number): Locator {
    return this.linkRequests.getByTestId(
      `agent-channel-link-user-${pairingId}`,
    );
  }

  /** The name in a Linked row's User cell: a button that opens that user's profile. */
  linkUserLink(pairingId: number, label: string): Locator {
    return this.linkUserCell(pairingId).getByRole('button', {
      name: AGENT_CHANNELS_LABELS.viewProfile(label),
      exact: true,
    });
  }

  linkDismissButton(pairingId: number): Locator {
    return this.linkRequests.getByTestId(
      `agent-channel-link-dismiss-${pairingId}`,
    );
  }

  /** The Delete button of a channel account's row inside the Channel Accounts dialog. */
  botsDeleteButton(credentialId: number): Locator {
    return this.botsDialog.getByTestId(
      `channel-bot-row-${credentialId}-delete`,
    );
  }

  botsRow(credentialId: number): Locator {
    return this.botsDialog.getByTestId(`channel-bot-row-${credentialId}`);
  }

  /** The pagination links under one of the two lists, scoped to that list. */
  paginationOf(list: Locator): Locator {
    return list.getByRole('navigation', { name: 'pagination' });
  }

  /** The sonner toast that reads exactly `text`. */
  toast(text: string): Locator {
    return channelToast(this.page, text);
  }

  async chooseBot(label: string): Promise<void> {
    await this.botSelect.click();
    await this.page
      .getByRole('listbox')
      .getByRole('option', { name: label, exact: true })
      .click();
    await expect(this.botSelect).toContainText(label);
  }

  async chooseLinkStatus(label: string): Promise<void> {
    await this.linkStatusSelect.click();
    await this.page
      .getByRole('listbox')
      .getByRole('option', { name: label, exact: true })
      .click();
    await expect(this.linkStatusSelect).toContainText(label);
  }

  /**
   * Registers the wait for the agent-channel request a click is about to cause.
   * Await the returned promise after the click; registering before it means a
   * fast answer is never missed.
   */
  waitForAgentChannelCall(
    method: string,
    channel?: ChannelId,
  ): Promise<Response> {
    return this.page.waitForResponse(
      (response) => {
        if (response.request().method() !== method) return false;
        const path = new URL(response.url()).pathname;
        if (!AGENT_CHANNEL_CALL.test(path)) return false;
        return channel ? path.endsWith(`/channels/${channel}`) : true;
      },
      { timeout: 45_000 },
    );
  }
}
