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
 * Whether a turn may carry client tools.
 *
 * Both settings, because the backend refuses a turn that offers tools to an
 * agent whose configuration cannot run them — "Client tools are not supported
 * for this agent's configuration" — and the person is shown that instead of a
 * reply. `enable_client_tools` alone is not enough: an agent with tools turned
 * off entirely (`can_use_tools`) still has the flag, and journey 34's workflow
 * agent is one. Unknown counts as off, as it does for the Cowork blocker
 * below: offering tools a turn will be refused for is worse than a chart that
 * arrives a moment late.
 *
 * A signed-out caller is not checked here — they have no chat to send.
 */
export function useClientToolsEnabled(): boolean {
  const { settings } = usePublicToolSettings();
  return (
    settings?.can_use_tools === true && settings?.enable_client_tools === true
  );
}

/** The agent's public settings, asked for with the mentor page's own arguments. */
function usePublicToolSettings(): {
  settings: CoworkPublicSettings | undefined;
  username: string | undefined;
  isLoading: boolean;
} {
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

  return {
    settings: data as CoworkPublicSettings | undefined,
    username,
    isLoading,
  };
}

export function useCoworkAvailability(): CoworkAvailability {
  const { settings: data, username, isLoading } = usePublicToolSettings();

  if (!username || username === ANONYMOUS_USERNAME) {
    return { blocker: 'signed_out', isLoading: false };
  }

  // Fail closed while unknown: starting a run the backend would refuse is
  // worse than a pill that turns on a moment late.
  if (!data) return { blocker: 'flag_off', isLoading };

  const settings = data;
  if (!settings.can_use_tools)
    return { blocker: 'no_tool_support', isLoading: false };
  if (!settings.enable_client_tools)
    return { blocker: 'flag_off', isLoading: false };

  return { blocker: null, isLoading: false };
}
