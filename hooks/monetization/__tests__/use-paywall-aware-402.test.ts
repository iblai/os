import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePaywallAware402ErrorCheck } from '../use-paywall-aware-402';
import {
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  onMonetizationPaywallRequest,
  settleMonetizationAccessCheck,
  type MonetizationPaywallRequest,
} from '../access-gate';

const sdkHandle402Error = vi.fn(async (_messageData: unknown) => {});
const sdkUse402ErrorCheck = vi.fn((_props?: unknown) => ({
  handle402Error: sdkHandle402Error,
}));
vi.mock('@iblai/iblai-js/web-utils', () => ({
  use402ErrorCheck: (props?: unknown) => sdkUse402ErrorCheck(props),
}));

const KEY = 'mentor:babatunde:agent-1';
// A paywalled agent's chat-session 402 and an exhausted-credits 402 can look
// alike; only the access check's verdict tells them apart.
const payload = {
  error: 'You do not have enough credits to proceed.',
  pricing_table: { pricing_table_id: 'prctbl_1', publishable_key: 'pk_1' },
};
// The chat socket's answer to a message the user sent.
const sentMessageRefusal = { ...payload, status_code: 402 };

const handle = async (messageData: typeof payload | undefined) => {
  const { result } = renderHook(() => usePaywallAware402ErrorCheck());
  await act(async () => {
    await result.current.handle402Error(messageData as typeof payload);
  });
};

const deny = () => {
  beginMonetizationAccessCheck(KEY);
  settleMonetizationAccessCheck(KEY, 'denied');
};

describe('usePaywallAware402ErrorCheck', () => {
  // A paywall on screen, which takes every request.
  const paywallRequested = vi.fn(
    (_request: MonetizationPaywallRequest) => true,
  );
  let unsubscribe: () => void = () => {};

  beforeEach(() => {
    vi.clearAllMocks();
    clearMonetizationAccessCheck();
    unsubscribe = onMonetizationPaywallRequest(paywallRequested);
  });

  afterEach(() => {
    unsubscribe();
  });

  it('hands a 402 to the paywall, without its plans, when access was denied', async () => {
    deny();

    await handle(payload);

    expect(sdkHandle402Error).not.toHaveBeenCalled();
    expect(paywallRequested).toHaveBeenCalledTimes(1);
    expect(paywallRequested).toHaveBeenCalledWith({ showPlans: false });
  });

  it('brings the plans back for a message sent anyway', async () => {
    deny();

    await handle(sentMessageRefusal);

    expect(sdkHandle402Error).not.toHaveBeenCalled();
    expect(paywallRequested).toHaveBeenCalledWith({ showPlans: true });
  });

  it('takes a 402 that carries no body without its plans', async () => {
    deny();

    await handle(undefined);

    expect(sdkHandle402Error).not.toHaveBeenCalled();
    expect(paywallRequested).toHaveBeenCalledWith({ showPlans: false });
  });

  it('runs the credits flow with the same payload when no paywall is mounted', async () => {
    deny();
    unsubscribe();

    await handle(sentMessageRefusal);

    expect(sdkHandle402Error).toHaveBeenCalledTimes(1);
    expect(sdkHandle402Error).toHaveBeenCalledWith(sentMessageRefusal);
  });

  it('runs the credits flow with the same payload when no paywall takes the 402', async () => {
    deny();
    paywallRequested.mockReturnValueOnce(false);

    await handle(payload);

    expect(paywallRequested).toHaveBeenCalledTimes(1);
    expect(sdkHandle402Error).toHaveBeenCalledWith(payload);
  });

  it('runs the credits flow with the same payload when access was granted', async () => {
    beginMonetizationAccessCheck(KEY);
    settleMonetizationAccessCheck(KEY, 'granted');

    await handle(sentMessageRefusal);

    expect(sdkHandle402Error).toHaveBeenCalledTimes(1);
    expect(sdkHandle402Error).toHaveBeenCalledWith(sentMessageRefusal);
    expect(paywallRequested).not.toHaveBeenCalled();
  });

  it('runs the credits flow with the same payload when no access check ran', async () => {
    await handle(payload);

    expect(sdkHandle402Error).toHaveBeenCalledWith(payload);
    expect(paywallRequested).not.toHaveBeenCalled();
  });

  it('waits for an in-flight access check and hands the 402 to the paywall once it denies access', async () => {
    beginMonetizationAccessCheck(KEY);
    const { result } = renderHook(() => usePaywallAware402ErrorCheck());

    let handled = false;
    const handling = result.current.handle402Error(payload).then(() => {
      handled = true;
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(handled).toBe(false);

    settleMonetizationAccessCheck(KEY, 'denied');
    await act(async () => {
      await handling;
    });

    expect(handled).toBe(true);
    expect(sdkHandle402Error).not.toHaveBeenCalled();
    expect(paywallRequested).toHaveBeenCalledTimes(1);
  });

  it('waits for an in-flight access check and runs the credits flow once it grants access', async () => {
    beginMonetizationAccessCheck(KEY);
    const { result } = renderHook(() => usePaywallAware402ErrorCheck());

    const handling = result.current.handle402Error(payload);
    await act(async () => {
      await Promise.resolve();
    });
    expect(sdkHandle402Error).not.toHaveBeenCalled();

    settleMonetizationAccessCheck(KEY, 'granted');
    await act(async () => {
      await handling;
    });

    expect(sdkHandle402Error).toHaveBeenCalledWith(payload);
  });

  it('passes its options through to the SDK hook', () => {
    const navigateToAdminBilling = vi.fn();
    renderHook(() => usePaywallAware402ErrorCheck({ navigateToAdminBilling }));

    expect(sdkUse402ErrorCheck).toHaveBeenCalledWith({
      navigateToAdminBilling,
    });
  });
});
