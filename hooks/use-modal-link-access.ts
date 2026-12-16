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
} from '@/lib/mentor-segments';
import { useTenantObjectMetadata } from '@/hooks/use-tenant-object-metadata';
import { useUsername } from '@/hooks/use-user';
import { useUserType } from '@/hooks/use-user-type';
import { config } from '@/lib/config';
import { MODALS } from '@/lib/constants';
import { useAppSelector } from '@/lib/hooks';
import { TenantKeyMentorIdParams } from '@/lib/types';

export type ModalLinkAccess = 'allowed' | 'denied' | 'pending';

type FieldPermission = { read?: boolean; write?: boolean };

// The rule `WithFormPermissions` applies to enable a form control.
function canWriteField(mentorSettings: unknown, field: string): boolean {
  const permission = (
    mentorSettings as
      | { permissions?: { field?: Record<string, FieldPermission> } }
      | undefined
  )?.permissions?.field?.[field];
  if (!permission) return !config.enableRBAC();
  return (permission.read ?? true) && !!permission.write;
}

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

  // The SDK's TenantProvider never loads platform permissions for a tenant
  // with an active mentor domain, so a link must not wait on them there.
  const tenantMetadata = useTenantObjectMetadata();
  const platformPermissionsComing =
    !platformPermissionsLoaded && !tenantMetadata?.spa_domains?.mentor?.active;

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
  // Analytics is left out: its entry goes to the analytics page, never the
  // Edit Agent window. Every menu entry names a tab, so a link needs the tab
  // the window will show: the one it names, or Settings when it names none
  // or one that no longer exists (with Settings hidden, the panel is blank).
  // add_prompt needs the Prompts tab, and the write access that enables its
  // Add New Prompt button there.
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
    const tabs = visible
      .filter(
        (segment) =>
          segment.navCategory &&
          segment.value !== MODALS.EDIT_MENTOR.tabs.analytics,
      )
      .map((segment) => segment.value);
    if (modal.name === MODALS.ADD_PROMPT.name) {
      return tabs.includes(MODALS.EDIT_MENTOR.tabs.prompts) &&
        canWriteField(mentorSettings, 'suggested_prompts')
        ? 'allowed'
        : 'denied';
    }
    const isKnownTab = MENTOR_SEGMENTS.some(
      (segment) => segment.value === modal.tab,
    );
    const shownTab =
      modal.tab && isKnownTab ? modal.tab : MODALS.EDIT_MENTOR.tabs.settings;
    return tabs.includes(shownTab) ? 'allowed' : 'denied';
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
          platformPermissionsComing
          ? 'pending'
          : 'denied';
      default:
        return AGENT_WINDOWS.includes(modal.name)
          ? agentWindowAccess(modal)
          : 'denied';
    }
  };

  return stack.map(access);
}
