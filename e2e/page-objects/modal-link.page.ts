import { type Locator, type Page, expect } from '@playwright/test';
import { waitForPageReady } from '../utils/resilient';

export type LinkedModal =
  | { name: 'invite_user' }
  | { name: 'create_mentor' }
  | { name: 'settings' }
  | { name: 'edit_mentor'; tab?: string }
  | { name: string };

/**
 * `?modal=` links (iblai-platform#3133): a link opens a window only when the
 * check that shows its normal entry point passes. Wraps building such a link,
 * opening it (fresh load or in-app) and the window each name opens.
 */
export class ModalLinkPage {
  readonly page: Page;
  readonly createDialog: Locator;
  readonly settingsDialog: Locator;
  readonly editDialog: Locator;
  readonly inviteDialog: Locator;
  readonly anyDialog: Locator;
  readonly noAgentDialog: Locator;
  readonly toasts: Locator;
  readonly userModeSwitch: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createDialog = page.getByRole('dialog', { name: /create.*agent/i });
    this.settingsDialog = page.getByRole('dialog', {
      name: 'Settings',
      exact: true,
    });
    this.editDialog = page
      .getByRole('dialog')
      .filter({ hasText: 'Edit Agent' });
    this.inviteDialog = page.getByRole('dialog', { name: /invite users/i });
    this.anyDialog = page.getByRole('dialog');
    this.noAgentDialog = page.getByRole('alertdialog', {
      name: 'No Agent Selected',
    });
    this.toasts = page.locator('[data-sonner-toast]');
    this.userModeSwitch = page.getByLabel(/user mode/i).first();
  }

  dialogFor(name: string): Locator {
    switch (name) {
      case 'invite_user':
        return this.inviteDialog;
      case 'create_mentor':
        return this.createDialog;
      case 'settings':
        return this.settingsDialog;
      default:
        return this.editDialog;
    }
  }

  /** The agent page's own path plus query: other params first, `modal` last. */
  link(
    agentPath: string,
    modals: LinkedModal[],
    extra: Record<string, string> = {},
  ): string {
    const params = new URLSearchParams(extra);
    params.set('modal', JSON.stringify(modals));
    return `${agentPath}?${params.toString()}`;
  }

  async openFresh(url: string): Promise<void> {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(this.page);
  }

  /**
   * Follows a link without reloading, so the app's Redux state (the Admin
   * view switch) survives; a full load would reset it to Admin view.
   */
  async openInApp(url: string): Promise<void> {
    await this.page.evaluate((target) => {
      window.history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, url);
  }

  /** Names left in the URL's `modal` stack, empty once the param is gone. */
  modalNames(): string[] {
    const raw = new URL(this.page.url()).searchParams.get('modal');
    if (!raw) return [];
    return (JSON.parse(raw) as { name: string }[]).map((m) => m.name);
  }

  queryParam(key: string): string | null {
    return new URL(this.page.url()).searchParams.get(key);
  }

  /** The Edit Agent panel of one tab, visible once that tab is showing. */
  editPanel(tab: string): Locator {
    return this.editDialog.locator(`#panel-${tab}`);
  }

  hasModalParam(): boolean {
    return new URL(this.page.url()).searchParams.has('modal');
  }

  /** The app drops a refused entry from the URL once its check settled. */
  async expectModalParamRemoved(): Promise<void> {
    await expect
      .poll(() => this.hasModalParam(), {
        message: '`modal` should be removed from the URL',
        timeout: 30_000,
      })
      .toBe(false);
  }

  /** Nothing opened, the link's `modal` is gone and no error toast shows. */
  async expectRefused(): Promise<void> {
    await this.expectModalParamRemoved();
    await expect(this.anyDialog).toHaveCount(0);
    await expect(this.noAgentDialog).toHaveCount(0);
    await expect(this.toasts).toHaveCount(0);
  }

  async close(dialog: Locator): Promise<void> {
    await this.page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0, { timeout: 10_000 });
  }

  /**
   * The nav-bar switch is labelled "User mode enabled" (checked) in the
   * default Admin view and "User mode disabled" once the admin is viewing the
   * app as a user.
   */
  async setUserView(on: boolean): Promise<void> {
    const sw = this.userModeSwitch;
    await expect(sw).toBeVisible({ timeout: 15_000 });
    const inUserView = (await sw.getAttribute('aria-checked')) !== 'true';
    if (inUserView !== on) await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', String(!on), {
      timeout: 10_000,
    });
  }
}
