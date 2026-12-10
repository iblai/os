'use client';

import { useParams } from 'next/navigation';
import { AgentApprovalsTab } from '@iblai/iblai-js/web-containers/next';

import { useNavigate } from '@/hooks/user-navigate';
import { useUsername } from '@/hooks/use-user';
import { useAppSelector } from '@/lib/hooks';
import { selectRbacPermissions } from '@/features/rbac/rbac-slice';
import { TenantKeyMentorIdParams } from '@/lib/types';

export function ApprovalsTab() {
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const { getMentorId } = useNavigate();
  const username = useUsername();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const activeMentorId = getMentorId() ?? mentorId;

  if (!tenantKey || !activeMentorId || !username) return null;

  return (
    <AgentApprovalsTab
      tenantKey={tenantKey}
      mentorId={activeMentorId}
      username={username}
      rbacPermissions={rbacPermissions}
    />
  );
}
