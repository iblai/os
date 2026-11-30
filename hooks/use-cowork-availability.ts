'use client';

import { useParams } from 'next/navigation';
import { useGetMentorPublicSettingsQuery } from '@iblai/iblai-js/data-layer';

import { useUsername } from '@/hooks/use-user';
import { ANONYMOUS_USERNAME } from '@/lib/constants';
import type { TenantKeyMentorIdParams } from '@/lib/types';

/** Why this agent cannot run Cowork, or `null` when it can. */
export type CoworkBlocker = 'flag_off' | 'no_tool_support' | 'signed_out';

export interface CoworkAvailability {
  blocker: CoworkBlocker | null;
  /** The settings have not landed yet, so no blocker is known either way. */
  isLoading: boolean;
}

/** Only the public-settings fields the gate reads; the query result is untyped. */
interface CoworkPublicSettings {
  enable_client_tools?: boolean;
  can_use_tools?: boolean;
}

/**
 * Whether the agent lets a turn carry tools that run on this device.
 *
 * The backend refuses such a turn unless the agent's flag is on, the agent can
 * call tools at all, and the caller is signed in — so the pill is gated on the
 * same three things rather than letting the user start a run that cannot work.
 *
 * Args mirror the mentor page's own call exactly so RTK Query serves this from
 * cache instead of issuing a second request.
 */
/**
 * Whether the agent permits tools that run on this device.
 *
 * The chat reads this to decide whether to offer the agent any client tools
 * at all: a turn that carries them with the flag off is refused outright, so
 * offering them would break every message rather than degrade quietly.
 */
export function useClientToolsEnabled(): boolean {
  return useCoworkAvailability().blocker === null;
}

export function useCoworkAvailability(): CoworkAvailability {
  const { mentorId, tenantKey } = useParams<TenantKeyMentorIdParams>() ?? {};
  const username = useUsername();

  const { data, isLoading } = useGetMentorPublicSettingsQuery(
    {
      mentor: mentorId,
      org: tenantKey,
      // @ts-ignore
      userId: username ?? ANONYMOUS_USERNAME,
    },
    { skip: !mentorId || !tenantKey },
  );

  if (!username || username === ANONYMOUS_USERNAME) {
    return { blocker: 'signed_out', isLoading: false };
  }

  // Fail closed while unknown: starting a run the backend would refuse is
  // worse than a pill that turns on a moment late.
  if (!data) return { blocker: 'flag_off', isLoading };

  const settings = data as CoworkPublicSettings;
  if (!settings.can_use_tools)
    return { blocker: 'no_tool_support', isLoading: false };
  if (!settings.enable_client_tools)
    return { blocker: 'flag_off', isLoading: false };

  return { blocker: null, isLoading: false };
}
