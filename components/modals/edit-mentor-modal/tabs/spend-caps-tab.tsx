'use client';

import { useParams } from 'next/navigation';
import { AgentSpendCapsTab } from '@iblai/iblai-js/web-containers/next';
import { useGetMentorSettingsQuery } from '@iblai/iblai-js/data-layer';

import { useNavigate } from '@/hooks/user-navigate';
import { useCurrentTenant, useUsername } from '@/hooks/use-user';
import { useAppSelector } from '@/lib/hooks';
import { selectRbacPermissions } from '@/features/rbac/rbac-slice';
import { checkRbacPermission } from '@/hoc/withPermissions';
import { config } from '@/lib/config';
import { TenantKeyMentorIdParams } from '@/lib/types';

/**
 * Billing tab: the SDK's spend limits plus, for users allowed to see them,
 * the agent's Costs (same `view_analytics` gate as the Analytics hub) and
 * Monetization (tenant sells + `#can_sell_items`, the sidebar's gate).
 */
export function SpendCapsTab() {
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const { getMentorId } = useNavigate();
  const username = useUsername();
  const { currentTenant } = useCurrentTenant();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const activeMentorId = getMentorId() ?? mentorId;

  // Same query the modal sidebar already made, so this hits the cache; it
  // gives the RBAC id for the costs gate and the name the paywall is listed under.
  const { data: mentorSettings } = useGetMentorSettingsQuery(
    {
      mentor: activeMentorId,
      org: tenantKey,
      // @ts-expect-error userId is not part of the useGetMentorSettingsQuery query definition
      userId: username ?? '',
    },
    { skip: !activeMentorId || !tenantKey || !username },
  );

  if (!tenantKey || !activeMentorId) return null;

  // @ts-ignore mentor_id lives on the settings shape but isn't typed
  const mentorDbId = mentorSettings?.mentor_id as number | undefined;
  const showCosts =
    !!mentorDbId &&
    checkRbacPermission(
      rbacPermissions,
      `/mentors/${mentorDbId}/#view_analytics`,
    );
  const canMonetize =
    !!currentTenant?.enable_monetization &&
    checkRbacPermission(
      rbacPermissions,
      `/platforms/${currentTenant?.key ?? tenantKey}/#can_sell_items`,
    );

  return (
    <AgentSpendCapsTab
      tenantKey={tenantKey}
      mentorId={activeMentorId}
      showCosts={showCosts}
      monetization={
        canMonetize
          ? { authURL: config.authUrl(), itemName: mentorSettings?.mentor_name }
          : undefined
      }
    />
  );
}
