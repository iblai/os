'use client';

import { useParams } from 'next/navigation';
import { useShowFreeTrialDialog } from '@iblai/iblai-js/web-utils';

import { selectRbacPermissions } from '@/features/rbac/rbac-slice';
import { checkRbacPermission } from '@/hoc/withPermissions';
import {
  useCurrentTenant,
  useIsAdmin,
  useUserIsStudent,
} from '@/hooks/use-user';
import { useUserType } from '@/hooks/use-user-type';
import { config } from '@/lib/config';
import { UserType } from '@/lib/constants';
import { useAppSelector } from '@/lib/hooks';
import { TenantKeyMentorIdParams } from '@/lib/types';
import { isLoggedIn } from '@/lib/utils';

// Per-item permission specs that mirror the OLD `useSidebarNavigation`
// contentItems / footerItems contract. Each is fed to `isUserTypeAllowed()`
// from `useUserType` — the live signal that re-evaluates on the User/Admin
// toggle in the nav-bar.
type PermissionSpec = {
  userTypes: UserType[];
  permissionFieldsCheck: string[];
  rbacResource?: (mentorDbId: number) => string;
};

export const PERMISSION_GATES = {
  agentsNew: {
    userTypes: [UserType.FREE_TRIAL, UserType.ADMIN, UserType.ANONYMOUS],
    rbacResource: (_: number) => '/mentors/#create',
    permissionFieldsCheck: [],
  },
  agentsMy: {
    userTypes: [UserType.FREE_TRIAL, UserType.ADMIN, UserType.ANONYMOUS],
    permissionFieldsCheck: [],
  },
  agentsExplore: {
    userTypes: [
      UserType.STUDENT,
      UserType.FREE_TRIAL,
      UserType.ADMIN,
      UserType.ANONYMOUS,
      UserType.VISITING,
    ],
    permissionFieldsCheck: [],
  },
  workflows: {
    userTypes: [UserType.FREE_TRIAL, UserType.ADMIN, UserType.ANONYMOUS],
    permissionFieldsCheck: [],
  },
  analytics: {
    userTypes: [UserType.FREE_TRIAL, UserType.ADMIN, UserType.ANONYMOUS],
    rbacResource: (mentorDbId: number) =>
      `/mentors/${mentorDbId}/#view_analytics`,
    permissionFieldsCheck: [],
  },
  notifications: {
    userTypes: [UserType.STUDENT, UserType.FREE_TRIAL, UserType.ADMIN],
    permissionFieldsCheck: [],
  },
  invites: {
    userTypes: [UserType.FREE_TRIAL, UserType.ADMIN, UserType.ANONYMOUS],
    permissionFieldsCheck: [],
  },
} satisfies Record<string, PermissionSpec>;

/**
 * Who sees the sidebar's New Agent, My Agents and Invites entries. The
 * sidebar renders from these flags and `?modal=` links are checked against
 * them, so a link can't open a window whose entry point is hidden.
 */
export function useAdminEntryAccess() {
  const { tenantKey } = useParams<TenantKeyMentorIdParams>();
  const isAdmin = useIsAdmin();
  // `isAdmin` reads `currentTenant.is_admin` and does not follow the
  // User/Admin toggle; `useUserIsStudent` does, so an admin in User view is
  // not a live admin.
  const userIsStudent = useUserIsStudent();
  const isLiveAdmin = isAdmin && !userIsStudent;
  const { currentTenant } = useCurrentTenant();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const { isUserTypeAllowed } = useUserType();
  const { isNewlyUserOnPreFreeOrAdvertisingMode } = useShowFreeTrialDialog();

  // A non-admin in the MAIN or an ADVERTISING tenant sees the full admin
  // sidebar, but every entry routes to the free-trial upgrade dialog — the
  // trial gate's own predicate, so an entry shows only when a click on it
  // will pop that dialog.
  const showTrialGatedAdminMenu = !!isNewlyUserOnPreFreeOrAdvertisingMode(true);

  // "Student Mentor Creation" grants `/mentors/#create` to the tenant's
  // students. `!isAdmin` keeps an admin in User view excluded — they hold the
  // permission through their admin role. `checkRbacPermission` is true
  // whenever RBAC is off.
  const studentCanCreateMentors =
    !isAdmin && checkRbacPermission(rbacPermissions, '/mentors/#create');

  // A NOT-logged-in user sees the admin entries; clicking routes to login.
  const showAnonymousAdminMenu = !isLoggedIn();

  const hasInviteUserPermission = checkRbacPermission(
    rbacPermissions,
    `/platforms/${currentTenant?.key ?? tenantKey}/#can_invite`,
  );

  const showsNewAgent =
    showTrialGatedAdminMenu ||
    studentCanCreateMentors ||
    showAnonymousAdminMenu ||
    (isLiveAdmin && isUserTypeAllowed(PERMISSION_GATES.agentsNew));

  const showsMyAgents =
    showTrialGatedAdminMenu ||
    studentCanCreateMentors ||
    showAnonymousAdminMenu ||
    (isLiveAdmin && isUserTypeAllowed(PERMISSION_GATES.agentsMy));

  // A genuine non-admin gets Invites only through RBAC, hence the
  // `enableRBAC` guard: `checkRbacPermission` is true when RBAC is off.
  const showsInvites = isLiveAdmin
    ? hasInviteUserPermission && isUserTypeAllowed(PERMISSION_GATES.invites)
    : showTrialGatedAdminMenu ||
      showAnonymousAdminMenu ||
      (!isAdmin && config.enableRBAC() && hasInviteUserPermission);

  return {
    isAdmin,
    isLiveAdmin,
    showTrialGatedAdminMenu,
    studentCanCreateMentors,
    showAnonymousAdminMenu,
    hasInviteUserPermission,
    showsNewAgent,
    showsMyAgents,
    showsInvites,
  };
}
