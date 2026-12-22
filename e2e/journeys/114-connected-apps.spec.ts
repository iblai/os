/**
 * Journey 114: Profile Channels (iblai-platform#3010)
 *
 * The user's page for linking a chat-app account (Telegram, WhatsApp, Teams)
 * to their platform account with the code an agent sent them, and for
 * unlinking. The page opens with a banner and one "Link Account" button; the
 * button opens a dialog with the Code box. The user menu ("More options") lists
 * "Channels" right under Profile, and the phone Account sheet has the same
 * row; either opens the Profile dialog on that tab. Profile > the dialog's
 * "Channels" tab reaches it too. Behind NEXT_PUBLIC_ENABLE_AGENT_CHANNELS.
 *
 * The code endpoints (POST /v1/channels/identities/preview and
 * POST /v1/channels/identities) are rate limited and never called for real:
 * every checkpoint that sends a code is mocked, and so is every dataset with
 * linked accounts.
 *
 * Checkpoints:
 *  capp-01 flag on: the user menu lists Channels right under Profile;
 *          it opens the Profile dialog on that tab, which the rail lists
 *          between Privacy and Security, with the banner, the Link Account
 *          button and what the real GET /v1/channels/identities returned
 *  capp-02 flag off: no menu item and no Profile rail entry
 *  capp-03 a non-admin user reaches the page the same way
 *  capp-04 (mocked) in the Link Account dialog, Continue with an empty box says "Enter the code." and
 *          sends nothing
 *  capp-05 (mocked) a typed code shows in capitals and is sent to preview
 *          without its spaces or the full stop copied after it
 *  capp-06 (mocked) a good code opens the confirm dialog naming channel,
 *          account and agent; Cancel links nothing
 *  capp-07 (mocked) Link Account redeems, toasts, closes the code dialog and the
 *          new row appears
 *  capp-08 (mocked) a refused code (400), too many tries (429), a forbidden
 *          code (403) and a failed check (500) show their sentences
 *  capp-09 (mocked) a refusal at redeem closes the confirm dialog and reopens
 *          the code dialog with the sentence under the field
 *  capp-10 (mocked) linked accounts are table rows with the app's logo and name,
 *          whole account ID, how long ago each was linked and the
 *          automatic-link sentence
 *  capp-11 (mocked) Unlink asks, then deletes, drops the row and toasts
 *  capp-12 (mocked) a failed unlink says so inside the dialog and keeps the row
 *  capp-13 (mocked) a failed list shows the failed state, Try Again recovers
 *          and the Link Account dialog works meanwhile
 *  capp-14 phone: the Account sheet's Channels row opens the page, its
 *          pill selected
 *  capp-15 phone, flag off: the phone Profile dialog has no Channels
 *          pill and the Account sheet has no Channels row
 *  capp-16 (mocked) closing the Link Account dialog clears what was typed:
 *          open, type, Cancel, open again: empty box, no error
 */
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';
import {
  channelToast,
  orgKey,
  turnAgentChannelsOn,
  turnAgentChannelsOff,
} from '../utils/agent-channels-flag';
import {
  mockChannelsApi,
  mockedLogoUrl,
  type ChannelsMock,
} from '../utils/channels-mock';
import { CONNECTED_APPS_LABELS as L } from '../page-objects/connected-apps.page';

const AGENT_ID = '5b1f6a0e-2f7c-4a4e-9d3b-0c1e8a7d2f11';
const AGENT_NAME = 'Study Buddy';
const CODE = 'AB23CD45';

const IDENTITIES_PREVIEW = '/channels/identities/preview';
const IDENTITIES_REDEEM = /^\/channels\/identities$/;
const TEAMS_SENDER =
  '8f3c2a10-5b7e-4c1d-9a2f-0e6d4b3c2a1f:1d2c3b4a-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

async function turnOn(page: Page) {
  await navigateToMentorApp(page);
  await turnAgentChannelsOn(page);
}

async function mockedPage(
  page: Page,
  connectedApps: { open(): Promise<void> },
) {
  await turnOn(page);
  const mock = await mockChannelsApi(page);
  mock.seedLinkCode({
    code: CODE,
    channel: 'telegram',
    external_id: '5550123',
    agent_id: AGENT_ID,
    agent_name: AGENT_NAME,
  });
  await connectedApps.open();
  return mock;
}

function previewRequests(mock: ChannelsMock) {
  return mock.requestsTo('POST', IDENTITIES_PREVIEW);
}

function redeemRequests(mock: ChannelsMock) {
  return mock.requestsTo('POST', IDENTITIES_REDEEM);
}

test.describe('Journey 114: Profile Channels', () => {
  test.describe('real backend', () => {
    test('capp-01 flag on: the user menu opens Channels, which sits in the Profile rail with the real list', async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      const tenantKey = orgKey(page);
      expect(tenantKey).toBeTruthy();

      await connectedAppsPage.openUserMenu();
      const names = await connectedAppsPage.menuItemNames();
      expect(names.indexOf(L.menuItem)).toBe(names.indexOf('Profile') + 1);

      const listResponse = connectedAppsPage.waitForListResponse();
      await connectedAppsPage.openFromMenu();
      const response = await listResponse;

      const request = response.request();
      expect(new URL(request.url()).pathname.endsWith('/')).toBe(false);
      expect(await request.headerValue('iblai-org')).toBe(tenantKey);

      await expect(connectedAppsPage.railButton).toHaveAttribute(
        'aria-selected',
        'true',
      );
      const rail = await connectedAppsPage.railTabNames();
      const at = rail.indexOf(L.menuItem);
      expect(at).toBeGreaterThan(-1);
      expect(rail[at + 1]).toBe('Security');
      if (rail.includes('Privacy')) expect(rail[at - 1]).toBe('Privacy');

      await expect(connectedAppsPage.banner).toContainText(
        await connectedAppsPage.bannerPattern(),
      );
      await expect(connectedAppsPage.linkOpenButton).toHaveText(L.linkAccount);
      await expect(connectedAppsPage.codeDialog).toHaveCount(0);
      expect(response.status()).toBe(200);
      const body = (await response.json()) as {
        count: number;
        results: { identity_id: number }[];
      };
      if (body.count === 0) {
        await expect(connectedAppsPage.empty).toContainText(L.empty);
      } else {
        await expect(connectedAppsPage.table).toBeVisible();
        for (const row of body.results) {
          await expect(connectedAppsPage.row(row.identity_id)).toBeVisible();
        }
      }
    });

    test('capp-02 flag off: no menu item and no Profile rail entry', async ({
      page,
      connectedAppsPage,
    }) => {
      await navigateToMentorApp(page);
      await turnAgentChannelsOff(page);

      await connectedAppsPage.openUserMenu();
      const names = await connectedAppsPage.menuItemNames();
      expect(names).not.toContain(L.menuItem);

      await connectedAppsPage.profileMenuItem.click();
      await expect(connectedAppsPage.dialog).toBeVisible({ timeout: 15_000 });
      await expect(
        connectedAppsPage.rail.getByRole('tab', {
          name: 'Security',
          exact: true,
        }),
      ).toBeVisible();
      await expect(connectedAppsPage.railButton).toHaveCount(0);
      await expect(connectedAppsPage.root).toHaveCount(0);
    });

    test('capp-03 a non-admin user reaches the page through Profile too', async ({
      nonadminPage,
      nonadminConnectedAppsPage,
    }) => {
      await navigateToMentorApp(nonadminPage);
      await turnAgentChannelsOn(nonadminPage);

      const listResponse = nonadminConnectedAppsPage.waitForListResponse();
      await nonadminConnectedAppsPage.open();
      const response = await listResponse;

      await expect(nonadminConnectedAppsPage.railButton).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(nonadminConnectedAppsPage.linkOpenButton).toBeVisible();
      await nonadminConnectedAppsPage.openCodeDialog();
      await expect(nonadminConnectedAppsPage.continueButton).toBeVisible();
      await nonadminConnectedAppsPage.codeCancelButton.click();
      await expect(nonadminConnectedAppsPage.codeDialog).toBeHidden();
      expect(response.status()).toBe(200);
      const body = (await response.json()) as { count: number };
      await expect(
        body.count === 0
          ? nonadminConnectedAppsPage.empty
          : nonadminConnectedAppsPage.table,
      ).toBeVisible();
    });
  });

  test.describe('mocked code and accounts', () => {
    test('capp-04 (mocked) Continue with an empty box says to enter the code and sends nothing', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.continueButton.click();
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.required,
      );

      await connectedAppsPage.submitCode('   ');
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.required,
      );

      expect(previewRequests(mock)).toHaveLength(0);
      expect(redeemRequests(mock)).toHaveLength(0);
      mock.assertClean();
    });

    test('capp-05 (mocked) a typed code is shown and sent in capitals, without its spaces or the full stop copied after it', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.codeInput.fill('  ab23 cd45.  ');
      await expect(connectedAppsPage.codeInput).toHaveValue('  AB23 CD45.  ');
      await connectedAppsPage.continueButton.click();
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeVisible();

      const sent = previewRequests(mock);
      expect(sent).toHaveLength(1);
      expect(sent[0].body).toEqual({ code: CODE });
      expect(sent[0].headers['iblai-org']).toBe(orgKey(page));
      expect(redeemRequests(mock)).toHaveLength(0);
      mock.assertClean();
    });

    test('capp-06 (mocked) a good code names channel, account and agent and Cancel links nothing', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.submitCode(CODE);
      const confirm = connectedAppsPage.confirmDialog('Telegram');
      await expect(confirm).toBeVisible();
      await expect(confirm).toContainText(
        `This links Telegram account 5550123 to you, so you can chat with ${AGENT_NAME} there.`,
      );
      await expect(confirm).toContainText(
        'Only continue if the agent sent this code to you. Never use a code someone else gave you.',
      );

      await connectedAppsPage.confirmCancelButton('Telegram').click();
      await expect(confirm).toBeHidden();
      await expect(connectedAppsPage.codeDialog).toHaveCount(0);
      await expect(connectedAppsPage.empty).toContainText(L.empty);

      expect(redeemRequests(mock)).toHaveLength(0);
      expect(mock.linkedAccounts).toHaveLength(0);
      mock.assertClean();
    });

    test('capp-07 (mocked) Link Account links, toasts, closes the code dialog and shows the new row', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeVisible();

      const redeemed = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          new URL(response.url()).pathname.endsWith('/v1/channels/identities'),
      );
      await connectedAppsPage.confirmLinkButton('Telegram').click();
      const response = await redeemed;
      expect(response.status()).toBe(201);
      const { identity_id } = (await response.json()) as {
        identity_id: number;
      };

      await expect(
        channelToast(page, L.linked('Telegram', AGENT_NAME)),
      ).toBeVisible();
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeHidden();
      await expect(connectedAppsPage.codeDialog).toHaveCount(0);
      await expect(connectedAppsPage.row(identity_id)).toContainText(
        'Telegram',
      );
      await expect(connectedAppsPage.row(identity_id)).toContainText('5550123');
      expect(redeemRequests(mock)[0].body).toEqual({ code: CODE });
      expect(redeemRequests(mock)[0].headers['iblai-org']).toBe(orgKey(page));
      mock.assertClean();
    });

    test('capp-08 (mocked) a refused code and too many tries show their sentences', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.submitCode('wrongcode');
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.invalid,
      );
      await expect(connectedAppsPage.confirmDialog('Telegram')).toHaveCount(0);

      mock.forceNext('POST', IDENTITIES_PREVIEW, {
        status: 429,
        body: { detail: 'Too many attempts; try again in an hour.' },
      });
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.rateLimited,
      );

      mock.forceNext('POST', IDENTITIES_PREVIEW, {
        status: 403,
        body: { detail: 'A code can only be redeemed by its own user.' },
      });
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.forbidden,
      );

      mock.forceNext('POST', IDENTITIES_PREVIEW, { status: 500 });
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.codeError).toHaveText(L.codeErrors.failed);

      expect(redeemRequests(mock)).toHaveLength(0);
      mock.assertClean();
    });

    test('capp-09 (mocked) a refusal at redeem closes the confirm dialog and reopens the code dialog with the sentence under the field', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeVisible();

      mock.forceNext('POST', IDENTITIES_REDEEM, {
        status: 400,
        body: { code: ['This code is invalid or has expired.'] },
      });
      await connectedAppsPage.confirmLinkButton('Telegram').click();

      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeHidden();
      await expect(connectedAppsPage.codeDialog).toBeVisible();
      await expect(connectedAppsPage.codeError).toHaveText(
        L.codeErrors.invalid,
      );
      await connectedAppsPage.codeCancelButton.click();
      await expect(connectedAppsPage.codeDialog).toBeHidden();
      await expect(connectedAppsPage.empty).toBeVisible();
      expect(mock.linkedAccounts).toHaveLength(0);
      mock.assertClean();
    });

    test('capp-10 (mocked) linked accounts show the channel with its logo, account, how long ago each was linked and the automatic-link sentence', async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      const mock = await mockChannelsApi(page);
      // Under a month, date-fns words the gap in whole days, so the minutes
      // the test takes cannot change the text.
      const daysAgo = (days: number) =>
        new Date(Date.now() - days * 86_400_000).toISOString();
      const paired = mock.seedLinkedAccount({
        channel: 'telegram',
        external_id: '5550123',
        linked_via: 'pairing',
        created_at: daysAgo(20),
      });
      const automatic = mock.seedLinkedAccount({
        channel: 'msteams',
        external_id: TEAMS_SENDER,
        linked_via: 'auto_email',
        created_at: daysAgo(5),
      });
      await connectedAppsPage.open();

      const pairedRow = connectedAppsPage.row(paired.identity_id);
      await expect(pairedRow).toContainText('Telegram');
      await expect(connectedAppsPage.logo(paired.identity_id)).toHaveAttribute(
        'src',
        mockedLogoUrl('telegram'),
      );
      await expect(pairedRow).toContainText('5550123');
      await expect(pairedRow).toContainText('20 days ago');
      await expect(pairedRow).not.toContainText(
        'Linked automatically through your work email.',
      );

      const automaticRow = connectedAppsPage.row(automatic.identity_id);
      await expect(automaticRow).toContainText('Microsoft Teams');
      await expect(
        connectedAppsPage.logo(automatic.identity_id),
      ).toHaveAttribute('src', mockedLogoUrl('msteams'));
      await expect(automaticRow).toContainText(TEAMS_SENDER);
      await expect(automaticRow).toContainText('5 days ago');
      await expect(automaticRow).toContainText(
        'Linked automatically through your work email.',
      );
      mock.assertClean();
    });

    test('capp-11 (mocked) Unlink asks, deletes, drops the row and toasts', async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      const mock = await mockChannelsApi(page);
      const account = mock.seedLinkedAccount({
        channel: 'telegram',
        external_id: '5550123',
      });
      await connectedAppsPage.open();

      await expect(
        connectedAppsPage.unlinkButton(account.identity_id),
      ).toHaveAccessibleName('Unlink Telegram 5550123');
      await connectedAppsPage.unlinkButton(account.identity_id).click();
      await expect(connectedAppsPage.unlinkDialog).toBeVisible();
      await expect(connectedAppsPage.unlinkDialog).toContainText(
        L.unlinkBody('Telegram', '5550123'),
      );

      const deleted = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          new URL(response.url()).pathname.endsWith(
            `/v1/channels/identities/${account.identity_id}`,
          ),
      );
      await connectedAppsPage.unlinkConfirmButton.click();
      const deleteResponse = await deleted;
      expect(deleteResponse.status()).toBe(204);
      expect(await deleteResponse.request().headerValue('iblai-org')).toBe(
        orgKey(page),
      );

      await expect(
        channelToast(page, 'Telegram account unlinked'),
      ).toBeVisible();
      await expect(connectedAppsPage.unlinkDialog).toBeHidden();
      await expect(connectedAppsPage.row(account.identity_id)).toHaveCount(0);
      await expect(connectedAppsPage.empty).toBeVisible();
      mock.assertClean();
    });

    test('capp-12 (mocked) a failed unlink says so inside the dialog and keeps the row', async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      const mock = await mockChannelsApi(page);
      const account = mock.seedLinkedAccount({
        channel: 'telegram',
        external_id: '5550123',
      });
      await connectedAppsPage.open();

      mock.forceNext('DELETE', /^\/channels\/identities\/\d+$/, {
        status: 500,
      });
      await connectedAppsPage.unlinkButton(account.identity_id).click();
      await connectedAppsPage.unlinkConfirmButton.click();

      await expect(
        connectedAppsPage.unlinkDialog.getByRole('alert'),
      ).toHaveText('The account could not be unlinked. Try again.');
      await connectedAppsPage.unlinkDialog
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await expect(connectedAppsPage.unlinkDialog).toBeHidden();
      await expect(connectedAppsPage.row(account.identity_id)).toBeVisible();
      expect(mock.linkedAccounts).toHaveLength(1);
      mock.assertClean();
    });

    test('capp-13 (mocked) a failed list shows the failed state, Try Again recovers and the Link Account dialog still works', async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      const mock = await mockChannelsApi(page);
      const account = mock.seedLinkedAccount({
        channel: 'telegram',
        external_id: '5550123',
      });
      mock.seedLinkCode({
        code: CODE,
        channel: 'telegram',
        external_id: '5550124',
        agent_id: AGENT_ID,
        agent_name: AGENT_NAME,
      });
      mock.forceNext('GET', /^\/channels\/identities$/, { status: 500 });
      await connectedAppsPage.open();

      await expect(connectedAppsPage.failed).toContainText(L.loadFailed);
      await expect(connectedAppsPage.retryButton).toHaveText(L.tryAgain);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.submitCode(CODE);
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeVisible();
      await connectedAppsPage.confirmCancelButton('Telegram').click();
      await expect(connectedAppsPage.confirmDialog('Telegram')).toBeHidden();

      await connectedAppsPage.retryButton.click();
      await expect(connectedAppsPage.row(account.identity_id)).toBeVisible();
      await expect(connectedAppsPage.failed).toHaveCount(0);
      mock.assertClean();
    });

    test('capp-16 (mocked) closing the Link Account dialog clears what was typed', async ({
      page,
      connectedAppsPage,
    }) => {
      const mock = await mockedPage(page, connectedAppsPage);

      await connectedAppsPage.openCodeDialog();
      await connectedAppsPage.codeInput.fill('half typed');
      await connectedAppsPage.codeCancelButton.click();
      await expect(connectedAppsPage.codeDialog).toBeHidden();

      await connectedAppsPage.openCodeDialog();
      await expect(connectedAppsPage.codeInput).toHaveValue('');
      await expect(connectedAppsPage.codeError).toHaveCount(0);
      expect(previewRequests(mock)).toHaveLength(0);
      mock.assertClean();
    });
  });

  test.describe('phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    const sheet = (page: Page) => page.getByTestId('account-sheet');

    async function openSheet(page: Page) {
      const picture = page.getByRole('button', { name: /^More options/ });
      await expect(picture).toBeVisible({ timeout: 30_000 });
      await picture.click();
      await expect(sheet(page)).toBeVisible();
      await expect(sheet(page)).toHaveAccessibleName('Account');
    }

    test("capp-14 phone: the Account sheet's Channels row opens the page", async ({
      page,
      connectedAppsPage,
    }) => {
      await turnOn(page);
      await openSheet(page);

      await connectedAppsPage.openFromAccountSheet(sheet(page));

      await expect(connectedAppsPage.mobileRailButton).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(connectedAppsPage.linkOpenButton).toBeVisible();
      await connectedAppsPage.openCodeDialog();
      await expect(connectedAppsPage.continueButton).toBeVisible();
    });

    test('capp-15 phone, flag off: no Channels pill in Profile and no row in the Account sheet', async ({
      page,
      connectedAppsPage,
    }) => {
      await navigateToMentorApp(page);
      await turnAgentChannelsOff(page);
      await openSheet(page);

      await expect(
        sheet(page).getByRole('button', { name: /^Notifications/ }),
      ).toBeVisible();
      await expect(
        sheet(page).getByRole('button', { name: L.menuItem }),
      ).toHaveCount(0);

      await sheet(page).getByRole('button', { name: 'View Profile' }).click();
      await expect(connectedAppsPage.dialog).toBeVisible({ timeout: 15_000 });
      await expect(
        connectedAppsPage.mobileRail.getByRole('tab', {
          name: 'Security',
          exact: true,
        }),
      ).toBeVisible();
      await expect(connectedAppsPage.mobileRailButton).toHaveCount(0);
    });
  });
});
