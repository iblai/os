/**
 * `page.route` stand-ins for agent monetization: the billing access check,
 * checkout, Stripe Connect, an agent's paywall and prices, the paywalled items
 * list and the buyer's subscriptions.
 *
 * The local app talks to the production backend, where a checkout, a Stripe
 * onboarding or a paywall write would reach a real Stripe account. Every test
 * that touches monetization calls `guardBillingWrites` first; the helpers then
 * answer from small in-memory state kept per test, so the frontend path stays
 * real and no data changes. Register them before the navigation that makes the
 * requests: a page's routes survive its reloads, and the most recently
 * registered match answers first.
 */

import type { JSHandle, Page, Request, Route } from '@playwright/test';

const BILLING = String.raw`\/api\/billing\/platforms\/[^/]+`;
const ITEM = String.raw`${BILLING}\/items\/[^/]+\/[^/]+`;
const CONNECT = String.raw`\/api\/service\/platforms\/[^/]+\/stripe\/connect`;
const QUERY = String.raw`(\?.*)?$`;
const STAMP = '2026-12-10T12:00:00Z';

export const AGENT_NAME = 'E2E Paid Agent';
export const PAYWALL_ID = 'pw_e2e_agent';
export const CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/cs_test_e2e';

function fulfillJson(route: Route, body: unknown, status = 200): Promise<void> {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

/** The parts of a billing item URL: `.../platforms/<key>/items/<type>/<id>/<rest>`. */
function itemOf(request: Request) {
  const match = /\/platforms\/([^/]+)\/items\/([^/]+)\/([^/]+)\/(.*)$/.exec(
    new URL(request.url()).pathname,
  );
  return {
    platformKey: decodeURIComponent(match?.[1] ?? ''),
    itemType: decodeURIComponent(match?.[2] ?? ''),
    itemId: decodeURIComponent(match?.[3] ?? ''),
    rest: match?.[4] ?? '',
  };
}

/**
 * The safety net: aborts every billing or Stripe Connect request other than a
 * GET, on whichever host serves it, and lets GETs through. Register it before
 * anything else, so the mocks registered after it answer first.
 */
export async function guardBillingWrites(page: Page): Promise<void> {
  await page.route(/\/api\/billing\/|\/stripe\/connect\//, (route) =>
    route.request().method() === 'GET' ? route.fallback() : route.abort(),
  );
}

export type MockPrice = {
  id: string;
  name: string;
  description: string;
  amount: string;
  currency: string;
  interval: 'month' | 'year' | 'one_time';
  stripe_price_id: string;
  is_active: boolean;
  features: string[];
  remark: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

/** A $12.50 monthly price named E2E Starter, as the billing API sends it. */
export function mockPrice(overrides: Partial<MockPrice> = {}): MockPrice {
  return {
    id: 'price_e2e_starter',
    name: 'E2E Starter',
    description: '',
    amount: '12.50',
    currency: 'usd',
    interval: 'month',
    stripe_price_id: 'price_1E2EStarter',
    is_active: true,
    features: [],
    remark: '',
    sort_order: 0,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

/** The access check's 402 for an item someone has not bought. */
export function paywalledAccess(
  itemType: string,
  itemId: string,
  prices: MockPrice[],
) {
  return {
    has_access: false,
    item_type: itemType,
    item_id: itemId,
    reason: 'no_subscription',
    requires_payment: true,
    pricing_available: prices.length > 0,
    pricing: { item_name: AGENT_NAME, prices },
    subscription: null,
  };
}

/** The access check's 200 for an item someone may use. */
export function grantedAccess(itemType: string, itemId: string) {
  return {
    has_access: true,
    item_type: itemType,
    item_id: itemId,
    reason: 'active',
    requires_payment: false,
    pricing_available: false,
    pricing: null,
    subscription: null,
  };
}

/**
 * Answers the access check for the item its URL names: a 402 selling `prices`
 * (an empty list refuses with nothing to buy), or, given no prices, access
 * granted. Returns the item ids checked, in order.
 */
export async function mockAccessCheck(
  page: Page,
  prices?: MockPrice[],
): Promise<string[]> {
  const checked: string[] = [];
  await page.route(new RegExp(`${ITEM}/access-check/${QUERY}`), (route) => {
    const { itemType, itemId } = itemOf(route.request());
    checked.push(itemId);
    return prices
      ? fulfillJson(route, paywalledAccess(itemType, itemId, prices), 402)
      : fulfillJson(route, grantedAccess(itemType, itemId));
  });
  return checked;
}

export type CheckoutReply = 'redirect' | 'already-subscribed' | 'error';

/**
 * Answers checkout with `CHECKOUT_URL`, with the refusal the backend gives an
 * existing subscriber (400 naming the subscription) or with a 500. `hold()`
 * keeps the answers back until the function it returns is called. Returns the
 * path and body of every request.
 */
export async function mockCheckout(
  page: Page,
  initialReply: CheckoutReply = 'redirect',
) {
  const requests: { path: string; body: Record<string, unknown> }[] = [];
  let answer = initialReply;
  let held: Promise<void> | undefined;
  await page.route(new RegExp(`${ITEM}/checkout/${QUERY}`), async (route) => {
    const request = route.request();
    requests.push({
      path: new URL(request.url()).pathname,
      body: request.postDataJSON() as Record<string, unknown>,
    });
    await held;
    if (answer === 'redirect') {
      await fulfillJson(route, {
        checkout_url: CHECKOUT_URL,
        session_id: 'cs_test_e2e',
      });
    } else if (answer === 'already-subscribed') {
      await fulfillJson(
        route,
        {
          detail: 'You already have an active subscription to this item',
          subscription_id: 'sub_e2e',
        },
        400,
      );
    } else {
      await fulfillJson(route, { detail: 'Internal server error' }, 500);
    }
  });
  return {
    requests,
    reply(next: CheckoutReply) {
      answer = next;
    },
    hold(): () => void {
      let release = () => {};
      held = new Promise<void>((resolve) => {
        release = () => resolve();
      });
      return release;
    },
  };
}

function connectStatus(ready: boolean, isOwner: boolean) {
  return {
    has_account: ready,
    account_id: ready ? 'acct_e2e' : null,
    onboarding_complete: ready,
    charges_enabled: ready,
    payouts_enabled: ready,
    is_ready_for_payments: ready,
    is_owner: isOwner,
    commission_percent: { mentor: 10, course: 10 },
  };
}

/**
 * The organization's Stripe Connect status, ready to take payments or not
 * connected, and onboarding, which sends the browser straight to the return
 * address it was given, as Stripe does once setup is done. `setReady` changes
 * the status for the next read. Returns the onboarding request bodies.
 */
export async function mockStripeConnect(
  page: Page,
  { ready, isOwner = true }: { ready: boolean; isOwner?: boolean },
) {
  let status = connectStatus(ready, isOwner);
  const onboardRequests: Record<string, unknown>[] = [];
  await page.route(new RegExp(`${CONNECT}/status/${QUERY}`), (route) =>
    fulfillJson(route, status),
  );
  await page.route(new RegExp(`${CONNECT}/onboard/${QUERY}`), (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    onboardRequests.push(body);
    return fulfillJson(route, {
      account_id: 'acct_e2e',
      onboarding_url: body.return_url,
    });
  });
  return {
    onboardRequests,
    setReady(value = true) {
      status = connectStatus(value, isOwner);
    },
  };
}

/** A configured paywall as the billing API sends it, named `AGENT_NAME`. */
export function paywallConfig({
  platformKey,
  itemType = 'mentor',
  itemId,
  enabled = true,
  prices = [],
}: {
  platformKey: string;
  itemType?: string;
  itemId: string;
  enabled?: boolean;
  prices?: MockPrice[];
}) {
  return {
    unique_id: PAYWALL_ID,
    item_type: itemType,
    item_id: itemId,
    item_name: AGENT_NAME,
    item_metadata: {},
    platform: { key: platformKey, name: platformKey },
    is_enabled: enabled,
    description: '',
    allow_free_tier: false,
    stripe_product_id: 'prod_e2e',
    trial_period_days: 0,
    grandfathering_strategy: 'require_subscription',
    on_successful_payment: '',
    paywall_enabled_at: enabled ? STAMP : null,
    prices,
    created_at: STAMP,
    updated_at: STAMP,
  };
}

export type PaywallWrite = {
  method: string;
  /** After the item: `paywall/`, `paywall/prices/` or `paywall/prices/<id>/`. */
  path: string;
  itemId: string;
  body: unknown;
};

/**
 * An agent's paywall and its prices, in memory: unconfigured (the backend's
 * 200 with default fields) unless seeded. A PUT or POST saves the paywall,
 * which gets `PAYWALL_ID`; prices are refused while selling is off, as the
 * backend does. Returns every write, in order.
 */
export async function mockPaywall(
  page: Page,
  seed: { enabled?: boolean; prices?: MockPrice[] } = {},
) {
  let configured = seed.enabled !== undefined;
  let enabled = !!seed.enabled;
  let prices = [...(seed.prices ?? [])];
  let created = 0;
  const writes: PaywallWrite[] = [];

  await page.route(
    new RegExp(`${ITEM}/paywall/(prices/([^/]+/)?)?${QUERY}`),
    async (route) => {
      const request = route.request();
      const method = request.method();
      const { platformKey, itemType, itemId, rest } = itemOf(request);
      const body = (request.postDataJSON() ?? {}) as Record<string, unknown>;
      if (method !== 'GET') writes.push({ method, path: rest, itemId, body });
      const config = () =>
        configured
          ? paywallConfig({ platformKey, itemType, itemId, enabled, prices })
          : {
              item_type: itemType,
              item_id: itemId,
              is_enabled: false,
              allow_free_tier: false,
              trial_period_days: 0,
              prices: [],
            };

      if (rest === 'paywall/') {
        if (method === 'GET') return fulfillJson(route, config());
        if (method === 'DELETE') {
          configured = false;
          enabled = false;
          prices = [];
          return route.fulfill({ status: 204, body: '' });
        }
        configured = true;
        if (typeof body.is_enabled === 'boolean') enabled = body.is_enabled;
        return fulfillJson(route, config(), method === 'POST' ? 201 : 200);
      }

      if (rest === 'paywall/prices/') {
        if (method === 'GET') return fulfillJson(route, prices);
        if (!enabled) {
          return fulfillJson(
            route,
            { detail: 'Enable the paywall before adding prices.' },
            400,
          );
        }
        created += 1;
        const price = mockPrice({
          id: `price_e2e_${created}`,
          name: String(body.name ?? ''),
          description: String(body.description ?? ''),
          amount: Number(body.amount ?? 0).toFixed(2),
          currency: String(body.currency ?? 'usd'),
          interval: (body.interval ?? 'month') as MockPrice['interval'],
          stripe_price_id: `price_1E2E${created}`,
          is_active: body.is_active !== false,
          features: Array.isArray(body.features)
            ? body.features.map(String)
            : [],
          sort_order: Number(body.sort_order ?? 0),
        });
        prices = [...prices, price];
        return fulfillJson(route, price, 201);
      }

      const priceId = decodeURIComponent(rest.split('/')[2] ?? '');
      const price = prices.find((candidate) => candidate.id === priceId);
      if (!price) return fulfillJson(route, { detail: 'Not found.' }, 404);
      if (method === 'DELETE') {
        prices = prices.filter((candidate) => candidate !== price);
        return route.fulfill({ status: 204, body: '' });
      }
      if (method === 'GET') return fulfillJson(route, price);
      const updated = mockPrice({
        ...price,
        ...(body as Partial<MockPrice>),
        amount: Number(body.amount ?? price.amount).toFixed(2),
      });
      prices = prices.map((candidate) =>
        candidate === price ? updated : candidate,
      );
      return fulfillJson(route, updated);
    },
  );

  return { writes };
}

/** The organization's paywalled items (Account > Monetization). */
export async function mockPaywallsList(
  page: Page,
  paywalls: ReturnType<typeof paywallConfig>[],
): Promise<void> {
  await page.route(new RegExp(`${BILLING}/paywalls/${QUERY}`), (route) =>
    fulfillJson(route, {
      count: paywalls.length,
      next_page: null,
      previous_page: null,
      results: paywalls,
    }),
  );
}

export type MockSubscription = ReturnType<typeof mockSubscription>;

/** An active monthly subscription to an agent, renewing on 10 January 2027. */
export function mockSubscription(itemId: string) {
  return {
    unique_id: 'sub_e2e',
    item_type: 'mentor',
    item_id: itemId,
    item_name: AGENT_NAME,
    status: 'active',
    price: mockPrice(),
    current_period_end: '2027-01-10T12:00:00Z',
    cancel_at_period_end: false,
    is_grandfathered: false,
    created_at: STAMP,
  };
}

/** The buyer's subscriptions (Profile > Purchases) and each one's details. */
export async function mockMySubscriptions(
  page: Page,
  subscriptions: MockSubscription[],
): Promise<void> {
  await page.route(
    new RegExp(`${BILLING}/my-subscriptions/${QUERY}`),
    (route) =>
      fulfillJson(route, {
        count: subscriptions.length,
        next_page: null,
        previous_page: null,
        results: subscriptions,
      }),
  );
  await page.route(new RegExp(`${ITEM}/subscription/${QUERY}`), (route) => {
    const { itemId } = itemOf(route.request());
    const subscription = subscriptions.find((sub) => sub.item_id === itemId);
    return subscription
      ? fulfillJson(route, subscription)
      : fulfillJson(route, { detail: 'Not found.' }, 404);
  });
}

/** A blank stand-in for Stripe Checkout, so leaving for it never reaches Stripe. */
export async function stubStripeCheckout(page: Page): Promise<void> {
  await page.route('https://checkout.stripe.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><title>Stripe Checkout</title><h1>Stripe Checkout stub</h1>',
    }),
  );
}

export type MonetizationGate = {
  key: string;
  isAdmin: boolean;
  enabled: boolean;
};

/**
 * Whether the signed-in tenant sells agents, read where the app keeps it:
 * `current_tenant.enable_monetization`, else the same tenant's entry in
 * `tenants`, session storage first as per-tab auth reads them. Throws when no
 * tenant resolves, since the app depends on the same data.
 */
export async function readMonetizationGate(
  page: Page,
): Promise<MonetizationGate> {
  let handle: JSHandle | undefined;
  try {
    handle = await page.waitForFunction(
      () => {
        type StoredTenant = {
          key?: string;
          is_admin?: boolean;
          enable_monetization?: boolean;
        };
        const read = (key: string) =>
          window.sessionStorage.getItem(key) ??
          window.localStorage.getItem(key);
        const parse = (raw: string | null): unknown => {
          if (!raw) return null;
          try {
            return JSON.parse(raw);
          } catch {
            return null;
          }
        };
        const current = parse(read('current_tenant')) as StoredTenant | null;
        if (!current?.key) return null;
        const list = parse(read('tenants'));
        const tenant = Array.isArray(list)
          ? (list as StoredTenant[]).find((entry) => entry?.key === current.key)
          : undefined;
        return {
          key: current.key,
          isAdmin: !!current.is_admin,
          enabled: !!(
            current.enable_monetization ?? tenant?.enable_monetization
          ),
        };
      },
      undefined,
      { timeout: 30_000 },
    );
    return (await handle.jsonValue()) as MonetizationGate;
  } catch (error) {
    throw new Error(
      'Could not read the signed-in tenant from storage (`current_tenant`, ' +
        '`tenants`) after loading the app. This must fail, not skip: the app ' +
        `depends on the same data. Underlying error: ${error}`,
    );
  } finally {
    await handle?.dispose();
  }
}

/** The signed-in user's email, as the app reads it (`userData.user_email`). */
export async function readSignedInEmail(page: Page): Promise<string> {
  const email = await page.evaluate(() => {
    const raw =
      window.sessionStorage.getItem('userData') ??
      window.localStorage.getItem('userData');
    try {
      return (
        (JSON.parse(raw ?? 'null') as { user_email?: string } | null)
          ?.user_email ?? null
      );
    } catch {
      return null;
    }
  });
  if (!email) {
    throw new Error('No signed-in email in storage (`userData.user_email`).');
  }
  return email;
}

function isSignOut(url: URL): boolean {
  const { pathname, searchParams } = url;
  if (searchParams.get('enforce_logout') === '1') return true;
  if (/\/logout\/?$/.test(pathname)) return true;
  if (/\/login\/?$/.test(pathname) && searchParams.get('logout') === '1') {
    return true;
  }
  const to = pathname === '/api/auth-redirect' ? searchParams.get('to') : null;
  if (!to) return false;
  try {
    return isSignOut(new URL(to, url));
  } catch {
    return false;
  }
}

/**
 * Aborts every request that would sign the shared account out: the auth
 * site's logout, a sign-in forced with `enforce_logout` or `logout=1`, or the
 * app's auth redirect pointing at one. Returns the URLs it stopped.
 */
export async function blockSignOut(page: Page): Promise<string[]> {
  const stopped: string[] = [];
  await page.route(isSignOut, (route) => {
    stopped.push(route.request().url());
    return route.abort('aborted');
  });
  return stopped;
}
