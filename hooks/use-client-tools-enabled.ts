'use client';

import { useParams } from 'next/navigation';
import { useGetMentorPublicSettingsQuery } from '@iblai/iblai-js/data-layer';

import { useUsername } from '@/hooks/use-user';
import { ANONYMOUS_USERNAME } from '@/lib/constants';
import type { TenantKeyMentorIdParams } from '@/lib/types';

/** Only the public-settings fields the gate reads; the query result is untyped. */
interface ToolPublicSettings {
  enable_client_tools?: boolean;
  mentor_slug?: string;
}

/**
 * A workflow's own agent. It refuses every turn that carries client tools —
 * `{"error": "Client tools are not supported for this agent's configuration."}`
 * — whatever its settings say: setting `can_use_tools` on one does not help,
 * and an ordinary agent without that flag is fine (iblai/os#739 review). Until
 * the platform accepts them, or ignores them instead of refusing the turn, we
 * do not offer any. Keyed on the slug the platform gives these agents, which
 * is the only thing that distinguishes them in the public settings.
 */
const WORKFLOW_AGENT_SLUG = /^workflow-/;

/**
 * Whether a turn may carry client tools.
 *
 * Enable Cowork decides, for every agent the platform will accept them for.
 * This used to require `can_use_tools` too, but that flag has no switch of its
 * own — it is only set as a side effect of saving the agent — so every agent
 * configured before such a save was locked out of Cowork while its settings
 * screen read on, with nothing its admin could do about it.
 *
 * Unknown counts as off, and so does an agent we know refuses them: nobody
 * should be able to send a message only to get the refusal back.
 */
export function useClientToolsEnabled(): boolean {
  const { settings } = usePublicToolSettings();
  if (settings?.enable_client_tools !== true) return false;
  return !WORKFLOW_AGENT_SLUG.test(settings.mentor_slug ?? '');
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
