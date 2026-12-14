'use client';

import { useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useGetMentorsQuery } from '@iblai/iblai-js/data-layer';

import { useUsername } from '@/hooks/use-user';
import type { AgentPanel } from '@/lib/agent-panels';
import type { TenantKeyMentorIdParams } from '@/lib/types';

interface Listed {
  unique_id?: string;
  name?: string;
  profile_image?: string;
}

/**
 * Fills in an open agent's name and picture from the platform's agent list.
 *
 * A panel stores both when it is opened, but an agent opened before the app
 * knew to keep them — or renamed since — would otherwise sit in the dock as a
 * grey initial. The stored values still win, so a panel is never blank while
 * this is in flight.
 *
 * `enabled` is false until something is actually open, so a chat with no
 * panels asks the platform for nothing.
 */
export function useAgentDirectory(
  enabled: boolean,
): (panel: AgentPanel) => AgentPanel {
  const { tenantKey } = useParams<TenantKeyMentorIdParams>() ?? {};
  const username = useUsername();

  const { data } = useGetMentorsQuery(
    { org: tenantKey, username: username ?? '', limit: 100, offset: 0 },
    { skip: !enabled || !tenantKey || !username },
  );

  const listed = (data as { results?: Listed[] } | undefined)?.results;

  return useCallback(
    (panel: AgentPanel): AgentPanel => {
      if (panel.name && panel.image) return panel;
      const match = listed?.find((m) => m.unique_id === panel.mentorId);
      if (!match) return panel;
      return {
        ...panel,
        name: panel.name ?? match.name,
        image: panel.image ?? match.profile_image,
      };
    },
    [listed],
  );
}
