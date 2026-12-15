'use client';

import { useParams } from 'next/navigation';
import { useGetMentorSettingsQuery } from '@iblai/iblai-js/data-layer';

import {
  selectMentorPermissionsLoaded,
  selectPlatformPermissionsLoaded,
  selectRbacPermissions,
} from '@/features/rbac/rbac-slice';
import type { ModalInfo } from '@/features/navigation/slice';
import { useAdminEntryAccess } from '@/hooks/use-admin-entry-access';
import {
  MENTOR_SEGMENTS,
  filterMentorSegments,
  mentorSegmentConfigFlags,
} from '@/hooks/use-mentor-segments';
import { useUsername } from '@/hooks/use-user';
import { useUserType } from '@/hooks/use-user-type';
import { config } from '@/lib/config';
import { MODALS } from '@/lib/constants';
import { useAppSelector } from '@/lib/hooks';
import { TenantKeyMentorIdParams } from '@/lib/types';

export type ModalLinkAccess = 'allowed' | 'denied' | 'pending';

const AGENT_WINDOWS: string[] = [
  MODALS.EDIT_MENTOR.name,
  MODALS.ADD_PROMPT.name,
];

/**
 * Whether each window of a `?modal=` stack that arrived from a link may open:
 * only when the check that shows its normal entry point passes. Admin
 * verdicts are immediate; only a non-admin's RBAC answer can be `pending`.
 *
 * Trial-gated and signed-out people see the admin entries, but a click on
 * them opens the upgrade dialog or the login page, never the window, so a
 * link is refused for them.
 */
export function useModalLinkAccess(stack: ModalInfo[]): ModalLinkAccess[] {
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const username = useUsername();
  const {
    isAdmin,
    isLiveAdmin,
    showTrialGatedAdminMenu,
    showAnonymousAdminMenu,
    showsNewAgent,
    showsMyAgents,
    showsInvites,
  } = useAdminEntryAccess();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const mentorPermissionsLoaded = useAppSelector(selectMentorPermissionsLoaded);
  const platformPermissionsLoaded = useAppSelector(
    selectPlatformPermissionsLoaded,
  );

  const needsAgentSegments =
    !isAdmin && stack.some((modal) => AGENT_WINDOWS.includes(modal.name));
  const {
    data: mentorSettings,
    isSuccess: mentorSettingsLoaded,
    isError: mentorSettingsFailed,
  } = useGetMentorSettingsQuery(
    {
      mentor: mentorId ?? '',
      org: tenantKey ?? '',
      // @ts-expect-error userId is not part of the query definition
      userId: username ?? '',
    },
    { skip: !needsAgentSegments || !mentorId || !tenantKey || !username },
  );
  const { isUserTypeAllowed } = useUserType(mentorSettings);

  // The nav-bar's Edit Agent menu: one entry per tab this person may see.
  const agentWindowAccess = (modal: ModalInfo): ModalLinkAccess => {
    if (isLiveAdmin) return 'allowed';
    if (isAdmin || !mentorId) return 'denied';
    if (modal.mentorId && modal.mentorId !== mentorId) return 'denied';
    if (mentorSettingsFailed) return 'denied';
    if (!mentorPermissionsLoaded || !mentorSettingsLoaded) return 'pending';
    const visible = filterMentorSegments(MENTOR_SEGMENTS, {
      isAdmin,
      tenantKey,
      mentorSettings,
      rbacPermissions,
      // Memsearch status gates no segment, so it isn't fetched here.
      flags: mentorSegmentConfigFlags(mentorSettings, false),
      isUserTypeAllowed,
    });
    return visible.length > 0 ? 'allowed' : 'denied';
  };

  // `/mentors/#create` comes with the mentor-scoped permissions.
  const agentsEntryAccess = (shown: boolean): ModalLinkAccess => {
    if (shown) return 'allowed';
    return !isAdmin && config.enableRBAC() && !mentorPermissionsLoaded
      ? 'pending'
      : 'denied';
  };

  const access = (modal: ModalInfo): ModalLinkAccess => {
    if (modal.name === MODALS.NO_MENTOR_SELECTED.name) return 'allowed';
    if (showAnonymousAdminMenu || showTrialGatedAdminMenu) return 'denied';
    switch (modal.name) {
      case MODALS.CREATE_MENTOR.name:
        return agentsEntryAccess(showsNewAgent);
      case MODALS.SETTINGS.name:
        return agentsEntryAccess(showsMyAgents);
      case MODALS.INVITE_USER.name:
        if (showsInvites) return 'allowed';
        return (isLiveAdmin || !isAdmin) &&
          config.enableRBAC() &&
          !platformPermissionsLoaded
          ? 'pending'
          : 'denied';
      case MODALS.EDIT_MENTOR.name:
      case MODALS.ADD_PROMPT.name:
        return agentWindowAccess(modal);
      default:
        return 'denied';
    }
  };

  return stack.map(access);
}
