import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { waitForPageReady } from '../utils/resilient';
import { navigateToMentorApp, checkAdminStatus } from '../utils/auth';
import { SidebarPage } from '../page-objects/sidebar.page';
import {
  ModalLinkPage,
  type LinkedModal,
} from '../page-objects/modal-link.page';

/**
 * Journey 123: ?modal= links respect who may open the window (iblai-platform#3133)
 *
 * A `?modal=[{"name":"..."}]` link opens a window only when the check that
 * shows its normal entry point passes (invite_user = Invites, create_mentor =
 * New Agent, settings = My Agents, edit_mentor / add_prompt = Edit Agent).
 * A refused entry is removed from the URL (other params kept) with no toast;
 * an allowed entry in the same stack stays. An admin in User view counts as a
 * non-admin. Windows the app opens itself are not re-checked.
 *
 * Every refusal asserts the outcome that differs from before the fix: no
 * window AND `modal` gone from the URL.
 *
 * Checkpoints: mla-01 non-admin refused per window name, mla-02 non-admin
 * refused per Edit Agent tab, mla-03 non-admin keeps the allowed entry of a
 * mixed stack, mla-04 Back and Forward after the rewrite reopen nothing,
 * mla-05 admin gets the right window for each link, mla-06 admin gets the
 * right Edit Agent tab, mla-07 admin keeps other params and drops only the
 * unknown entry of a stack, mla-08 admin in User view refused then Admin view
 * opens the same links, mla-09 admin sidebar entry points still open and keep
 * their URL, mla-10 unknown name dropped for both roles, mla-11 a link
 * waiting on platform permissions is held whole, and on a tenant with an
 * active mentor domain the app asks for them itself: can_invite opens
 * Invites, no can_invite or an HTTP 500 refuses invite_user, mla-12 non-admin edit_mentor opens on a tab their Edit
 * Agent menu shows, mla-13 refused for a tab the menu does not show, mla-14
 * add_prompt allowed where Prompts shows, mla-15 an analytics-only grant does
 * not open Edit Agent, mla-16 admin Back and Forward after a User view switch
 * reopen nothing, mla-17 admin back in Admin view still opens New Agent,
 * mla-18 add_prompt refused without write access to suggested_prompts,
 * mla-19 a link with no tab or a tab that no longer exists needs the Settings tab.
 */

const NON_ADMIN_LINKS: { label: string; modal: LinkedModal }[] = [
  { label: 'invite_user', modal: { name: 'invite_user' } },
  { label: 'create_mentor', modal: { name: 'create_mentor' } },
  { label: 'settings', modal: { name: 'settings' } },
  { label: 'edit_mentor', modal: { name: 'edit_mentor' } },
  { label: 'add_prompt', modal: { name: 'add_prompt' } },
];

const EDIT_TABS = ['settings', 'prompts', 'llm'];

// What the LLM and Prompts tabs need (lib/mentor-segments.ts rbacResource).
const SETUP_TAB_GRANTS = {
  'llms/': { list: true },
  'prompts/': { list: true },
  '': { view_prompts_menu: true },
};

function agentPath(page: Page): string {
  return new URL(page.url()).pathname;
}

function tenantKeyOf(page: Page): string {
  return new URL(page.url()).pathname.split('/')[2];
}

test.describe('Journey 123: ?modal= link access', () => {
  test.describe('non-admin', () => {
    test.beforeEach(async ({ nonadminPage }) => {
      await navigateToMentorApp(nonadminPage);
      test.skip(
        await checkAdminStatus(nonadminPage),
        'Requires the non-admin account',
      );
    });

    for (const { label, modal } of NON_ADMIN_LINKS) {
      test(`mla-01: non-admin opens a ${label} link, no window opens, \`modal\` leaves the URL, other params stay, no error toast`, async ({
        nonadminPage,
      }) => {
        const links = new ModalLinkPage(nonadminPage);
        const path = agentPath(nonadminPage);

        await links.openFresh(
          links.link(path, [modal], { keep: 'yes', other: 'two' }),
        );
        await links.expectRefused();
        expect(links.queryParam('keep')).toBe('yes');
        expect(links.queryParam('other')).toBe('two');
        expect(agentPath(nonadminPage)).toBe(path);
      });
    }

    for (const tab of EDIT_TABS) {
      test(`mla-02: non-admin opens an edit_mentor link for the ${tab} tab, no Edit Agent window opens and \`modal\` leaves the URL`, async ({
        nonadminPage,
      }) => {
        const links = new ModalLinkPage(nonadminPage);
        await links.openFresh(
          links.link(agentPath(nonadminPage), [{ name: 'edit_mentor', tab }], {
            keep: 'yes',
          }),
        );
        await links.expectRefused();
        await expect(links.editDialog).toHaveCount(0);
        expect(links.queryParam('keep')).toBe('yes');
      });
    }

    test('mla-03: non-admin opens a stack of no_mentor_selected and invite_user, the allowed window opens and only the refused entry leaves the URL', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      await links.openFresh(
        links.link(
          agentPath(nonadminPage),
          [{ name: 'no_mentor_selected' }, { name: 'invite_user' }],
          { keep: 'yes' },
        ),
      );
      await expect(links.noAgentDialog).toBeVisible({ timeout: 30_000 });
      await expect(links.inviteDialog).toHaveCount(0);
      expect(links.modalNames()).toEqual(['no_mentor_selected']);
      expect(links.queryParam('keep')).toBe('yes');
      await expect(links.toasts).toHaveCount(0);
    });

    test('mla-04: after a refused link is rewritten, Back lands on the page before it and Forward on the clean URL, and neither reopens the window', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      const path = agentPath(nonadminPage);
      const before = nonadminPage.url();

      await links.openFresh(links.link(path, [{ name: 'invite_user' }]));
      await links.expectRefused();
      const cleaned = nonadminPage.url();

      await nonadminPage.goBack({ waitUntil: 'domcontentloaded' });
      await expect.poll(() => nonadminPage.url()).toBe(before);
      expect(links.hasModalParam()).toBe(false);
      await expect(links.anyDialog).toHaveCount(0);

      await nonadminPage.goForward({ waitUntil: 'domcontentloaded' });
      await expect.poll(() => nonadminPage.url()).toBe(cleaned);
      expect(links.hasModalParam()).toBe(false);
      await expect(links.anyDialog).toHaveCount(0);
    });

    test('mla-10: non-admin opens a link with an unknown name, nothing opens and it leaves the URL', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      await links.openFresh(
        links.link(agentPath(nonadminPage), [{ name: 'not_a_real_modal' }], {
          keep: 'yes',
        }),
      );
      await links.expectRefused();
      expect(links.queryParam('keep')).toBe('yes');
    });

    test('mla-11: non-admin opens a stack of no_mentor_selected and invite_user while platform permissions are still pending, nothing opens and both entries stay in the URL, then once they arrive the No Agent window opens, no invite window shows and only no_mentor_selected is left', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      const { held, release } = await links.holdPlatformPermissions();

      await nonadminPage.goto(
        links.link(agentPath(nonadminPage), [
          { name: 'no_mentor_selected' },
          { name: 'invite_user' },
        ]),
        { waitUntil: 'domcontentloaded' },
      );
      await expect.poll(held, { timeout: 30_000 }).toBeGreaterThan(0);
      await waitForPageReady(nonadminPage);
      await expect(links.anyDialog).toHaveCount(0);
      expect(links.modalNames()).toEqual(['no_mentor_selected', 'invite_user']);

      await release();
      await expect(links.noAgentDialog).toBeVisible({ timeout: 30_000 });
      await expect(links.inviteDialog).toHaveCount(0);
      await expect
        .poll(() => links.modalNames(), { timeout: 15_000 })
        .toEqual(['no_mentor_selected']);
      await expect(links.toasts).toHaveCount(0);
    });

    const activeDomainCases: {
      label: string;
      answer: { status?: number; canInvite?: boolean };
      opens: boolean;
      retried?: boolean;
    }[] = [
      {
        label:
          'the app asks for platform permissions itself and the answer grants can_invite, the Invites window opens and invite_user stays in the URL',
        answer: { canInvite: true },
        opens: true,
      },
      {
        label:
          'the app asks for platform permissions itself and the answer lacks can_invite, no window opens and invite_user leaves the URL with other params kept',
        answer: { canInvite: false },
        opens: false,
      },
      {
        label:
          'the app asks for platform permissions itself and the request fails with HTTP 500, the link is refused and does not hang, other params kept',
        answer: { status: 500 },
        opens: false,
        retried: true,
      },
    ];
    for (const { label, answer, opens, retried } of activeDomainCases) {
      test(`mla-11: non-admin on a tenant with an active mentor domain opens an invite_user link, ${label}`, async ({
        nonadminPage,
      }) => {
        // The data layer retries a failing request with backoff before it
        // gives up, so a 500 is refused only after about 30 seconds.
        if (retried) test.setTimeout(150_000);
        const links = new ModalLinkPage(nonadminPage);
        const tenantKey = tenantKeyOf(nonadminPage);
        const { rewritten } = await links.mockActiveMentorDomain(tenantKey);
        const { answered } = await links.mockPlatformPermissions(
          tenantKey,
          answer,
        );

        await links.openFresh(
          links.link(agentPath(nonadminPage), [{ name: 'invite_user' }], {
            keep: 'yes',
          }),
        );
        expect(rewritten()).toBeGreaterThan(0);
        if (opens) {
          await expect(links.inviteDialog).toBeVisible({ timeout: 30_000 });
          expect(links.modalNames()).toEqual(['invite_user']);
        } else {
          await links.expectRefused(retried ? 90_000 : undefined);
        }
        expect(answered()).toBeGreaterThan(0);
        expect(links.queryParam('keep')).toBe('yes');
      });
    }

    test('mla-12: non-admin opens an edit_mentor link for the llm tab on an agent where the menu shows LLM (grants mocked), and Edit Agent opens on that tab', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      await links.mockAgentGrants(tenantKeyOf(nonadminPage), SETUP_TAB_GRANTS);
      await links.openFresh(
        links.link(
          agentPath(nonadminPage),
          [{ name: 'edit_mentor', tab: 'llm' }],
          { keep: 'yes' },
        ),
      );
      await expect(links.editDialog).toBeVisible({ timeout: 30_000 });
      await expect(links.editPanel('llm')).toBeVisible({ timeout: 30_000 });
      expect(links.modalNames()).toEqual(['edit_mentor']);
      expect(links.queryParam('keep')).toBe('yes');
    });

    for (const tab of ['audit_log', 'api']) {
      test(`mla-13: non-admin opens an edit_mentor link for the ${tab} tab that their Edit Agent menu does not show, no window opens and \`modal\` leaves the URL`, async ({
        nonadminPage,
      }) => {
        const links = new ModalLinkPage(nonadminPage);
        await links.mockAgentGrants(
          tenantKeyOf(nonadminPage),
          SETUP_TAB_GRANTS,
        );
        await links.openFresh(
          links.link(agentPath(nonadminPage), [{ name: 'edit_mentor', tab }], {
            keep: 'yes',
          }),
        );
        await links.expectRefused();
        await expect(links.editDialog).toHaveCount(0);
        expect(links.queryParam('keep')).toBe('yes');
      });
    }

    test('mla-14: non-admin opens add_prompt links on an agent where the menu shows Prompts (grants mocked), add_prompt stays in the URL and the Add New Prompt window opens', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      const path = agentPath(nonadminPage);
      await links.mockAgentGrants(tenantKeyOf(nonadminPage), SETUP_TAB_GRANTS);

      // The unknown entry leaves once the check settled; add_prompt stays.
      await links.openFresh(
        links.link(path, [
          { name: 'add_prompt' },
          { name: 'not_a_real_modal' },
        ]),
      );
      await expect
        .poll(() => links.modalNames(), { timeout: 30_000 })
        .toEqual(['add_prompt']);
      await expect(links.toasts).toHaveCount(0);

      await links.openFresh(
        links.link(path, [
          { name: 'edit_mentor', tab: 'prompts' },
          { name: 'add_prompt' },
        ]),
      );
      await expect(links.addPromptDialog).toBeVisible({ timeout: 30_000 });
      expect(links.modalNames()).toEqual(['edit_mentor', 'add_prompt']);
    });

    test('mla-18: non-admin granted Prompts but with no write access to suggested prompts opens an add_prompt link, no Add New Prompt window opens and add_prompt leaves the URL while Edit Agent opens', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      await links.mockAgentGrants(tenantKeyOf(nonadminPage), SETUP_TAB_GRANTS, {
        read: true,
        write: false,
      });
      await links.openFresh(
        links.link(agentPath(nonadminPage), [
          { name: 'edit_mentor', tab: 'prompts' },
          { name: 'add_prompt' },
        ]),
      );
      await expect(links.editPanel('prompts')).toBeVisible({ timeout: 30_000 });
      await expect
        .poll(() => links.modalNames(), { timeout: 30_000 })
        .toEqual(['edit_mentor']);
      await expect(links.addPromptDialog).toHaveCount(0);
      await expect(links.toasts).toHaveCount(0);
    });

    for (const tab of ['tools', undefined]) {
      test(`mla-19: non-admin granted LLM and Prompts but not Settings opens an edit_mentor link ${tab ? `naming a tab that no longer exists (${tab})` : 'with no tab'}, no Edit Agent window opens (it would open on Settings) and \`modal\` leaves the URL`, async ({
        nonadminPage,
      }) => {
        const links = new ModalLinkPage(nonadminPage);
        await links.mockAgentGrants(
          tenantKeyOf(nonadminPage),
          SETUP_TAB_GRANTS,
        );
        await links.openFresh(
          links.link(agentPath(nonadminPage), [{ name: 'edit_mentor', tab }]),
        );
        await links.expectRefused();
        await expect(links.editDialog).toHaveCount(0);
      });
    }

    test('mla-19: non-admin granted Settings too opens an edit_mentor link naming a tab that no longer exists (tools), Edit Agent opens on the Settings panel and the link stays in the URL', async ({
      nonadminPage,
    }) => {
      const links = new ModalLinkPage(nonadminPage);
      await links.mockAgentGrants(tenantKeyOf(nonadminPage), {
        ...SETUP_TAB_GRANTS,
        '': { view_prompts_menu: true, show_settings: true },
      });
      await links.openFresh(
        links.link(agentPath(nonadminPage), [
          { name: 'edit_mentor', tab: 'tools' },
        ]),
      );
      await expect(links.editDialog).toBeVisible({ timeout: 30_000 });
      await expect(links.editPanel('settings')).toBeVisible({
        timeout: 30_000,
      });
      expect(links.modalNames()).toEqual(['edit_mentor']);
    });

    for (const modal of [
      { name: 'edit_mentor' },
      { name: 'edit_mentor', tab: 'analytics' },
    ] as LinkedModal[]) {
      const tab = (modal as { tab?: string }).tab;
      test(`mla-15: non-admin whose only agent grant is view_analytics opens an edit_mentor link ${tab ? `for the ${tab} tab` : 'with no tab'}, no Edit Agent window opens and \`modal\` leaves the URL`, async ({
        nonadminPage,
      }) => {
        const links = new ModalLinkPage(nonadminPage);
        await links.mockAgentGrants(tenantKeyOf(nonadminPage), {
          '': { view_analytics: true },
        });
        await links.openFresh(
          links.link(agentPath(nonadminPage), [modal], {
            keep: 'yes',
          }),
        );
        await links.expectRefused();
        await expect(links.editDialog).toHaveCount(0);
        expect(links.queryParam('keep')).toBe('yes');
      });
    }
  });

  test.describe('admin', () => {
    test.beforeEach(async ({ page }) => {
      await navigateToMentorApp(page);
      test.skip(!(await checkAdminStatus(page)), 'Requires admin access');
    });

    test("mla-05: admin opens each link and gets that link's own window with its content, and the link stays in the URL with other params", async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      const path = agentPath(page);

      await links.openFresh(
        links.link(path, [{ name: 'invite_user' }], { keep: 'yes' }),
      );
      await expect(links.inviteDialog).toBeVisible({ timeout: 30_000 });
      await expect(
        links.inviteDialog.getByText('Invite Users').first(),
      ).toBeVisible();
      expect(links.modalNames()).toEqual(['invite_user']);
      expect(links.queryParam('keep')).toBe('yes');
      await links.close(links.inviteDialog);

      await links.openFresh(
        links.link(path, [{ name: 'create_mentor' }], { keep: 'yes' }),
      );
      await expect(links.createDialog).toBeVisible({ timeout: 30_000 });
      await expect(
        links.createDialog.getByRole('heading', { name: 'Create Agent' }),
      ).toBeVisible();
      await expect(
        links.createDialog.locator('#create-agent-name'),
      ).toBeVisible();
      expect(links.modalNames()).toEqual(['create_mentor']);
      expect(links.queryParam('keep')).toBe('yes');
      await links.close(links.createDialog);

      await links.openFresh(
        links.link(path, [{ name: 'settings' }], { keep: 'yes' }),
      );
      await expect(links.settingsDialog).toBeVisible({ timeout: 30_000 });
      await expect(
        links.settingsDialog
          .getByText('Showing the list of agents available in your tenant')
          .last(),
      ).toBeVisible();
      expect(links.modalNames()).toEqual(['settings']);
      expect(links.queryParam('keep')).toBe('yes');
      await links.close(links.settingsDialog);
    });

    for (const tab of EDIT_TABS) {
      test(`mla-06: admin opens an edit_mentor link for the ${tab} tab and Edit Agent opens on that tab`, async ({
        page,
      }) => {
        const links = new ModalLinkPage(page);
        await links.openFresh(
          links.link(agentPath(page), [{ name: 'edit_mentor', tab }], {
            keep: 'yes',
          }),
        );
        await expect(links.editDialog).toBeVisible({ timeout: 30_000 });
        await expect(links.editPanel(tab)).toBeVisible({ timeout: 30_000 });
        expect(links.modalNames()).toEqual(['edit_mentor']);
        expect(links.queryParam('keep')).toBe('yes');
        await links.close(links.editDialog);
      });
    }

    test('mla-07: admin opens a stack of an unknown name and create_mentor, the Create Agent window opens and only the unknown entry leaves the URL', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      await links.openFresh(
        links.link(
          agentPath(page),
          [{ name: 'not_a_real_modal' }, { name: 'create_mentor' }],
          { keep: 'yes' },
        ),
      );
      await expect(links.createDialog).toBeVisible({ timeout: 30_000 });
      await expect
        .poll(() => links.modalNames(), { timeout: 15_000 })
        .toEqual(['create_mentor']);
      expect(links.queryParam('keep')).toBe('yes');
      await links.close(links.createDialog);
    });

    test('mla-08: admin in User view opens each link in-app and nothing opens, then in Admin view the same links open', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      const path = agentPath(page);
      const cases: {
        modal: LinkedModal;
        dialog: () => typeof links.anyDialog;
      }[] = [
        { modal: { name: 'invite_user' }, dialog: () => links.inviteDialog },
        { modal: { name: 'create_mentor' }, dialog: () => links.createDialog },
        { modal: { name: 'settings' }, dialog: () => links.settingsDialog },
        {
          modal: { name: 'edit_mentor', tab: 'settings' },
          dialog: () => links.editDialog,
        },
      ];

      await links.setUserView(true);
      try {
        for (const { modal } of cases) {
          await links.openInApp(links.link(path, [modal], { keep: 'yes' }));
          await links.expectRefused();
          expect(links.queryParam('keep')).toBe('yes');
        }
      } finally {
        await page.keyboard.press('Escape');
        await links.setUserView(false);
      }

      for (const { modal, dialog } of cases) {
        await links.openInApp(links.link(path, [modal]));
        await expect(dialog()).toBeVisible({ timeout: 30_000 });
        await links.close(dialog());
      }
    });

    test('mla-09: admin clicks New Agent, My Agents and Invites in the sidebar and each window still opens, with its own entry in the URL', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      const sidebar = new SidebarPage(page);
      await sidebar.ensureExpanded();
      await sidebar.expandSection('Agents');

      await sidebar.newMentorButton.click();
      await expect(links.createDialog).toBeVisible({ timeout: 15_000 });
      expect(links.modalNames()).toEqual(['create_mentor']);
      await links.close(links.createDialog);

      await sidebar.sidebar
        .getByRole('button', { name: 'My Agents', exact: true })
        .click();
      await expect(links.settingsDialog).toBeVisible({ timeout: 15_000 });
      expect(links.modalNames()).toEqual(['settings']);
      await links.close(links.settingsDialog);

      const { dialog } = await sidebar.openInvites();
      await expect(dialog).toBeVisible();
      await links.close(dialog);
    });

    test('mla-10: admin opens a link with an unknown name, nothing opens and it leaves the URL', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      await links.openFresh(
        links.link(agentPath(page), [{ name: 'not_a_real_modal' }], {
          keep: 'yes',
        }),
      );
      await links.expectRefused();
      expect(links.queryParam('keep')).toBe('yes');
    });

    test('mla-16: admin opens New Agent from the sidebar, closes it, switches to User view, then Back and Forward open nothing and `modal` is not in the URL', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      const sidebar = new SidebarPage(page);
      await sidebar.ensureExpanded();
      await sidebar.expandSection('Agents');

      await sidebar.newMentorButton.click();
      await expect(links.createDialog).toBeVisible({ timeout: 15_000 });
      expect(links.modalNames()).toEqual(['create_mentor']);
      await links.close(links.createDialog);

      // Client-side only: a reload would reset User view to Admin view.
      await links.setUserView(true);
      try {
        await page.goBack({ waitUntil: 'commit' });
        await expect(links.anyDialog).toHaveCount(0);
        await links.expectModalParamRemoved();

        await page.goForward({ waitUntil: 'commit' });
        await expect(links.anyDialog).toHaveCount(0);
        await links.expectModalParamRemoved();
        await expect(links.toasts).toHaveCount(0);
      } finally {
        await links.setUserView(false);
      }
    });

    test('mla-17: admin switches to User view and back to Admin view and the sidebar New Agent still opens its window with its own URL entry', async ({
      page,
    }) => {
      const links = new ModalLinkPage(page);
      const sidebar = new SidebarPage(page);
      await sidebar.ensureExpanded();
      await sidebar.expandSection('Agents');

      await sidebar.newMentorButton.click();
      await expect(links.createDialog).toBeVisible({ timeout: 15_000 });
      await links.close(links.createDialog);

      await links.setUserView(true);
      await links.setUserView(false);

      await sidebar.ensureExpanded();
      await sidebar.expandSection('Agents');
      await sidebar.newMentorButton.click();
      await expect(links.createDialog).toBeVisible({ timeout: 15_000 });
      expect(links.modalNames()).toEqual(['create_mentor']);
      await links.close(links.createDialog);
    });
  });
});
