import { useCallback } from 'react';
import { use402ErrorCheck } from '@iblai/iblai-js/web-utils';
import {
  requestMonetizationPaywall,
  waitForMonetizationAccessCheck,
} from './access-gate';

type Handle402Error = ReturnType<typeof use402ErrorCheck>['handle402Error'];

/**
 * Whether a 402 refused a message the user sent: only the chat socket's answer
 * to a message carries `status_code`. The 402 of the chat's own session
 * request carries the access check's body, and the data layer's handler
 * passes one of its own, neither with a status code.
 */
function refusedSentMessage(messageData: unknown): boolean {
  return (
    (messageData as { status_code?: unknown } | undefined)?.status_code === 402
  );
}

/**
 * The SDK's credits-exhausted 402 handler, kept away from an agent's paywall:
 * a 402 waits for an in-flight access-check, and once the check denied access
 * it goes to the paywall on screen instead of the credits flow. The paywall
 * opens its plans again for a message sent anyway (it must not fail with
 * nothing on screen) and stays quiet for a request the app made on its own.
 * Every other 402, and one no paywall took, gets the SDK handler with its
 * payload untouched.
 */
export function usePaywallAware402ErrorCheck(
  ...args: Parameters<typeof use402ErrorCheck>
) {
  const { handle402Error } = use402ErrorCheck(...args);

  const handlePaywallAware402Error = useCallback<Handle402Error>(
    async (messageData) => {
      if (
        (await waitForMonetizationAccessCheck()) === 'denied' &&
        requestMonetizationPaywall({
          showPlans: refusedSentMessage(messageData),
        })
      ) {
        return;
      }
      return handle402Error(messageData);
    },
    [handle402Error],
  );

  return { handle402Error: handlePaywallAware402Error };
}
