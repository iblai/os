import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import {
  monetizationSlice,
  showMonetizationCheckoutModal,
} from '@iblai/iblai-js/web-utils';
import { useMonetizationCheck } from '../use-monetization-check';
import {
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  getMonetizationAccessStatus,
  settleMonetizationAccessCheck,
  waitForMonetizationAccessCheck,
} from '../access-gate';

const mockCheckAccess = vi.fn();
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useLazyCheckAccessQuery: () => [mockCheckAccess],
}));

let mockLoggedIn = true;
vi.mock('@/lib/utils', () => ({
  isLoggedIn: () => mockLoggedIn,
}));

const PLATFORM = 'babatunde';
const MENTOR = '7c7c3246-69d9-4299-aba9-8f03de72de12';

const deniedBody = {
  has_access: false,
  item_type: 'mentor',
  item_id: MENTOR,
  reason: 'no_subscription',
  requires_payment: true,
  pricing_available: true,
  pricing: {
    item_name: 'Classroom Assistant 1',
    prices: [
      {
        id: 'price-1',
        name: 'Starter',
        amount: '10.00',
        currency: 'usd',
        interval: 'month',
      },
    ],
  },
  subscription: null,
};

const grantedBody = {
  ...deniedBody,
  has_access: true,
  reason: 'subscribed',
  requires_payment: false,
};

const showPaywall = (body = deniedBody) =>
  showMonetizationCheckoutModal({
    ...body,
    paywallClosable: true,
    onClosePayload: undefined,
  });

describe('useMonetizationCheck', () => {
  let store: ReturnType<typeof createStore>;
  const createStore = () =>
    configureStore({ reducer: { monetization: monetizationSlice.reducer } });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  const monetization = () => store.getState().monetization;

  const check = async (platformKey?: string, mentorId?: string) => {
    const { result } = renderHook(() => useMonetizationCheck(), { wrapper });
    await act(async () => {
      await result.current.checkMentorAccess(platformKey, mentorId);
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockLoggedIn = true;
    clearMonetizationAccessCheck();
    store = createStore();
  });

  it('shows the paywall and denies access when the access check answers 402 (delivered as data)', async () => {
    mockCheckAccess.mockResolvedValue({ data: deniedBody });

    await check(PLATFORM, MENTOR);

    expect(mockCheckAccess).toHaveBeenCalledWith(
      { platform_key: PLATFORM, item_type: 'mentor', item_id: MENTOR },
      false,
    );
    expect(monetization().displayMonetizationCheckoutModal).toBe(true);
    expect(monetization().accessCheckResponse?.pricing?.item_name).toBe(
      'Classroom Assistant 1',
    );
    expect(monetization().paywallClosable).toBe(true);
    expect(getMonetizationAccessStatus()).toBe('denied');
  });

  it('shows the paywall and denies access when the 402 surfaces as an error', async () => {
    mockCheckAccess.mockResolvedValue({
      error: { status: 402, data: deniedBody },
    });

    await check(PLATFORM, MENTOR);

    expect(monetization().displayMonetizationCheckoutModal).toBe(true);
    expect(getMonetizationAccessStatus()).toBe('denied');
  });

  it('hides the paywall and grants access when the user has access', async () => {
    store.dispatch(showPaywall());
    mockCheckAccess.mockResolvedValue({ data: grantedBody });

    await check(PLATFORM, MENTOR);

    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
    expect(monetization().accessCheckResponse).toBeNull();
    expect(getMonetizationAccessStatus()).toBe('granted');
  });

  it('hides any earlier paywall and leaves the verdict unknown when the check fails', async () => {
    store.dispatch(showPaywall());
    mockCheckAccess.mockResolvedValue({
      error: { status: 'FETCH_ERROR', data: 'network down' },
    });

    await check(PLATFORM, MENTOR);

    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
    expect(getMonetizationAccessStatus()).toBe('unknown');
  });

  it('leaves 402s to the credits flow when the backend cannot find the agent', async () => {
    mockCheckAccess.mockResolvedValue({
      data: {
        ...deniedBody,
        reason: 'item_not_found',
        pricing_available: false,
        pricing: null,
      },
    });

    await check(PLATFORM, MENTOR);

    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  it('leaves 402s to the credits flow when the agent has no active price', async () => {
    mockCheckAccess.mockResolvedValue({
      data: {
        ...deniedBody,
        pricing: { ...deniedBody.pricing, prices: [] },
      },
    });

    await check(PLATFORM, MENTOR);

    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  // The backend refuses with no pricing when the agent is sold on another
  // organization only: there is nothing to buy here.
  it('leaves 402s to the credits flow when the refusal carries no pricing', async () => {
    mockCheckAccess.mockResolvedValue({
      error: {
        status: 402,
        data: { ...deniedBody, pricing_available: false, pricing: null },
      },
    });

    await check(PLATFORM, MENTOR);

    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  it('leaves the verdict unknown when the check throws', async () => {
    mockCheckAccess.mockRejectedValue(new Error('boom'));

    await check(PLATFORM, MENTOR);

    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  it('skips the check, forgets any verdict and hides the paywall when signed out', async () => {
    beginMonetizationAccessCheck('mentor:x:y');
    settleMonetizationAccessCheck('mentor:x:y', 'denied');
    store.dispatch(showPaywall());
    mockLoggedIn = false;

    await check(PLATFORM, MENTOR);

    expect(mockCheckAccess).not.toHaveBeenCalled();
    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  it('skips the check and clears the paywall on a page with no agent', async () => {
    beginMonetizationAccessCheck('mentor:x:y');
    settleMonetizationAccessCheck('mentor:x:y', 'denied');
    store.dispatch(showPaywall());

    await check(PLATFORM, undefined);
    await check('', MENTOR);

    expect(mockCheckAccess).not.toHaveBeenCalled();
    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });

  it('holds 402 handlers while the check is in flight and releases them with its verdict', async () => {
    let resolveCheck: (value: unknown) => void = () => {};
    mockCheckAccess.mockReturnValue(
      new Promise((resolve) => {
        resolveCheck = resolve;
      }),
    );
    const { result } = renderHook(() => useMonetizationCheck(), { wrapper });

    let checking: Promise<void> = Promise.resolve();
    act(() => {
      checking = result.current.checkMentorAccess(PLATFORM, MENTOR);
    });
    expect(getMonetizationAccessStatus()).toBe('pending');

    let verdict: string | null = null;
    const waiting = waitForMonetizationAccessCheck().then((s) => {
      verdict = s;
    });
    await Promise.resolve();
    expect(verdict).toBeNull();

    await act(async () => {
      resolveCheck({ data: deniedBody });
      await checking;
      await waiting;
    });

    expect(verdict).toBe('denied');
    expect(monetization().displayMonetizationCheckoutModal).toBe(true);
  });

  it('does not show the paywall of an agent the user already left', async () => {
    let resolveFirst: (value: unknown) => void = () => {};
    mockCheckAccess
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce({ data: { ...grantedBody, item_id: 'agent-b' } });
    const { result } = renderHook(() => useMonetizationCheck(), { wrapper });

    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.checkMentorAccess(PLATFORM, MENTOR);
    });
    await act(async () => {
      await result.current.checkMentorAccess(PLATFORM, 'agent-b');
    });
    await act(async () => {
      resolveFirst({ data: deniedBody });
      await first;
    });

    expect(getMonetizationAccessStatus()).toBe('granted');
    expect(monetization().displayMonetizationCheckoutModal).toBe(false);
  });
});
