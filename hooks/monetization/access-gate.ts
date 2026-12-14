/**
 * Whether the agent in view is paywalled for the signed-in user, shared by
 * every 402 handler.
 *
 * Only the billing access-check's 402 means "this agent is for sale and you
 * have not bought it". Other endpoints (chat sessions, the socket) answer 402
 * for that same paywall and for exhausted credits alike, so the decision is
 * made by source, not by body: `useMonetizationCheck` records the
 * access-check's verdict here, and `usePaywallAware402ErrorCheck` holds every
 * other 402 until that verdict is in, then, when access was denied, hands it
 * to the paywall on screen instead of running the credits flow.
 *
 * It also remembers a return from buying an agent, so the paywall can say the
 * purchase worked once the check grants access.
 *
 * Module-level so every hook instance reads the same verdict.
 */
export type MonetizationAccessStatus =
  | 'unknown'
  | 'pending'
  | 'granted'
  | 'denied';

export type MonetizationAccessVerdict = Exclude<
  MonetizationAccessStatus,
  'pending'
>;

/**
 * How long a 402 waits for an in-flight access-check. The check never retries
 * a 402, so this only guards against a verdict that never arrives.
 */
export const ACCESS_CHECK_WAIT_TIMEOUT_MS = 15_000;

let status: MonetizationAccessStatus = 'unknown';
let activeKey: string | null = null;
let waiters: Array<(status: MonetizationAccessStatus) => void> = [];
let purchaseReturnKey: string | null = null;

export type MonetizationPaywallRequest = {
  /**
   * Whether the paywall opens its plans again: true for a 402 the user caused
   * (a message sent anyway), false for a request the app made on its own.
   */
  showPlans: boolean;
};

const paywallRequestListeners = new Set<
  (request: MonetizationPaywallRequest) => boolean
>();

function flushWaiters(result: MonetizationAccessStatus): void {
  const pending = waiters;
  waiters = [];
  pending.forEach((resolve) => resolve(result));
}

export function monetizationAccessKey(
  itemType: string,
  platformKey: string,
  itemId: string,
): string {
  return `${itemType}:${platformKey}:${itemId}`;
}

/** Waiters on an earlier, still pending check receive this check's verdict. */
export function beginMonetizationAccessCheck(key: string): void {
  activeKey = key;
  status = 'pending';
}

/**
 * Records the verdict of the check `key` names. Returns false, recording
 * nothing, when a newer check has started since (the user switched agent while
 * it was in flight).
 */
export function settleMonetizationAccessCheck(
  key: string,
  verdict: MonetizationAccessVerdict,
): boolean {
  if (key !== activeKey) return false;
  status = verdict;
  flushWaiters(verdict);
  return true;
}

export function clearMonetizationAccessCheck(): void {
  activeKey = null;
  status = 'unknown';
  flushWaiters('unknown');
}

export function getMonetizationAccessStatus(): MonetizationAccessStatus {
  return status;
}

/**
 * The verdict, once an in-flight check settles or `timeoutMs` passes. A check
 * still unanswered by then counts as no verdict ('unknown'), so later 402s stop
 * waiting on it; its real verdict still lands if it arrives.
 */
export function waitForMonetizationAccessCheck(
  timeoutMs: number = ACCESS_CHECK_WAIT_TIMEOUT_MS,
): Promise<MonetizationAccessStatus> {
  if (status !== 'pending') return Promise.resolve(status);
  const key = activeKey;
  return new Promise((resolve) => {
    let done = false;
    const finish = (result: MonetizationAccessStatus) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      if (activeKey === key) {
        status = 'unknown';
        flushWaiters('unknown');
      } else {
        // A newer check (another agent) is left to settle on its own.
        finish(status);
      }
    }, timeoutMs);
    waiters.push(finish);
  });
}

/**
 * Calls `listener` once the in-flight check settles, or at once when none is
 * in flight. Unlike `waitForMonetizationAccessCheck` it never gives up on its
 * own, so a slow check stays pending for the 402s waiting on it. It still
 * hears 'unknown' when a 402's wait gives up on the check or the check is
 * cleared. Returns the unsubscribe.
 */
export function onMonetizationAccessCheckSettled(
  listener: (status: MonetizationAccessStatus) => void,
): () => void {
  if (status !== 'pending') {
    listener(status);
    return () => {};
  }
  waiters.push(listener);
  return () => {
    waiters = waiters.filter((waiter) => waiter !== listener);
  };
}

/**
 * Hands a 402 to the paywall on screen. Returns whether one took it: false
 * when no paywall shows for the agent in view, and the caller's own handling
 * (the credits flow) goes ahead.
 */
export function requestMonetizationPaywall({
  showPlans = true,
}: Partial<MonetizationPaywallRequest> = {}): boolean {
  let taken = false;
  paywallRequestListeners.forEach((listener) => {
    if (listener({ showPlans })) taken = true;
  });
  return taken;
}

/**
 * Calls `listener` on every `requestMonetizationPaywall`; it returns whether
 * it took the request. Returns the unsubscribe.
 */
export function onMonetizationPaywallRequest(
  listener: (request: MonetizationPaywallRequest) => boolean,
): () => void {
  paywallRequestListeners.add(listener);
  return () => {
    paywallRequestListeners.delete(listener);
  };
}

/**
 * Remembers that the page opened on the return from buying the item `key`
 * names (null forgets it). A new access check leaves it in place.
 */
export function rememberPurchaseReturn(key: string | null): void {
  purchaseReturnKey = key;
}

/** Whether a return from buying an item is remembered and not yet used up. */
export function hasPurchaseReturn(): boolean {
  return purchaseReturnKey !== null;
}

/**
 * True once, for the item `key` names, when the page opened on the return
 * from buying it and its access check granted access. While a check is in
 * flight it returns false and keeps the return; any other answer, or another
 * item, forgets it.
 */
export function takePurchaseConfirmation(key: string): boolean {
  if (purchaseReturnKey === null || status === 'pending') return false;
  const confirmed =
    purchaseReturnKey === key && activeKey === key && status === 'granted';
  purchaseReturnKey = null;
  return confirmed;
}
