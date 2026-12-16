import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ACCESS_CHECK_WAIT_TIMEOUT_MS,
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  getMonetizationAccessStatus,
  hasPurchaseReturn,
  monetizationAccessKey,
  onMonetizationAccessCheckSettled,
  onMonetizationPaywallRequest,
  rememberPurchaseReturn,
  requestMonetizationPaywall,
  settleMonetizationAccessCheck,
  takePurchaseConfirmation,
  waitForMonetizationAccessCheck,
} from '../access-gate';

const KEY_A = monetizationAccessKey('mentor', 'tenant', 'agent-a');
const KEY_B = monetizationAccessKey('mentor', 'tenant', 'agent-b');

describe('monetization access gate', () => {
  beforeEach(() => {
    clearMonetizationAccessCheck();
    rememberPurchaseReturn(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts unknown and resolves waiters immediately', async () => {
    expect(getMonetizationAccessStatus()).toBe('unknown');
    await expect(waitForMonetizationAccessCheck()).resolves.toBe('unknown');
  });

  it('builds a key from item type, tenant and item id', () => {
    expect(KEY_A).toBe('mentor:tenant:agent-a');
  });

  it('holds waiters while a check is pending and releases them with the verdict', async () => {
    beginMonetizationAccessCheck(KEY_A);
    expect(getMonetizationAccessStatus()).toBe('pending');

    let resolved: string | null = null;
    const waiting = waitForMonetizationAccessCheck().then((s) => {
      resolved = s;
      return s;
    });
    await Promise.resolve();
    expect(resolved).toBeNull();

    expect(settleMonetizationAccessCheck(KEY_A, 'denied')).toBe(true);
    await expect(waiting).resolves.toBe('denied');
    await expect(waitForMonetizationAccessCheck()).resolves.toBe('denied');
  });

  it('ignores the verdict of a check a newer one superseded', async () => {
    beginMonetizationAccessCheck(KEY_A);
    const waiting = waitForMonetizationAccessCheck();
    beginMonetizationAccessCheck(KEY_B);

    expect(settleMonetizationAccessCheck(KEY_A, 'granted')).toBe(false);
    expect(getMonetizationAccessStatus()).toBe('pending');

    expect(settleMonetizationAccessCheck(KEY_B, 'denied')).toBe(true);
    // A waiter attached to the stale check gets the current check's verdict.
    await expect(waiting).resolves.toBe('denied');
    expect(getMonetizationAccessStatus()).toBe('denied');
  });

  it('clear() forgets the verdict and releases waiters as unknown', async () => {
    beginMonetizationAccessCheck(KEY_A);
    const waiting = waitForMonetizationAccessCheck();
    clearMonetizationAccessCheck();
    await expect(waiting).resolves.toBe('unknown');
    expect(getMonetizationAccessStatus()).toBe('unknown');
    expect(settleMonetizationAccessCheck(KEY_A, 'denied')).toBe(false);
    expect(getMonetizationAccessStatus()).toBe('unknown');
  });

  it('counts a check that never answers as no verdict, so later 402s stop waiting', async () => {
    vi.useFakeTimers();
    beginMonetizationAccessCheck(KEY_A);
    const first = waitForMonetizationAccessCheck();
    const second = waitForMonetizationAccessCheck();
    await vi.advanceTimersByTimeAsync(ACCESS_CHECK_WAIT_TIMEOUT_MS);

    await expect(first).resolves.toBe('unknown');
    await expect(second).resolves.toBe('unknown');
    expect(getMonetizationAccessStatus()).toBe('unknown');
    // The next 402 is answered at once instead of waiting another 15 s.
    await expect(waitForMonetizationAccessCheck()).resolves.toBe('unknown');

    // The real verdict, late, still lands.
    expect(settleMonetizationAccessCheck(KEY_A, 'denied')).toBe(true);
    await expect(waitForMonetizationAccessCheck()).resolves.toBe('denied');
  });

  it('leaves a newer check alone when an older wait times out', async () => {
    vi.useFakeTimers();
    beginMonetizationAccessCheck(KEY_A);
    const waiting = waitForMonetizationAccessCheck();
    beginMonetizationAccessCheck(KEY_B);
    await vi.advanceTimersByTimeAsync(ACCESS_CHECK_WAIT_TIMEOUT_MS);

    await expect(waiting).resolves.toBe('pending');
    expect(getMonetizationAccessStatus()).toBe('pending');
    expect(settleMonetizationAccessCheck(KEY_B, 'granted')).toBe(true);
  });

  describe('waiting for the check to settle, with no time limit', () => {
    it('answers at once when no check is in flight', () => {
      const listener = vi.fn();

      onMonetizationAccessCheckSettled(listener)();

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith('unknown');
    });

    it('never gives up on a slow check, so its verdict is left alone', async () => {
      vi.useFakeTimers();
      beginMonetizationAccessCheck(KEY_A);
      const listener = vi.fn();
      onMonetizationAccessCheckSettled(listener);

      await vi.advanceTimersByTimeAsync(ACCESS_CHECK_WAIT_TIMEOUT_MS * 2);

      expect(listener).not.toHaveBeenCalled();
      expect(getMonetizationAccessStatus()).toBe('pending');

      settleMonetizationAccessCheck(KEY_A, 'granted');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith('granted');
    });

    it('is not kept once the check has answered', () => {
      beginMonetizationAccessCheck(KEY_A);
      const listener = vi.fn();
      onMonetizationAccessCheckSettled(listener);
      settleMonetizationAccessCheck(KEY_A, 'granted');

      beginMonetizationAccessCheck(KEY_A);
      settleMonetizationAccessCheck(KEY_A, 'denied');

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('is not kept once unsubscribed, leaving the others', () => {
      beginMonetizationAccessCheck(KEY_A);
      const unsubscribed = vi.fn();
      const unsubscribe = onMonetizationAccessCheckSettled(unsubscribed);
      const subscribed = vi.fn();
      onMonetizationAccessCheckSettled(subscribed);

      unsubscribe();
      settleMonetizationAccessCheck(KEY_A, 'denied');

      expect(unsubscribed).not.toHaveBeenCalled();
      expect(subscribed).toHaveBeenCalledWith('denied');
    });
  });

  it('passes a request to every listener until it unsubscribes', () => {
    const listener = vi.fn(() => true);
    const unsubscribe = onMonetizationPaywallRequest(listener);

    requestMonetizationPaywall();
    expect(listener).toHaveBeenLastCalledWith({ showPlans: true });
    requestMonetizationPaywall({ showPlans: false });
    expect(listener).toHaveBeenLastCalledWith({ showPlans: false });

    unsubscribe();
    requestMonetizationPaywall();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('reports whether a paywall took the request', () => {
    expect(requestMonetizationPaywall()).toBe(false);

    const declines = vi.fn(() => false);
    const unsubscribeDeclines = onMonetizationPaywallRequest(declines);
    expect(requestMonetizationPaywall()).toBe(false);

    const takes = vi.fn(() => true);
    const unsubscribeTakes = onMonetizationPaywallRequest(takes);
    expect(requestMonetizationPaywall()).toBe(true);
    expect(declines).toHaveBeenCalledTimes(2);

    unsubscribeDeclines();
    unsubscribeTakes();
  });

  describe('the return from buying an item', () => {
    it('confirms it once, after the check grants access to that item', () => {
      rememberPurchaseReturn(KEY_A);
      beginMonetizationAccessCheck(KEY_A);
      // Kept while the check is in flight.
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);

      settleMonetizationAccessCheck(KEY_A, 'granted');

      expect(takePurchaseConfirmation(KEY_A)).toBe(true);
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);
    });

    it('never confirms it when the check denies access, even on a later grant', () => {
      rememberPurchaseReturn(KEY_A);
      beginMonetizationAccessCheck(KEY_A);
      settleMonetizationAccessCheck(KEY_A, 'denied');

      expect(takePurchaseConfirmation(KEY_A)).toBe(false);

      beginMonetizationAccessCheck(KEY_A);
      settleMonetizationAccessCheck(KEY_A, 'granted');
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);
    });

    it('confirms nothing for another item, and forgets the return', () => {
      rememberPurchaseReturn(KEY_A);
      beginMonetizationAccessCheck(KEY_B);
      settleMonetizationAccessCheck(KEY_B, 'granted');

      expect(takePurchaseConfirmation(KEY_B)).toBe(false);

      beginMonetizationAccessCheck(KEY_A);
      settleMonetizationAccessCheck(KEY_A, 'granted');
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);
    });

    it('confirms nothing while the grant is for another item', () => {
      rememberPurchaseReturn(KEY_A);
      beginMonetizationAccessCheck(KEY_B);
      settleMonetizationAccessCheck(KEY_B, 'granted');

      expect(takePurchaseConfirmation(KEY_A)).toBe(false);
    });

    it('tells whether one is remembered, until it is used up or forgotten', () => {
      expect(hasPurchaseReturn()).toBe(false);

      rememberPurchaseReturn(KEY_A);
      beginMonetizationAccessCheck(KEY_A);
      takePurchaseConfirmation(KEY_A);
      expect(hasPurchaseReturn()).toBe(true);

      settleMonetizationAccessCheck(KEY_A, 'granted');
      takePurchaseConfirmation(KEY_A);
      expect(hasPurchaseReturn()).toBe(false);

      rememberPurchaseReturn(KEY_B);
      rememberPurchaseReturn(null);
      expect(hasPurchaseReturn()).toBe(false);
    });

    it('confirms nothing without a return, and when no check ran', () => {
      beginMonetizationAccessCheck(KEY_A);
      settleMonetizationAccessCheck(KEY_A, 'granted');
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);

      clearMonetizationAccessCheck();
      rememberPurchaseReturn(KEY_A);
      expect(takePurchaseConfirmation(KEY_A)).toBe(false);
    });
  });
});
