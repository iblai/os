import {
  type Locator,
  type Page,
  type Response,
  expect,
} from '@playwright/test';

export const CHAT_ON_CHANNELS_LABELS = {
  channels: 'Channels',
  title: (channel: string) => `Chat on ${channel}`,
  openAndSend: (channel: string) => `Open ${channel} and send any message.`,
  codeHint: 'If the agent replies with a code, enter it under Channels.',
  connectedApps: 'Channels',
  slackApp: 'This opens the Slack app.',
  textNumber: (number: string) => `Text ${number} from your phone.`,
  openIn: (channel: string) => `Open in ${channel}`,
  openInMessages: 'Open in Messages',
  cancel: 'Cancel',
  close: 'Close',
  sms: 'SMS',
  aiApps: ['Claude', 'ChatGPT', 'Gemini', 'Copilot'],
  aiAppDescription: (app: string) =>
    `Add this agent to ${app} once, then chat with it there.`,
  agentLink: 'Agent Link',
  guide: 'Step-by-step guide with pictures',
  copyLink: 'Copy Link',
  copied: 'Copied',
} as const;

const L = CHAT_ON_CHANNELS_LABELS;

/** Path of the request the composer sends: GET {dm}/v1/agents/{agentId}/channels/links. */
const CHANNEL_LINKS_PATH = /\/v1\/agents\/[^/]+\/channels\/links$/;

/**
 * The "Channels" row of the composer's "+" menu: the SDK `ComposerPlusMenu`
 * (`@iblai/web-containers`), the last row after MCP, with one entry per app
 * where the user can also chat with the agent. It exists only while the "+"
 * menu is open, and only once GET /v1/agents/{agentId}/channels/links answers
 * with a link that can be opened; never in embed, on a project, for a visitor
 * who is not signed in, or with `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS` off
 * (`agent-channels-flag.ts`). The links are asked for as the composer mounts,
 * so every chat has the row, not only a new one. Claude, ChatGPT, Gemini and
 * Copilot head the row whatever the flag, so a signed-in user always has it.
 *
 * Desktop: a Radix dropdown whose "Channels" row (`composer-channels-trigger`,
 * a menuitem) opens a submenu (`composer-channels-menu`, role menu named
 * "Channels") of menuitems. Phones: a bottom sheet (`composer-plus-sheet`)
 * whose "Channels" row (a button) turns the sheet to a page
 * (`composer-channels-menu`) of buttons. The two layouts never exist at once.
 *
 * An app either opens the chat at once (`window.open` for an https link the
 * user has linked) or, once the menu has closed, the "Chat on {channel}" popup,
 * the SDK `ChatOnChannelDialog`, a Radix alert dialog named by its title. Its
 * Open button sets `window.location` for `slack:` and `sms:` links, which would
 * leave the page: tests never press it for those. `recordOpenedLinks` replaces
 * `window.open` so an https link is recorded instead of opened.
 *
 * Works for `page` and `nonadminPage` alike.
 */
export class ChatOnChannelsPage {
  readonly page: Page;

  readonly welcome: Locator;
  readonly composer: Locator;
  /** The "+" trigger (`composer-plus-button`); focus returns here after the popup. */
  readonly plusButton: Locator;
  /** The open desktop dropdown. */
  readonly plusMenu: Locator;
  /** The open phone sheet. */
  readonly plusSheet: Locator;
  /** The "Channels" row of whichever "+" menu is open. */
  readonly channelsRow: Locator;
  /** The desktop submenu, by role and name; the sheet page is separate. */
  readonly channelsSubmenu: Locator;
  readonly channelsSheetPage: Locator;
  /** The open apps list, whichever layout shows it. */
  readonly channelsMenu: Locator;
  /** Every app in the open list, in order. */
  readonly apps: Locator;
  /** Claude, ChatGPT, Gemini and Copilot, at the top of the open list. */
  readonly aiApps: Locator;
  /** The retired "Chat on" row under the welcome message. */
  readonly legacyRow: Locator;
  /** Any "Chat on {channel}" popup, whatever its channel. */
  readonly anyDialog: Locator;
  readonly toasts: Locator;

  constructor(page: Page) {
    this.page = page;
    this.welcome = page.getByTestId('chat-empty-state');
    // By id, as `ChatPage.getComposerTextarea()`: its role turns from textbox
    // to combobox once the agent's skills load, so a role lookup races them.
    this.composer = page.locator('#chat-input-textarea');
    this.plusButton = page.getByTestId('composer-plus-button');
    this.plusMenu = page.getByTestId('composer-plus-menu');
    this.plusSheet = page.getByTestId('composer-plus-sheet');
    this.channelsRow = this.plusMenu
      .getByTestId('composer-channels-trigger')
      .or(this.plusSheet.getByTestId('composer-channels-trigger'));
    this.channelsSubmenu = page.getByRole('menu', { name: L.channels });
    this.channelsSheetPage = this.plusSheet.getByTestId(
      'composer-channels-menu',
    );
    this.channelsMenu = this.channelsSubmenu.or(this.channelsSheetPage);
    const channelApp = '[data-testid^="composer-channel-"]';
    this.apps = this.channelsSubmenu
      .locator(channelApp)
      .or(this.channelsSheetPage.locator(channelApp));
    const aiApp = '[data-testid^="composer-ai-app-"]';
    this.aiApps = this.channelsSubmenu
      .locator(aiApp)
      .or(this.channelsSheetPage.locator(aiApp));
    this.legacyRow = page.getByTestId('chat-on-channels');
    this.anyDialog = page.getByRole('alertdialog', {
      name: new RegExp(`^${L.title('')}`),
    });
    this.toasts = page.locator('[data-sonner-toast]');
  }

  /** One app in the open list, by the name users see ("Telegram", "SMS"). */
  app(channelName: string): Locator {
    return this.channelsSubmenu
      .getByRole('menuitem', { name: channelName, exact: true })
      .or(
        this.channelsSheetPage.getByRole('button', {
          name: channelName,
          exact: true,
        }),
      );
  }

  /** The app's logo; it has no accessible name of its own. */
  logo(channelName: string): Locator {
    return this.app(channelName).locator('img');
  }

  /** Every row of the open desktop dropdown, in order (Channels is the last). */
  get plusMenuRows(): Locator {
    return this.plusMenu.getByRole('menuitem');
  }

  /**
   * Opens the "+" menu and waits until it shows. The dropdown hides its own
   * trigger from the accessibility tree while open, so the trigger is found by
   * test id and a menu that is already open is left alone.
   */
  async openPlusMenu(): Promise<void> {
    const open = this.plusMenu.or(this.plusSheet);
    await expect(this.plusButton).toBeVisible({ timeout: 30_000 });
    await expect(async () => {
      if (!(await open.isVisible())) await this.plusButton.click();
      await expect(open).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
  }

  async closePlusMenu(): Promise<void> {
    const open = this.plusMenu.or(this.plusSheet);
    await expect(async () => {
      await this.page.keyboard.press('Escape');
      await expect(open).toBeHidden({ timeout: 1_000 });
    }).toPass({ timeout: 10_000 });
  }

  /**
   * Opens "+" › Channels. Waits for the row to appear, as it does only once
   * the links have loaded, then opens the list (a click opens the desktop
   * submenu and turns the phone sheet to its page).
   */
  async openChannelsMenu(): Promise<void> {
    // On a phone the sheet has turned to its Channels page, which has no row.
    if (await this.channelsMenu.isVisible()) return;
    await this.openPlusMenu();
    await expect(this.channelsRow).toBeVisible({ timeout: 30_000 });
    await expect(async () => {
      if (!(await this.channelsMenu.isVisible())) {
        await this.channelsRow.click({ timeout: 2_000 });
      }
      await expect(this.channelsMenu).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
  }

  /**
   * "+" › Channels › the app. The submenu can close while it animates in, and
   * a click on an element that has gone is not delivered, so the whole path
   * (open the menu, find the app, click it) is retried until the click lands.
   */
  async pick(channelName: string): Promise<void> {
    await expect(async () => {
      await this.openChannelsMenu();
      await this.app(channelName).click({ timeout: 3_000 });
    }).toPass({ timeout: 45_000 });
  }

  /**
   * Asserts the open "+" menu has no Channels row. A menu with no other rows
   * is not rendered at all, which is also "no row", so a missing "+" passes.
   */
  async expectNoChannelsRow(): Promise<void> {
    let hasPlus = false;
    try {
      await this.plusButton.waitFor({ state: 'visible', timeout: 10_000 });
      hasPlus = true;
    } catch {
      hasPlus = false;
    }
    if (hasPlus) {
      await this.openPlusMenu();
      await expect(this.channelsRow).toHaveCount(0);
      await this.closePlusMenu();
    }
    await expect(this.legacyRow).toHaveCount(0);
  }

  /**
   * Asserts the open "+" menu lists no agent channel: its Channels row holds
   * only Claude, ChatGPT, Gemini and Copilot.
   */
  async expectNoChannelApps(): Promise<void> {
    await this.openChannelsMenu();
    await expect(this.aiApps).toHaveText([...L.aiApps]);
    await expect(this.apps).toHaveCount(0);
    await this.closePlusMenu();
    await expect(this.legacyRow).toHaveCount(0);
  }

  dialog(channelName: string): Locator {
    return this.page.getByRole('alertdialog', {
      name: L.title(channelName),
      exact: true,
    });
  }

  /** "Open in {channel}", or "Open in Messages" for SMS on a phone. */
  openButton(channelName: string, label = L.openIn(channelName)): Locator {
    return this.dialog(channelName).getByRole('button', {
      name: label,
      exact: true,
    });
  }

  cancelButton(channelName: string): Locator {
    return this.dialog(channelName).getByRole('button', {
      name: L.cancel,
      exact: true,
    });
  }

  closeButton(channelName: string): Locator {
    return this.dialog(channelName).getByRole('button', {
      name: L.close,
      exact: true,
    });
  }

  /** The in-text "Channels" link: closes the popup and opens Profile on that tab. */
  connectedAppsLink(channelName: string): Locator {
    return this.dialog(channelName).getByRole('button', {
      name: L.connectedApps,
      exact: true,
    });
  }

  /**
   * From the next load of the page on, `window.open` records its arguments
   * and opens nothing, so an app never takes the test away from the chat.
   */
  async recordOpenedLinks(): Promise<void> {
    await this.page.addInitScript(() => {
      const opened: unknown[][] = [];
      (window as unknown as { __chatOnOpened: unknown[][] }).__chatOnOpened =
        opened;
      window.open = ((...args: unknown[]) => {
        opened.push(args);
        return null;
      }) as typeof window.open;
    });
  }

  /** Every `window.open(url, target, features)` call since the page loaded. */
  openedLinks(): Promise<unknown[][]> {
    return this.page.evaluate(
      () =>
        (window as unknown as { __chatOnOpened?: unknown[][] })
          .__chatOnOpened ?? [],
    );
  }

  /** Waits for the composer's own links request to be answered. */
  waitForLinksResponse(): Promise<Response> {
    return this.page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        CHANNEL_LINKS_PATH.test(new URL(response.url()).pathname),
      { timeout: 60_000 },
    );
  }

  /** Whether the page can be scrolled sideways. */
  scrollsSideways(): Promise<boolean> {
    return this.page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth > root.clientWidth;
    });
  }
}
