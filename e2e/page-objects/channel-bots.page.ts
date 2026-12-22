import { expect, type Locator, type Page } from '@playwright/test';

import { listChannelBots } from '../utils/channels-api';
import { ChannelBotDialog } from './channel-bot.dialog';
import { SidebarPage } from './sidebar.page';

const CHANNEL_BOTS_PAGE_SIZE = 10;

export const CHANNEL_BOTS_LABELS = {
  heading: 'Channels',
  description: 'Let users message your agents from the apps they already use.',
  banner:
    "A channel account is what users message in a chat app to reach one of your agents. To turn a channel on for an agent, open the agent's settings and choose Channels.",
  addBot: 'Add Channel Account',
  columns: ['Name', 'Channel', 'Status', 'Actions'],
  verified: 'Verified',
  notVerified: 'Not Verified',
  empty: 'No channel accounts yet.',
  loadFailed: 'Channel accounts could not be loaded.',
  tryAgain: 'Try Again',
  forbiddenView: "You don't have permission to manage channel accounts.",
  deleteTitle: 'Delete Channel Account',
  deleteConfirm: (name: string, channel: string) =>
    `Delete ${name}? Agents can no longer use it to chat on ${channel}.`,
  deletedToast: (name: string) => `${name} deleted`,
  savedToast: (name: string) => `${name} saved`,
  allAgents: 'Channels for All Agents',
  allAgentsOffNote:
    'No agent answers on its channels until you turn this back on.',
  allAgentsTurnOffTitle: 'Turn Off Channels for All Agents',
  allAgentsTurnOffConfirm:
    "No agent in your organization will answer on its channels until you turn this back on. Channel accounts and each agent's channel settings are kept.",
  turnOff: 'Turn Off',
  allAgentsOnToast: 'Channels are on for all agents',
  allAgentsOffToast: 'Channels are off for all agents',
} as const;

/**
 * The organization's Channels page: the SDK `ChannelsTab` (`@iblai/web-containers`),
 * the "Channels" entry of the Integrations group in the "Organization settings"
 * dialog's rail. The admin sidebar has no row of its own for it, so it is
 * reached the way `SecretsPage` is: the footer's Secrets row opens the dialog,
 * then the rail's Channels button. Only the active page is mounted.
 *
 * The page's root is the `channel-bots-tab` test id, present in every state
 * (in the 403 state it wraps `channel-bots-forbidden`); its table
 * (`channel-bots-table`) renders in every state except 403. Needs `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS` on (`agent-channels-flag.ts`).
 *
 * The blue banner (`info-banner-row`, with Add Channel Account beside it) holds
 * the "Channels for All Agents" switch at its right, for an admin, once the
 * setting has answered; while it is off a sentence follows the banner's.
 *
 * Nested layers (the channel account form, the delete confirmation) hide this dialog from
 * the accessibility tree while open, so wait for them to close before role
 * queries rooted on `dialog`.
 *
 * Under each name sits a line with the row's channel and status, shown only on
 * phones, where those two columns are hidden. The status word and the channel's
 * logo are therefore in the DOM twice per row: read them through `status()` and
 * `logo()`, never with `getByText` or a bare `img` query on a row.
 */
export class ChannelBotsPage {
  readonly page: Page;

  readonly dialog: Locator;
  readonly rail: Locator;
  readonly railButton: Locator;
  /** The page's root, in every state. */
  readonly tab: Locator;
  readonly heading: Locator;
  /** The sentence under the heading. The dialog keeps a second copy for narrow screens, so this is the one on screen. */
  readonly description: Locator;
  /** The blue banner and Add Channel Account beside it. */
  readonly bannerRow: Locator;
  /** The banner's sentence, with `allAgentsNote` after it while Channels for All Agents is off. */
  readonly banner: Locator;
  readonly addBotButton: Locator;
  /** The page's root while it lists channel accounts. */
  readonly table: Locator;
  readonly forbidden: Locator;
  readonly empty: Locator;
  readonly failed: Locator;
  readonly retryButton: Locator;
  readonly rows: Locator;
  readonly loading: Locator;
  readonly nextPageButton: Locator;
  /** "Channels for All Agents", by role and exact name inside the banner row; only for a user who may read the setting. */
  readonly allAgentsSwitch: Locator;
  /** The sentence after the banner's while it is off. */
  readonly allAgentsNote: Locator;
  /** "Turn Off Channels for All Agents", asked before the switch goes off; always the topmost dialog. */
  readonly allAgentsTurnOffDialog: Locator;
  readonly allAgentsTurnOffConfirmButton: Locator;
  readonly allAgentsTurnOffCancelButton: Locator;

  readonly deleteDialog: Locator;
  readonly deleteConfirmButton: Locator;
  readonly deleteError: Locator;

  /** The shared Add Channel Account / Edit Channel Account form. */
  readonly bot: ChannelBotDialog;

  private readonly footerButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.footerButton = new SidebarPage(page).secretsButton;

    this.dialog = page.getByRole('dialog', {
      name: 'Organization settings',
      exact: true,
    });
    this.rail = this.dialog.getByRole('navigation', {
      name: 'Organization settings',
      exact: true,
    });
    this.railButton = this.rail.getByRole('button', {
      name: CHANNEL_BOTS_LABELS.heading,
      exact: true,
    });
    this.heading = this.dialog.getByRole('heading', {
      name: CHANNEL_BOTS_LABELS.heading,
      exact: true,
    });
    this.description = this.dialog
      .getByText(CHANNEL_BOTS_LABELS.description, { exact: true })
      .filter({ visible: true });
    this.tab = this.dialog.getByTestId('channel-bots-tab');
    this.bannerRow = this.tab.getByTestId('info-banner-row');
    // Not exact: with the switch off the paragraph also holds `allAgentsNote`.
    this.banner = this.bannerRow.getByText(CHANNEL_BOTS_LABELS.banner);
    this.addBotButton = this.tab.getByTestId('channels-add-bot');
    this.table = this.tab.getByTestId('channel-bots-table');
    this.forbidden = this.tab.getByTestId('channel-bots-forbidden');
    this.empty = this.table.getByTestId('channel-bots-empty');
    this.failed = this.table.getByTestId('channel-bots-failed');
    this.retryButton = this.table.getByTestId('channel-bots-retry');
    this.rows = this.table.getByTestId(/^channel-bot-row-\d+$/);
    this.loading = this.table.getByText('Loading...', { exact: true });
    this.nextPageButton = this.tab.getByLabel('Go to next page', {
      exact: true,
    });
    this.allAgentsSwitch = this.bannerRow.getByRole('switch', {
      name: CHANNEL_BOTS_LABELS.allAgents,
      exact: true,
    });
    this.allAgentsNote = this.banner.getByText(
      CHANNEL_BOTS_LABELS.allAgentsOffNote,
      { exact: true },
    );
    this.allAgentsTurnOffDialog = page.getByRole('dialog', {
      name: CHANNEL_BOTS_LABELS.allAgentsTurnOffTitle,
      exact: true,
    });
    this.allAgentsTurnOffConfirmButton =
      this.allAgentsTurnOffDialog.getByTestId(
        'channels-all-agents-turn-off-confirm',
      );
    this.allAgentsTurnOffCancelButton = this.allAgentsTurnOffDialog.getByRole(
      'button',
      {
        name: 'Cancel',
        exact: true,
      },
    );

    this.deleteDialog = page.getByRole('dialog', {
      name: CHANNEL_BOTS_LABELS.deleteTitle,
      exact: true,
    });
    this.deleteConfirmButton = this.deleteDialog.getByTestId(
      'channel-bot-delete-confirm',
    );
    this.deleteError = this.deleteDialog.getByTestId(
      'channel-bot-delete-error',
    );

    this.bot = new ChannelBotDialog(page);
  }

  /**
   * Opens the organization dialog from the sidebar footer and lands on Channels.
   * Resolves once the page is mounted (its table, or the 403 sentence).
   */
  async open(): Promise<void> {
    await expect(this.footerButton).toBeVisible({ timeout: 30_000 });
    await this.footerButton.click();
    await expect(this.dialog).toBeVisible({ timeout: 15_000 });
    await this.railButton.click();
    await expect(this.railButton).toHaveAttribute('aria-current', 'page', {
      timeout: 10_000,
    });
    await expect(this.tab).toBeVisible({ timeout: 30_000 });
    await expect(this.table.or(this.forbidden)).toBeVisible({
      timeout: 30_000,
    });
  }

  async close(): Promise<void> {
    await this.dialog
      .getByRole('button', { name: 'Close', exact: true })
      .click();
    await expect(this.dialog).toBeHidden({ timeout: 10_000 });
  }

  /** The row whose Name cell is exactly `name`, on the page currently shown. */
  rowNamed(name: string): Locator {
    return this.rows.filter({
      has: this.page.getByText(name, { exact: true }),
    });
  }

  /**
   * Returns the row named `name`, turning to the page that holds it. Which page
   * that is comes from the API, never from the rows on screen: the list keeps
   * the previous rows visible while a refetch or the next page is on its way,
   * so a row count read from the DOM can be stale. Each turn waits for the
   * response of the page it asked for.
   */
  async findRow(name: string): Promise<Locator> {
    const row = this.rowNamed(name);
    await expect(this.table).toBeVisible();

    let target = 0;
    await expect(async () => {
      for (let pageNumber = 1; pageNumber < 1000; pageNumber += 1) {
        const list = await listChannelBots(this.page, {
          page: pageNumber,
          page_size: CHANNEL_BOTS_PAGE_SIZE,
        });
        if (list.results.some((bot) => bot.label === name)) {
          target = pageNumber;
          return;
        }
        if (list.next_page === null) break;
      }
      throw new Error(
        `No channel account named "${name}" in the organization yet`,
      );
    }).toPass({ timeout: 30_000 });

    for (let current = 1; current < target; current += 1) {
      await expect(this.nextPageButton).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      const answered = this.page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          /\/v1\/channels\/credentials$/.test(
            new URL(response.url()).pathname,
          ) &&
          new URL(response.url()).searchParams.get('page') ===
            String(current + 1),
      );
      await this.nextPageButton.click();
      await answered;
    }
    await expect(row).toBeVisible({ timeout: 30_000 });
    return row;
  }

  row(credentialId: number): Locator {
    return this.table.getByTestId(`channel-bot-row-${credentialId}`);
  }

  status(credentialId: number): Locator {
    return this.table.getByTestId(`channel-bot-status-${credentialId}`);
  }

  /** The channel's logo beside its name, in whichever of the row's two copies the screen width shows. */
  logo(credentialId: number): Locator {
    return this.row(credentialId).locator('img').filter({ visible: true });
  }

  editButton(credentialId: number): Locator {
    return this.table.getByTestId(`channel-bot-row-${credentialId}-edit`);
  }

  deleteButton(credentialId: number): Locator {
    return this.table.getByTestId(`channel-bot-row-${credentialId}-delete`);
  }
}
