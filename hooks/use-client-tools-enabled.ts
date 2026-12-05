'use client';

import { useParams } from 'next/navigation';
import { useGetMentorPublicSettingsQuery } from '@iblai/iblai-js/data-layer';

import { useUsername } from '@/hooks/use-user';
import { ANONYMOUS_USERNAME } from '@/lib/constants';
import type { TenantKeyMentorIdParams } from '@/lib/types';

/** Only the public-settings fields the gate reads; the query result is untyped. */
interface ToolPublicSettings {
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
 * agent is one. Unknown counts as off: offering tools a turn will be refused
 * for is worse than a chart that arrives a moment late.
 *
 * A signed-out caller is not checked — they have no chat to send.
 */
export function useClientToolsEnabled(): boolean {
  const { settings } = usePublicToolSettings();
  return (
    settings?.can_use_tools === true && settings?.enable_client_tools === true
  );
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
