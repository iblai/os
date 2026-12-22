'use client';

import { useShowFreeTrialDialog } from '@iblai/iblai-js/web-utils';
import { useParams } from 'next/navigation';
import {
  AgentChannelsTab,
  AgentSettingsProvider,
} from '@iblai/iblai-js/web-containers/next';

import { useNavigate } from '@/hooks/user-navigate';
import { useUsername } from '@/hooks/use-user';
import { config } from '@/lib/config';
import { selectRbacPermissions } from '@/features/rbac/rbac-slice';
import { useAppSelector } from '@/lib/hooks';
import { TenantKeyMentorIdParams } from '@/lib/types';

/**
 * OS wiring for the SDK's `AgentChannelsTab` (the chat apps people can
 * reach this agent from). Copy comes from the SDK's own i18n catalog, so no
 * labels are passed.
 */
export function ChannelsTab() {
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const { getMentorId } = useNavigate();
  const username = useUsername();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const { executeWithTrialCheck } = useShowFreeTrialDialog();
  const activeMentorId = getMentorId() || mentorId;

  if (!tenantKey || !activeMentorId || !username) return null;

  return (
    <AgentSettingsProvider
      tenantKey={tenantKey}
      mentorId={activeMentorId}
      username={username}
      enableRBAC={config.enableRBAC()}
      rbacPermissions={rbacPermissions}
      executeGatedAction={(fn) => executeWithTrialCheck(fn)}
    >
      <AgentChannelsTab />
    </AgentSettingsProvider>
  );
}
