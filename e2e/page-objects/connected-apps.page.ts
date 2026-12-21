import {
  expect,
  type Locator,
  type Page,
  type Response,
} from '@playwright/test';

export const CONNECTED_APPS_LABELS = {
  menuItem: 'Channels',
  code: 'Code',
  continue: 'Continue',
  linkAccount: 'Link Account',
  empty: 'No linked accounts yet.',
  loadFailed: 'Your linked accounts could not be loaded.',
  tryAgain: 'Try Again',
  codeErrors: {
    required: 'Enter the code.',
    invalid:
      "This code didn't work. It may be mistyped or for another organization. Check it and try again. Codes last an hour. After that, message the agent for a new one.",
    rateLimited: 'Too many tries. Wait up to an hour, then try again.',
    forbidden: "This code can't be used from this account.",
    failed: 'The code could not be checked. Try again.',
  },
  confirmTitle: (channel: string) => `Link Your ${channel} Account?`,
  confirmLink: 'Link Account',
  linked: (channel: string, agent: string) =>
    `${channel} linked. Go back to ${channel} and send your message to ${agent} again.`,
  cancel: 'Cancel',
  unlinkTitle: 'Unlink Account',
  unlink: 'Unlink',
  unlinkBody: (channel: string, account: string) =>
    `Unlink ${channel} account ${account}? This organization's agents there will no longer know it's you. To link it again, message an agent there and enter the code it sends.`,
} as const;

/**
 * The user's Channels page: the SDK `ConnectedAppsTab`
 * (`@iblai/web-containers`), the "Channels" entry of the Account group in
 * the "User Profile" dialog. While the flag is on, the nav bar's user menu
 * ("More options") lists "Channels" right under "Profile"
 * (`user-menu-connected-apps`), and the phone Account sheet has the same row
 * above Account (`account-sheet-connected-apps`); either opens the dialog on
 * this tab. Profile > the dialog's "Channels" tab reaches it too. Every
 * member, admin or not, has it while the flag is on. Only the active tab is
 * mounted (`connectedApps-tabpanel`).
 *
 * The page opens with a banner and one "Link Account" button
 * (`connected-apps-link-open`). That button opens the code dialog, also titled
 * "Link Account", which holds the Code box, its error line and Continue. A good
 * code closes it and opens the "Link Your {channel} Account?" confirm dialog.
 * Three controls read "Link Account" (banner button, code dialog title, confirm
 * dialog's primary button): use the test ids for buttons, role and exact name
 * for dialogs.
 *
 * The code, confirm and unlink dialogs portal to the body on top of the profile
 * dialog and hide it from the accessibility tree while open.
 *
 * Needs `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS` on (`agent-channels-flag.ts`).
 * Works for `page` and, built on `nonadminPage`, for the non-admin.
 */
export class ConnectedAppsPage {
  readonly page: Page;

  readonly userMenuButton: Locator;

  readonly dialog: Locator;
  readonly closeButton: Locator;
  readonly rail: Locator;
  readonly railButton: Locator;
  readonly mobileRail: Locator;
  readonly mobileRailButton: Locator;

  readonly root: Locator;
  readonly banner: Locator;
  readonly linkOpenButton: Locator;
  readonly codeDialog: Locator;
  readonly codeInput: Locator;
  readonly codeCancelButton: Locator;
  readonly continueButton: Locator;
  readonly codeError: Locator;
  readonly table: Locator;
  readonly empty: Locator;
  readonly failed: Locator;
  readonly retryButton: Locator;

  readonly menu: Locator;
  readonly menuItems: Locator;
  readonly profileMenuItem: Locator;
  readonly connectedAppsMenuItem: Locator;
  readonly railTabs: Locator;

  readonly unlinkDialog: Locator;
  readonly unlinkConfirmButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.userMenuButton = page.getByRole('button', { name: 'More options' });

    this.dialog = page.getByRole('dialog', {
      name: 'User Profile',
      exact: true,
    });
    this.closeButton = this.dialog.getByRole('button', {
      name: 'Close',
      exact: true,
    });
    this.rail = this.dialog.getByRole('navigation', {
      name: 'Profile tabs',
      exact: true,
    });
    this.railButton = this.rail.getByRole('tab', {
      name: CONNECTED_APPS_LABELS.menuItem,
      exact: true,
    });

    this.mobileRail = this.dialog.getByRole('navigation', {
      name: 'Profile tabs mobile',
      exact: true,
    });
    this.mobileRailButton = this.mobileRail.getByRole('tab', {
      name: CONNECTED_APPS_LABELS.menuItem,
      exact: true,
    });

    this.root = this.dialog.getByTestId('connected-apps-tab');
    this.banner = this.root.getByTestId('info-banner-row');
    this.linkOpenButton = this.root.getByTestId('connected-apps-link-open');
    this.codeDialog = page.getByRole('dialog', {
      name: CONNECTED_APPS_LABELS.linkAccount,
      exact: true,
    });
    this.codeInput = this.codeDialog.getByTestId('connected-apps-code');
    this.codeCancelButton = this.codeDialog.getByRole('button', {
      name: CONNECTED_APPS_LABELS.cancel,
      exact: true,
    });
    this.continueButton = this.codeDialog.getByTestId(
      'connected-apps-continue',
    );
    this.codeError = this.codeDialog.getByTestId('connected-apps-code-error');
    this.table = this.root.getByTestId('connected-apps-table');
    this.empty = this.root.getByTestId('connected-apps-empty');
    this.failed = this.root.getByTestId('connected-apps-failed');
    this.retryButton = this.root.getByTestId('connected-apps-retry');

    this.menu = page.getByRole('menu');
    this.menuItems = this.menu.getByRole('menuitem');
    this.profileMenuItem = this.menu.getByRole('menuitem', {
      name: 'Profile',
      exact: true,
    });
    this.connectedAppsMenuItem = this.menu.getByTestId(
      'user-menu-connected-apps',
    );
    this.railTabs = this.rail.getByRole('tab');

    this.unlinkDialog = page.getByRole('dialog', {
      name: CONNECTED_APPS_LABELS.unlinkTitle,
      exact: true,
    });
    this.unlinkConfirmButton = this.unlinkDialog.getByRole('button', {
      name: CONNECTED_APPS_LABELS.unlink,
      exact: true,
    });
  }

  /** The confirm dialog, named after the channel the preview returned. */
  confirmDialog(channelName: string): Locator {
    return this.page.getByRole('dialog', {
      name: CONNECTED_APPS_LABELS.confirmTitle(channelName),
      exact: true,
    });
  }

  confirmLinkButton(channelName: string): Locator {
    return this.confirmDialog(channelName).getByRole('button', {
      name: CONNECTED_APPS_LABELS.confirmLink,
      exact: true,
    });
  }

  confirmCancelButton(channelName: string): Locator {
    return this.confirmDialog(channelName).getByRole('button', {
      name: CONNECTED_APPS_LABELS.cancel,
      exact: true,
    });
  }

  /**
   * The banner's sentence as the page shows it: it names the organization
   * unless its name was never set (a 32-character generated key), then it
   * leaves the name out.
   */
  async bannerPattern(): Promise<RegExp> {
    const raw = await this.page.evaluate(() =>
      window.localStorage.getItem('current_tenant'),
    );
    let name = '';
    try {
      name =
        (JSON.parse(raw ?? '{}') as { platform_name?: string }).platform_name ??
        '';
    } catch {
      name = '';
    }
    const named = name !== '' && !/^[a-z0-9]{32}$/i.test(name);
    const organization = named
      ? ` from ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`
      : '(?: from .+)?';
    return new RegExp(
      `To chat with an agent${organization} in a chat app, message it there first\\. It replies with a code\\. Select Link Account and enter the code within one hour\\. Once linked, send /new in that chat to start a new conversation\\.`,
    );
  }

  /** The "Link Account" banner button: opens the code dialog and waits for it. */
  async openCodeDialog(): Promise<void> {
    await this.linkOpenButton.click();
    await expect(this.codeDialog).toBeVisible({ timeout: 10_000 });
    await expect(this.codeInput).toBeVisible();
  }

  async openUserMenu(): Promise<void> {
    await expect(this.userMenuButton).toBeVisible({ timeout: 30_000 });
    await this.userMenuButton.click();
    await expect(this.menu).toBeVisible({ timeout: 10_000 });
  }

  /** The user menu's item names, top to bottom. */
  async menuItemNames(): Promise<string[]> {
    await expect(this.profileMenuItem).toBeVisible();
    return (await this.menuItems.allInnerTexts()).map((name) => name.trim());
  }

  /** The profile dialog's rail entries, top to bottom (Privacy is not always there). */
  async railTabNames(): Promise<string[]> {
    await expect(
      this.rail.getByRole('tab', { name: 'Security', exact: true }),
    ).toBeVisible();
    return (await this.railTabs.allInnerTexts()).map((name) => name.trim());
  }

  /** In the open code dialog: fills the box and presses Continue. */
  async submitCode(code: string): Promise<void> {
    await this.codeInput.fill(code);
    await this.continueButton.click();
  }

  /** Opens Profile from the user menu and waits for the dialog. */
  async openProfile(): Promise<void> {
    // The menu can still be animating in when its item is clicked, which
    // detaches the item; reopen and click again until the dialog shows.
    await expect(async () => {
      if (!(await this.profileMenuItem.isVisible())) await this.openUserMenu();
      await this.profileMenuItem.click({ timeout: 3_000 });
      await expect(this.dialog).toBeVisible({ timeout: 10_000 });
    }).toPass({ timeout: 45_000 });
  }

  /** User menu > Profile > the rail's Channels tab; waits for the page. */
  async open(): Promise<void> {
    await this.openProfile();
    await this.railButton.click();
    await expect(this.root).toBeVisible({ timeout: 30_000 });
  }

  /** User menu > Channels; waits for the page. */
  async openFromMenu(): Promise<void> {
    // Same animating-menu retry as openProfile.
    await expect(async () => {
      if (!(await this.connectedAppsMenuItem.isVisible()))
        await this.openUserMenu();
      await this.connectedAppsMenuItem.click({ timeout: 3_000 });
      await expect(this.dialog).toBeVisible({ timeout: 10_000 });
    }).toPass({ timeout: 45_000 });
    await expect(this.root).toBeVisible({ timeout: 30_000 });
  }

  /** On a phone: the open Account sheet's Channels row; waits for the page. */
  async openFromAccountSheet(sheet: Locator): Promise<void> {
    await sheet.getByTestId('account-sheet-connected-apps').click();
    await expect(this.dialog).toBeVisible({ timeout: 15_000 });
    await expect(this.root).toBeVisible({ timeout: 30_000 });
  }

  async close(): Promise<void> {
    await this.closeButton.click();
    await expect(this.dialog).toBeHidden({ timeout: 10_000 });
  }

  /** Waits for the page's own list request: GET .../v1/channels/identities. */
  waitForListResponse(): Promise<Response> {
    return this.page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        /\/v1\/channels\/identities\/?$/.test(new URL(response.url()).pathname),
      { timeout: 45_000 },
    );
  }

  /** A table row; its ID, linked time and automatic sentence appear twice (phone line + cell), so assert on the row text. */
  row(identityId: number): Locator {
    return this.table.getByTestId(`connected-apps-row-${identityId}`);
  }

  /** The channel's logo, before its name in the App cell. */
  logo(identityId: number): Locator {
    return this.row(identityId).locator('img');
  }

  /** The row's icon button; its accessible name is "Unlink {channel} {id}". */
  unlinkButton(identityId: number): Locator {
    return this.table.getByTestId(`connected-apps-unlink-${identityId}`);
  }
}
