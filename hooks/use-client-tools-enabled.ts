'use client';

import { useParams } from 'next/navigation';
import { useGetMentorPublicSettingsQuery } from '@iblai/iblai-js/data-layer';

import { useUsername } from '@/hooks/use-user';
import { ANONYMOUS_USERNAME } from '@/lib/constants';
import type { TenantKeyMentorIdParams } from '@/lib/types';

/** Only the public-settings fields the gate reads; the query result is untyped. */
interface ToolPublicSettings {
  enable_client_tools?: boolean;
}

/**
 * Whether a turn may carry client tools.
 *
 * Enable Cowork alone decides. This used to require `can_use_tools` as well,
 * since the platform refuses a turn offering tools to an agent that may not
 * use them — but that flag has no switch of its own and is only set as a side
 * effect of saving the agent, so every agent configured before that save was
 * locked out of Cowork while its settings screen read on. A turn the platform
 * refuses is a better failure than a pill that contradicts the switch above
 * it. Unknown counts as off.
 */
export function useClientToolsEnabled(): boolean {
  const { settings } = usePublicToolSettings();
  return settings?.enable_client_tools === true;
}

/** The agent's public settings, asked for with the mentor page's own arguments. */
function usePublicToolSettings(): {
  settings: ToolPublicSettings | undefined;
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

  return { settings: data as ToolPublicSettings | undefined, isLoading };
}
