import { useCallback } from 'react';
import {
  useLazyCheckAccessQuery,
  type AccessCheckResponse,
} from '@iblai/iblai-js/data-layer';
import {
  setDisplayMonetizationCheckoutModal,
  showMonetizationCheckoutModal,
} from '@iblai/iblai-js/web-utils';
import { useAppDispatch } from '@/lib/hooks';
import { isLoggedIn } from '@/lib/utils';
import {
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  monetizationAccessKey,
  settleMonetizationAccessCheck,
  type MonetizationAccessVerdict,
} from './access-gate';

type AccessCheckError = { status?: number | string; data?: unknown };

/**
 * Runs the billing access-check for the agent in view and owns its paywall:
 * a denial with a plan to buy shows the paywall, which then takes every other
 * 402 for the agent (see `access-gate`); anything else hides it and leaves
 * 402s to the credits flow.
 */
export function useMonetizationCheck() {
  const dispatch = useAppDispatch();
  const [checkAccess] = useLazyCheckAccessQuery();

  const checkMentorAccess = useCallback(
    async (platformKey?: string, mentorId?: string) => {
      if (!isLoggedIn() || !platformKey || !mentorId) {
        clearMonetizationAccessCheck();
        dispatch(setDisplayMonetizationCheckoutModal(false));
        return;
      }

      const key = monetizationAccessKey('mentor', platformKey, mentorId);
      beginMonetizationAccessCheck(key);
      let verdict: MonetizationAccessVerdict = 'unknown';
      let body: AccessCheckResponse | undefined;

      try {
        const result = await checkAccess(
          { platform_key: platformKey, item_type: 'mentor', item_id: mentorId },
          false,
        );
        // The data layer delivers this endpoint's 402 as `data`; the error
        // branch covers a build that surfaces it as an error instead.
        const error = result.error as AccessCheckError | undefined;
        const is402 = error?.status === 402;
        body = (result.data ?? (is402 ? error?.data : undefined)) as
          | AccessCheckResponse
          | undefined;
        if (body?.has_access) {
          verdict = 'granted';
        } else if (
          (is402 || body?.has_access === false) &&
          // A refusal with nothing to buy here (the agent not found, sold on
          // another organization, no active price) has no paywall to show, so
          // the credits flow keeps its 402s as before.
          body?.pricing?.prices?.length
        ) {
          verdict = 'denied';
        }
      } catch (error) {
        console.warn('[MONETIZATION] access check failed', error);
      }

      if (!settleMonetizationAccessCheck(key, verdict)) return;
      if (verdict === 'denied' && body) {
        dispatch(
          showMonetizationCheckoutModal({
            ...body,
            paywallClosable: true,
            onClosePayload: undefined,
          }),
        );
      } else {
        dispatch(setDisplayMonetizationCheckoutModal(false));
      }
    },
    [checkAccess, dispatch],
  );

  return { checkMentorAccess };
}
