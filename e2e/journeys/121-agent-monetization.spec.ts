import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import type { EditMentorPage } from '../page-objects/edit-mentor/edit-mentor.page';
import {
  checkAdminStatus,
  getPlatformContext,
  navigateToMentorApp,
  waitForStableMentorUrl,
} from '../utils/auth';
import {
  AGENT_NAME,
  CHECKOUT_URL,
  PAYWALL_ID,
  blockSignOut,
  guardBillingWrites,
  mockAccessCheck,
  mockCheckout,
  mockMySubscriptions,
  mockPaywall,
  mockPaywallsList,
  mockPrice,
  mockStripeConnect,
  mockSubscription,
  paywallConfig,
  readMonetizationGate,
  readSignedInEmail,
  stubStripeCheckout,
} from '../utils/monetization-mock';
import { isVisibleWithin } from '../utils/resilient';

/**
 * Journey 121 — Agent Monetization.
 *
 * Selling an agent through the billing API, from both sides. A buyer who has
 * not bought an agent gets its plans dialog and a banner, pays through Stripe
 * Checkout and, back from it, is told it worked without being signed out;
 * Profile › Purchases lists what they bought. A seller connects the
 * organization's Stripe account and prices the agent in Edit Agent › Billing ›
 * Monetization, and finds everything on sale in Account › Monetization.
 *
 * The local app talks to the production backend, so nothing here may reach
 * billing or Stripe: every test registers `guardBillingWrites` first (it aborts
 * any billing or Stripe Connect write that is not mocked), answers what it
 * needs from `utils/monetization-mock.ts` and stands in for Stripe Checkout
 * with a stub page. The seller tests use the account's existing agent and
 * never create one.
 *
 * Skips: the whole journey when the tenant does not sell
 * (`enable_monetization`, off on the CI tenant); the Edit Agent tests without
 * admin access; the seller tests without the `#can_sell_items` permission, and
 * the Account tests for a non-admin without RBAC.
 */

const NOT_SELLING =
  'Monetization is not activated on this tenant (enable_monetization is off)';
const PLAN = mockPrice().name;
const PRICE = '$12.50/month';
const BANNER = `Get access to start chatting with ${AGENT_NAME}`;
const CHECKOUT_LINK = new RegExp(`/buy/${PAYWALL_ID}$`);
const PURCHASE_PARAMS = ['email', 'platform_key', 'subscription_id'];
const LISTED_ITEM_ID = 'e2e-paid-agent';

test.describe.configure({ timeout: 300_000 });

function agentPath(tenantKey: string, mentorId: string): string {
  return `/platform/${tenantKey}/${mentorId}`;
}

async function openAgentPage(
  page: Page,
  tenantKey: string,
  mentorId: string,
  query = '',
): Promise<void> {
  await page.goto(`${agentPath(tenantKey, mentorId)}${query}`, {
    waitUntil: 'domcontentloaded',
    timeout: 120_000,
  });
}

function toast(page: Page, text: string | RegExp): Locator {
  return page.locator('[data-sonner-toast]', { hasText: text }).first();
}

function plansDialog(page: Page, name = PLAN): Locator {
  return page.getByRole('dialog', { name, exact: true });
}

async function waitForAccessCheck(
  checked: string[],
  mentorId: string,
): Promise<void> {
  await expect
    .poll(() => checked.includes(mentorId), { timeout: 60_000 })
    .toBe(true);
}

async function waitForSettledAgentPage(page: Page): Promise<void> {
  // An open modal would take the navbar out of the accessibility tree.
  await expect(
    page.getByRole('button', { name: 'Selected agent dropdown button' }),
  ).toBeVisible({ timeout: 60_000 });
  await waitForStableMentorUrl(page);
}

async function expectNoPaywall(
  page: Page,
  checked: string[],
  mentorId: string,
): Promise<void> {
  await waitForAccessCheck(checked, mentorId);
  await waitForSettledAgentPage(page);
  await expect(
    page.getByRole('button', { name: 'Pay', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(/Get access to start chatting with/)).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: 'Purchase Now' })).toHaveCount(
    0,
  );
}

function purchaseParamsIn(url: string): string[] {
  const { searchParams } = new URL(url);
  return PURCHASE_PARAMS.filter((key) => searchParams.has(key));
}

function signedIn(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      !!(
        window.sessionStorage.getItem('axd_token') ??
        window.localStorage.getItem('axd_token')
      ),
  );
}

function billingBody(editMentorPage: EditMentorPage): Locator {
  return editMentorPage.dialog.getByTestId('spend-caps-tab-body');
}

/** The section mounts on first view: register its mocks before calling this. */
async function showMonetization(
  editMentorPage: EditMentorPage,
): Promise<Locator> {
  const body = billingBody(editMentorPage);
  const section = body.getByTestId('billing-section-monetization');
  await section.click();
  await expect(section).toHaveAttribute('data-state', 'active');
  return body;
}

/** Account › Monetization through its link, the one Stripe returns to. */
async function openAccountMonetization(
  page: Page,
  tenantKey: string,
  mentorId: string,
): Promise<Locator> {
  await openAgentPage(page, tenantKey, mentorId, '?profileTab=monetization');
  const account = page.getByRole('dialog', { name: 'User Profile' });
  await expect(account).toBeVisible({ timeout: 60_000 });
  const entry = account
    .getByRole('navigation', { name: 'Organization settings', exact: true })
    .getByRole('button', { name: 'Monetization', exact: true });
  test.skip(
    !(await isVisibleWithin(entry, 30_000)),
    'Account has no Monetization tab: it needs admin access, or the #can_sell_items permission under RBAC',
  );
  await expect(entry).toHaveAttribute('aria-current', 'page');
  await expect(
    account.getByRole('heading', { name: 'Monetization', exact: true }),
  ).toBeVisible();
  return account;
}

test.describe('Journey 121: Agent Monetization', () => {
  test.beforeEach(async ({ page }) => {
    await guardBillingWrites(page);
    // Landing grants access, so the account's own agent never shows a paywall.
    await mockAccessCheck(page);
    await navigateToMentorApp(page);
    const { enabled } = await readMonetizationGate(page);
    test.skip(!enabled, NOT_SELLING);
  });

  test.describe('Buyer', () => {
    test('mon-01: user opens an agent sold at one price and the plans dialog shows that price with a Pay button', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [mockPrice()]);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page);
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      await expect(dialog).toHaveAccessibleDescription(
        `Get access to ${AGENT_NAME}`,
      );
      await expect(dialog.getByText(PRICE, { exact: true })).toBeVisible();
      await expect(dialog.getByText('Secure checkout')).toBeVisible();
      await expect(
        dialog.getByRole('button', { name: 'Pay', exact: true }),
      ).toBeEnabled();
    });

    test('mon-02: user opens an agent sold at two prices and chooses between their cards', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [
        mockPrice({ features: ['Unlimited chats'] }),
        mockPrice({
          id: 'price_e2e_yearly',
          name: 'E2E Yearly',
          amount: '120.50',
          interval: 'year',
          stripe_price_id: 'price_1E2EYearly',
          sort_order: 1,
        }),
      ]);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page, 'Choose your plan');
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      await expect(dialog).toHaveAccessibleDescription(
        `Get access to ${AGENT_NAME}`,
      );
      await expect(dialog.getByRole('heading', { name: PLAN })).toBeVisible();
      await expect(dialog.getByText(PRICE, { exact: true })).toBeVisible();
      await expect(dialog.getByText('This includes:')).toBeVisible();
      await expect(dialog.getByText('Unlimited chats')).toBeVisible();
      await expect(
        dialog.getByRole('heading', { name: 'E2E Yearly' }),
      ).toBeVisible();
      await expect(
        dialog.getByText('$120.50/year', { exact: true }),
      ).toBeVisible();
      await expect(
        dialog.getByRole('button', { name: 'Pay', exact: true }),
      ).toHaveCount(2);
    });

    test('mon-03: user closes the plans dialog and the banner across the top reopens it with Purchase Now', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [mockPrice()]);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page);
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      const banners = page.locator('#top-banner-component');
      await expect(banners.first()).toBeVisible({ timeout: 30_000 });
      // The credits banner, when on, stays on top until it is closed.
      const creditsBanner = banners.filter({ hasNotText: BANNER });
      if ((await creditsBanner.count()) > 0) {
        await creditsBanner
          .getByRole('button', { name: 'Close banner' })
          .click();
      }
      const banner = banners.filter({ hasText: BANNER });
      await expect(banner).toBeVisible({ timeout: 30_000 });
      await banner.getByRole('button', { name: 'Purchase Now' }).click();
      await expect(dialog).toBeVisible();
    });

    test('mon-04: user pays and leaves for Stripe Checkout with the price and this page as the way back', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [mockPrice()]);
      const checkout = await mockCheckout(page);
      await stubStripeCheckout(page);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page);
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      const appOrigin = new URL(page.url()).origin;
      const release = checkout.hold();
      await dialog.getByRole('button', { name: 'Pay', exact: true }).click();
      await expect(
        dialog.getByRole('button', { name: 'Redirecting...' }),
      ).toBeDisabled();
      await expect.poll(() => checkout.requests.length).toBe(1);
      release();

      await page.waitForURL(CHECKOUT_URL, { timeout: 30_000 });
      await expect(
        page.getByRole('heading', { name: 'Stripe Checkout stub' }),
      ).toBeVisible();
      expect(checkout.requests).toHaveLength(1);
      const [{ path, body }] = checkout.requests;
      expect(path).toContain(
        `/api/billing/platforms/${tenantKey}/items/mentor/${mentorId}/checkout/`,
      );
      expect(body.price_id).toBe(mockPrice().id);
      expect(body.cancel_url).toBe(body.success_url);
      const returnUrl = new URL(String(body.success_url));
      expect(returnUrl.origin).toBe(appOrigin);
      expect(returnUrl.pathname).toBe(agentPath(tenantKey, mentorId));
    });

    test('mon-05: user whose checkout fails is asked to try again, with Pay ready again', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [mockPrice()]);
      const checkout = await mockCheckout(page, 'error');
      await stubStripeCheckout(page);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page);
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      const pay = dialog.getByRole('button', { name: 'Pay', exact: true });
      await pay.click();
      await expect(
        toast(page, "Couldn't start checkout. Try again."),
      ).toBeVisible({ timeout: 30_000 });
      await expect(pay).toBeEnabled();
      await expect(dialog).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(agentPath(tenantKey, mentorId));
      expect(checkout.requests.length).toBeGreaterThan(0);
    });

    test('mon-06: user who already has access is told so when checkout refuses a second purchase', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockAccessCheck(page, [mockPrice()]);
      await mockCheckout(page, 'already-subscribed');
      await stubStripeCheckout(page);
      await openAgentPage(page, tenantKey, mentorId);

      const dialog = plansDialog(page);
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      const pay = dialog.getByRole('button', { name: 'Pay', exact: true });
      await pay.click();
      await expect(
        toast(page, 'You already have access to this agent.'),
      ).toBeVisible({ timeout: 15_000 });
      await expect(pay).toBeEnabled();
      await expect(
        page.locator('[data-sonner-toast]', {
          hasText: "Couldn't start checkout",
        }),
      ).toHaveCount(0);
    });

    test('mon-07: user who may use the agent gets no paywall', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      const checked = await mockAccessCheck(page);
      await openAgentPage(page, tenantKey, mentorId);
      await expectNoPaywall(page, checked, mentorId);
    });

    test('mon-08: user refused an agent with nothing to buy gets no paywall', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      const checked = await mockAccessCheck(page, []);
      await openAgentPage(page, tenantKey, mentorId);
      await expectNoPaywall(page, checked, mentorId);
    });

    test('mon-09: user back from buying the agent is told they have access, with the purchase details gone from the address and still signed in', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      const email = await readSignedInEmail(page);
      const signOuts = await blockSignOut(page);
      await mockAccessCheck(page);
      const query = new URLSearchParams({
        email,
        platform_key: tenantKey,
        subscription_id: 'sub_e2e',
      });
      await openAgentPage(page, tenantKey, mentorId, `?${query}`);

      await expect(toast(page, /You now have access to .+\./)).toBeVisible({
        timeout: 60_000,
      });
      await expect
        .poll(() => purchaseParamsIn(page.url()), { timeout: 30_000 })
        .toEqual([]);
      expect(new URL(page.url()).pathname).toBe(agentPath(tenantKey, mentorId));
      expect(signOuts).toEqual([]);
      expect(await signedIn(page)).toBe(true);
    });

    test("mon-10: a link with the user's own email but no purchase only tidies the address, with no toast and no sign-out", async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      const email = await readSignedInEmail(page);
      const signOuts = await blockSignOut(page);
      const checked = await mockAccessCheck(page);
      const query = new URLSearchParams({ email, platform_key: tenantKey });
      await openAgentPage(page, tenantKey, mentorId, `?${query}`);

      await expect
        .poll(() => purchaseParamsIn(page.url()), { timeout: 60_000 })
        .toEqual([]);
      await waitForAccessCheck(checked, mentorId);
      await waitForSettledAgentPage(page);
      await expect(
        page.locator('[data-sonner-toast]', {
          hasText: 'You now have access to',
        }),
      ).toHaveCount(0);
      expect(signOuts).toEqual([]);
      expect(await signedIn(page)).toBe(true);
    });

    test('mon-11: user finds the agent they bought in Profile › Purchases and opens its details', async ({
      page,
      profilePage,
    }) => {
      const { mentorId } = await getPlatformContext(page);
      const subscription = mockSubscription(mentorId);
      await mockMySubscriptions(page, [subscription]);
      const [renews, since] = await page.evaluate(
        (dates) => dates.map((date) => new Date(date).toLocaleDateString()),
        [subscription.current_period_end, subscription.created_at],
      );

      await profilePage.open();
      await profilePage.tabNav
        .getByRole('tab', { name: 'Purchases', exact: true })
        .click();
      await expect(profilePage.activeTab('Purchases')).toBeVisible();
      const panel = profilePage.modal.getByRole('tabpanel');
      const list = panel.getByTestId('purchases-list');
      await expect(list).toBeVisible({ timeout: 30_000 });
      await expect(
        panel.getByText('1 purchase', { exact: true }),
      ).toBeVisible();
      const name = list.getByRole('heading', { name: AGENT_NAME });
      await expect(name).toBeVisible();
      await expect(list.getByText('Agent', { exact: true })).toBeVisible();
      await expect(list.getByText('Active', { exact: true })).toBeVisible();
      await expect(
        list.getByText(`${PLAN} — ${PRICE}`, { exact: true }),
      ).toBeVisible();
      await expect(
        list.getByText(`Renews: ${renews}`, { exact: true }),
      ).toBeVisible();
      await expect(
        list.getByText(`Since: ${since}`, { exact: true }),
      ).toBeVisible();

      await name.click();
      const back = panel.getByRole('button', { name: 'Back', exact: true });
      await expect(back).toBeVisible({ timeout: 30_000 });
      await expect(
        panel.getByRole('heading', { name: AGENT_NAME }),
      ).toBeVisible();
      await expect(panel.getByText('Active', { exact: true })).toBeVisible();
      await expect(panel.getByText(PRICE, { exact: true })).toBeVisible();
      await expect(panel.getByText('Renews On', { exact: true })).toBeVisible();
      await expect(panel.getByText(renews, { exact: true })).toBeVisible();
      await expect(
        panel.getByText('Subscribed Since', { exact: true }),
      ).toBeVisible();
      await expect(panel.getByText(since, { exact: true })).toBeVisible();
      await expect(
        panel.getByRole('heading', { name: 'Cancel Subscription' }),
      ).toBeVisible();
      await back.click();
      await expect(list).toBeVisible();
    });
  });

  test.describe('Seller in Edit Agent', () => {
    test.beforeEach(async ({ page, navbarPage, editMentorPage }) => {
      test.skip(
        !(await checkAdminStatus(page)),
        'Billing tab requires admin access',
      );
      await navbarPage.openMentorDropdown();
      const billing = page.getByRole('menuitem', {
        name: 'Billing',
        exact: true,
      });
      test.skip(
        !(await isVisibleWithin(billing, 10_000)),
        'The agent this account lands on has no Billing tab, and this journey never creates agents',
      );
      await billing.click();
      await expect(editMentorPage.dialog).toBeVisible({ timeout: 15_000 });
      await editMentorPage.waitForHydrated();
      const body = billingBody(editMentorPage);
      await expect(
        body
          .getByTestId('billing-sections')
          .or(body.getByTestId('spend-caps-sub-tabs'))
          .first(),
      ).toBeVisible({ timeout: 60_000 });
      test.skip(
        !(await isVisibleWithin(
          body.getByTestId('billing-section-monetization'),
          10_000,
        )),
        'Missing the #can_sell_items permission: the Billing tab has no Monetization section',
      );
    });

    test("mon-12: admin who owns the organization's Stripe is asked to connect it before selling", async ({
      page,
      editMentorPage,
    }) => {
      const stripe = await mockStripeConnect(page, { ready: false });
      await mockPaywall(page);
      const body = await showMonetization(editMentorPage);

      const connect = body.getByTestId('item-monetization-connect-stripe');
      await expect(connect).toBeVisible({ timeout: 30_000 });
      await expect(
        connect.getByRole('heading', { name: 'Sell Access to this Agent' }),
      ).toBeVisible();
      await expect(
        connect.getByText(
          "To sell this agent, connect your organization's Stripe account first.",
        ),
      ).toBeVisible();
      await expect(
        connect.getByText('Not Configured', { exact: true }),
      ).toBeVisible();
      await expect(
        connect.getByRole('button', { name: 'Configure Stripe' }),
      ).toBeEnabled();
      await expect(body.getByTestId('sell-intro')).toHaveCount(0);
      expect(stripe.onboardRequests).toEqual([]);
    });

    test("mon-13: admin who does not own the organization's Stripe is told who can connect it", async ({
      page,
      editMentorPage,
    }) => {
      await mockStripeConnect(page, { ready: false, isOwner: false });
      await mockPaywall(page);
      const body = await showMonetization(editMentorPage);

      await expect(
        body.getByText(
          "Stripe isn't connected for this organization yet. Ask your organization's owner to connect it.",
        ),
      ).toBeVisible({ timeout: 30_000 });
      await expect(
        body.getByRole('button', { name: 'Configure Stripe' }),
      ).toHaveCount(0);
      await expect(body.getByTestId('sell-intro')).toHaveCount(0);
    });

    test('mon-14: admin connects Stripe and comes back to the Monetization section, told what to do next', async ({
      page,
      editMentorPage,
    }) => {
      const stripe = await mockStripeConnect(page, { ready: false });
      await mockPaywall(page);
      const body = await showMonetization(editMentorPage);
      const configure = body.getByRole('button', { name: 'Configure Stripe' });
      await expect(configure).toBeVisible({ timeout: 30_000 });

      const startUrl = new URL(page.url());
      stripe.setReady();
      await Promise.all([
        page.waitForRequest(
          (request) =>
            request.isNavigationRequest() &&
            new URL(request.url()).searchParams.get('stripe_return') === '1',
          { timeout: 60_000 },
        ),
        configure.click(),
      ]);

      await expect(
        toast(page, 'Stripe is connected. Set a price to start selling.'),
      ).toBeVisible({ timeout: 120_000 });
      await expect
        .poll(() => new URL(page.url()).searchParams.has('stripe_return'), {
          timeout: 30_000,
        })
        .toBe(false);
      await expect(editMentorPage.dialog).toBeVisible();
      await expect(
        body.getByTestId('billing-section-monetization'),
      ).toHaveAttribute('data-state', 'active');
      await expect(body.getByTestId('sell-intro')).toBeVisible();

      expect(stripe.onboardRequests).toHaveLength(1);
      const [onboard] = stripe.onboardRequests;
      const returnUrl = new URL(String(onboard.return_url));
      expect(`${returnUrl.origin}${returnUrl.pathname}`).toBe(
        `${startUrl.origin}${startUrl.pathname}`,
      );
      expect(returnUrl.searchParams.get('stripe_return')).toBe('1');
      expect(returnUrl.searchParams.get('modal')).toBe(
        startUrl.searchParams.get('modal'),
      );
      expect(onboard.refresh_url).toBe(onboard.return_url);
      expect(onboard.business_type).toBe('company');
    });

    test('mon-15: admin prices the agent for the first time, which turns selling on and gives the checkout link, then turns selling off', async ({
      page,
      editMentorPage,
    }) => {
      const { mentorId } = await getPlatformContext(page);
      await mockStripeConnect(page, { ready: true });
      const paywall = await mockPaywall(page);
      const body = await showMonetization(editMentorPage);

      await expect(body.getByTestId('sell-intro')).toBeVisible({
        timeout: 30_000,
      });
      const sell = body.locator('#sell-access');
      await expect(sell).toBeDisabled();
      await expect(sell).not.toBeChecked();
      await expect(sell).toHaveAccessibleName('Add a price to start selling.');
      await expect(body.getByTestId('sell-locked')).toBeVisible();

      const form = body.getByTestId('price-form');
      await expect(
        form.getByText('Adding this price turns Sell Access on.'),
      ).toBeVisible();
      await expect(form.getByRole('radio', { name: 'Monthly' })).toBeChecked();
      const name = form.getByLabel('Name', { exact: true });
      await expect(name).toHaveValue('Monthly plan');
      await form.getByLabel('Price (USD)', { exact: true }).fill('12.50');
      await name.fill(PLAN);
      await form.getByRole('button', { name: 'Add Price' }).click();

      await expect(toast(page, 'Selling is on')).toBeVisible({
        timeout: 30_000,
      });
      await expect(toast(page, 'Price created')).toBeVisible({
        timeout: 30_000,
      });
      await expect(form).toHaveCount(0);
      await expect(body.getByText(PLAN, { exact: true })).toBeVisible();
      await expect(body.getByText(PRICE, { exact: true })).toBeVisible();
      await expect(sell).toBeChecked();
      await expect(sell).toBeEnabled();
      await expect(sell).toHaveAccessibleName('Sell Access');
      await expect(body.getByText(CHECKOUT_LINK)).toBeVisible();
      await expect(
        body.getByText(
          'Send this link to your customers. It opens the payment page.',
        ),
      ).toBeVisible();
      await expect(
        body.getByRole('button', { name: 'Copy Checkout Link' }),
      ).toBeVisible();

      await sell.click();
      await expect(toast(page, 'Selling is off')).toBeVisible({
        timeout: 30_000,
      });
      await expect(sell).not.toBeChecked();
      await expect(sell).toBeEnabled();
      await expect(
        body.getByText('Turn Sell Access on before sharing it.'),
      ).toBeVisible();

      expect(
        paywall.writes.map(({ method, path }) => `${method} ${path}`),
      ).toEqual(['PUT paywall/', 'POST paywall/prices/', 'PUT paywall/']);
      expect(paywall.writes.map(({ itemId }) => itemId)).toEqual([
        mentorId,
        mentorId,
        mentorId,
      ]);
      expect(paywall.writes[0].body).toMatchObject({ is_enabled: true });
      expect(paywall.writes[1].body).toEqual({
        name: PLAN,
        amount: 12.5,
        currency: 'usd',
        interval: 'month',
        is_active: true,
        sort_order: 0,
      });
      expect(paywall.writes[2].body).toMatchObject({ is_enabled: false });
    });

    test('mon-16: admin deletes the last price of an agent on sale, which turns selling off and says why', async ({
      page,
      editMentorPage,
    }) => {
      await mockStripeConnect(page, { ready: true });
      const paywall = await mockPaywall(page, {
        enabled: true,
        prices: [mockPrice()],
      });
      const body = await showMonetization(editMentorPage);

      const sell = body.locator('#sell-access');
      await expect(sell).toBeChecked({ timeout: 30_000 });
      await expect(body.getByText(PRICE, { exact: true })).toBeVisible();
      await body.getByRole('button', { name: `Delete ${PLAN}` }).click();

      await expect(
        toast(
          page,
          "Sell Access was turned off because there's no price left. Add a price to sell again.",
        ),
      ).toBeVisible({ timeout: 30_000 });
      await expect(sell).not.toBeChecked();
      await expect(sell).toBeDisabled();
      await expect(sell).toHaveAccessibleName('Add a price to start selling.');
      await expect(body.getByTestId('price-form')).toBeVisible();
      await expect(
        page.locator('[data-sonner-toast]', { hasText: 'Price deleted' }),
      ).toHaveCount(0);
      expect(
        paywall.writes.map(({ method, path }) => `${method} ${path}`),
      ).toEqual([`DELETE paywall/prices/${mockPrice().id}/`, 'PUT paywall/']);
      expect(paywall.writes[1].body).toMatchObject({ is_enabled: false });
    });
  });

  test.describe('Seller in Account', () => {
    test('mon-17: admin with Stripe connected finds the items on sale in Account › Monetization and opens one', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockStripeConnect(page, { ready: true });
      await mockPaywallsList(page, [
        paywallConfig({
          platformKey: tenantKey,
          itemId: LISTED_ITEM_ID,
          prices: [mockPrice()],
        }),
      ]);
      await mockPaywall(page, { enabled: true, prices: [mockPrice()] });
      const account = await openAccountMonetization(page, tenantKey, mentorId);

      await expect(
        account.getByText('Configured', { exact: true }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(
        account.getByText(
          'Stripe is connected and ready to accept payments. Charges enabled. Payouts enabled.',
        ),
      ).toBeVisible();
      await expect(
        account.getByRole('button', { name: 'Stripe Dashboard' }),
      ).toBeVisible();
      await expect(
        account.getByText('Configured Items', { exact: true }),
      ).toBeVisible();
      const item = account.getByText(AGENT_NAME, { exact: true });
      await expect(item).toBeVisible();
      await expect(account.getByText('1 price', { exact: true })).toBeVisible();
      await expect(account.getByText('Active', { exact: true })).toBeVisible();

      await item.click();
      const back = account.getByRole('button', { name: 'Back', exact: true });
      await expect(back).toBeVisible({ timeout: 30_000 });
      await expect(
        account.getByRole('heading', { name: AGENT_NAME }),
      ).toBeVisible();
      await expect(account.locator('#sell-access')).toBeChecked({
        timeout: 30_000,
      });
      await expect(account.getByText(CHECKOUT_LINK)).toBeVisible();
      await back.click();
      await expect(
        account.getByText('Configured Items', { exact: true }),
      ).toBeVisible();
    });

    test('mon-18: admin without Stripe connected is asked to connect it in Account › Monetization', async ({
      page,
    }) => {
      const { tenantKey, mentorId } = await getPlatformContext(page);
      await mockStripeConnect(page, { ready: false });
      await mockPaywallsList(page, []);
      const account = await openAccountMonetization(page, tenantKey, mentorId);

      await expect(
        account.getByText('Not Configured', { exact: true }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(
        account.getByText(
          'Connect a Stripe account to enable monetization features.',
        ),
      ).toBeVisible();
      await expect(
        account.getByRole('button', { name: 'Configure Stripe' }),
      ).toBeEnabled();
      await expect(
        account.getByText('Connect Stripe first to configure paywalls.'),
      ).toBeVisible();
      await expect(
        account.getByText('Configured Items', { exact: true }),
      ).toHaveCount(0);
    });
  });
});
