import { type Locator, type Page, type Route, expect } from '@playwright/test';
import { waitForPageReady } from '../utils/resilient';

/** A database id no real agent has, so the mocked grants stand alone. */
const MOCK_AGENT_DB_ID = 987654;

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
  readonly addPromptDialog: Locator;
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
    this.addPromptDialog = page.getByRole('dialog', {
      name: /add new prompt/i,
    });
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
  async expectModalParamRemoved(timeout = 30_000): Promise<void> {
    await expect
      .poll(() => this.hasModalParam(), {
        message: '`modal` should be removed from the URL',
        timeout,
      })
      .toBe(false);
  }

  /** Nothing opened, the link's `modal` is gone and no error toast shows. */
  async expectRefused(timeout?: number): Promise<void> {
    await this.expectModalParamRemoved(timeout);
    await expect(this.anyDialog).toHaveCount(0);
    await expect(this.noAgentDialog).toHaveCount(0);
    await expect(this.toasts).toHaveCount(0);
  }

  /**
   * Holds the platform-scoped RBAC permissions request open forever, the way
   * it never answers on a tenant with an active mentor domain. The mentor-
   * scoped request still goes through. Returns how many were held, so a test
   * can prove the premise. Register before navigating.
   */
  async holdPlatformPermissions(): Promise<{
    held: () => number;
    release: () => Promise<void>;
  }> {
    const pending: Route[] = [];
    await this.page.route(
      (url) => url.pathname.includes('/api/core/rbac/permissions/check'),
      async (route) => {
        const resources: string[] =
          route.request().postDataJSON()?.resources ?? [];
        if (resources.some((r) => /^\/platforms\/[^/]+\/$/.test(r))) {
          pending.push(route);
          return;
        }
        await route.continue();
      },
    );
    return {
      held: () => pending.length,
      release: async () => {
        for (const route of pending.splice(0)) await route.continue();
      },
    };
  }

  /**
   * Answers the platform-scoped RBAC permissions request itself: a grant
   * map for `/platforms/<tenant>/`, or an HTTP error when `status` is not
   * 200. Returns how many requests it answered, so a test can prove the app
   * asked. Register before navigating.
   */
  async mockPlatformPermissions(
    tenantKey: string,
    answer: { status?: number; canInvite?: boolean },
  ): Promise<{ answered: () => number }> {
    let answered = 0;
    await this.page.route(
      (url) => url.pathname.includes('/api/core/rbac/permissions/check'),
      async (route) => {
        const resources: string[] =
          route.request().postDataJSON()?.resources ?? [];
        if (!resources.some((r) => /^\/platforms\/[^/]+\/$/.test(r))) {
          await route.continue();
          return;
        }
        answered += 1;
        const status = answer.status ?? 200;
        if (status !== 200) {
          await route.fulfill({ status, json: { detail: 'mocked failure' } });
          return;
        }
        await route.fulfill({
          json: {
            [`/platforms/${tenantKey}/`]: { can_invite: !!answer.canInvite },
          },
        });
      },
    );
    return { answered: () => answered };
  }

  /**
   * Rewrites the tenants list so the tenant's metadata says it has an active
   * mentor domain, the path on which the SDK never loads platform
   * permissions. Returns how many responses were rewritten. Register before
   * navigating.
   */
  async mockActiveMentorDomain(
    tenantKey: string,
  ): Promise<{ rewritten: () => number }> {
    let rewritten = 0;
    await this.page.route(
      (url) => url.pathname.endsWith('/api/core/users/platforms/'),
      async (route) => {
        if (route.request().method() !== 'GET') {
          await route.continue();
          return;
        }
        const response = await route.fetch();
        const json = await response.json();
        const list: { key?: string; metadata?: Record<string, unknown> }[] =
          Array.isArray(json) ? json : (json.results ?? []);
        for (const tenant of list) {
          if (tenant.key !== tenantKey) continue;
          const metadata = { ...(tenant.metadata ?? {}) } as Record<
            string,
            any
          >;
          metadata.spa_domains = {
            ...(metadata.spa_domains ?? {}),
            mentor: { active: true, domain: 'mentor.e2e.invalid' },
          };
          tenant.metadata = metadata;
          rewritten += 1;
        }
        await route.fulfill({ response, json });
      },
    );
    return { rewritten: () => rewritten };
  }

  /**
   * Makes the agent the page landed on look like one where the non-admin has
   * exactly these grants, whatever the account really has: the mentor
   * settings response becomes a minimal 200 (the real one can be a 403 for
   * the default agent) whose field permissions let the Setup tabs through,
   * and the mentor-scoped RBAC response is rewritten to carry only
   * `grants`, keyed by resource suffix (`''` is the agent itself). Register
   * before navigating.
   */
  async mockAgentGrants(
    tenantKey: string,
    grants: Record<string, Record<string, boolean>>,
    suggestedPrompts: { read: boolean; write: boolean } = {
      read: true,
      write: true,
    },
  ): Promise<void> {
    await this.page.route(
      (url) => /\/users\/[^/]+\/mentors\/[^/]+\/settings\/$/.test(url.pathname),
      async (route) => {
        if (route.request().method() !== 'GET') {
          await route.continue();
          return;
        }
        await route.fulfill({
          json: {
            mentor_id: MOCK_AGENT_DB_ID,
            platform_key: tenantKey,
            mentor_visibility: 'viewable_by_anyone',
            permissions: {
              field: {
                llm_provider: { read: true },
                system_prompt: { read: true },
                mentor_name: { read: true },
                suggested_prompts: suggestedPrompts,
              },
            },
          },
        });
      },
    );
    await this.page.route(
      (url) => url.pathname.includes('/api/core/rbac/permissions/check'),
      async (route) => {
        const resources: string[] =
          route.request().postDataJSON()?.resources ?? [];
        if (!resources.some((r) => /^\/mentors\/\d+\/$/.test(r))) {
          await route.continue();
          return;
        }
        const response = await route.fetch();
        const json = (await response.json()) as Record<string, unknown>;
        for (const key of Object.keys(json)) {
          if (/^\/mentors\/\d+\//.test(key)) delete json[key];
        }
        for (const [suffix, fields] of Object.entries(grants)) {
          json[`/mentors/${MOCK_AGENT_DB_ID}/${suffix}`] = fields;
        }
        await route.fulfill({ response, json });
      },
    );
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
