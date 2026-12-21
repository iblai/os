import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

import {
  PERMISSION_GATES,
  useAdminEntryAccess,
} from '../use-admin-entry-access';

let isAdmin: boolean;
let userIsStudent: boolean;
let loggedIn: boolean;
let trialGated: boolean;
let enableRBAC: boolean;
let granted: string[];
let allowedGates: object[];
const checkedResources: string[] = [];

vi.mock('next/navigation', () => ({
  useParams: () => ({ tenantKey: 'route-tenant' }),
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  useShowFreeTrialDialog: () => ({
    isNewlyUserOnPreFreeOrAdvertisingMode: () => trialGated,
  }),
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  selectRbacPermissions: () => ({}),
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: (selector: () => unknown) => selector(),
}));

vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: (_: object, resource: string) => {
    checkedResources.push(resource);
    return !enableRBAC || granted.includes(resource);
  },
}));

vi.mock('@/hooks/use-user', () => ({
  useIsAdmin: () => isAdmin,
  useUserIsStudent: () => userIsStudent,
  useCurrentTenant: () => ({ currentTenant: { key: 'acme' } }),
}));

vi.mock('@/hooks/use-user-type', () => ({
  useUserType: () => ({
    isUserTypeAllowed: (gate: object) => allowedGates.includes(gate),
  }),
}));

vi.mock('@/lib/config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/config')>();
  return {
    ...actual,
    config: { ...actual.config, enableRBAC: () => enableRBAC },
  };
});

vi.mock('@/lib/utils', () => ({ isLoggedIn: () => loggedIn }));

const run = () => renderHook(() => useAdminEntryAccess()).result.current;

describe('useAdminEntryAccess', () => {
  beforeEach(() => {
    isAdmin = false;
    userIsStudent = true;
    loggedIn = true;
    trialGated = false;
    enableRBAC = true;
    granted = [];
    allowedGates = [];
    checkedResources.length = 0;
  });

  it('shows a live admin every entry their gates allow', () => {
    isAdmin = true;
    userIsStudent = false;
    granted = ['/platforms/acme/#can_invite'];
    allowedGates = [
      PERMISSION_GATES.agentsNew,
      PERMISSION_GATES.agentsMy,
      PERMISSION_GATES.invites,
    ];
    expect(run()).toMatchObject({
      isAdmin: true,
      isLiveAdmin: true,
      showsNewAgent: true,
      showsMyAgents: true,
      showsInvites: true,
    });
    expect(checkedResources).toContain('/platforms/acme/#can_invite');
  });

  it('hides Invites from a live admin without the invite permission', () => {
    isAdmin = true;
    userIsStudent = false;
    allowedGates = [PERMISSION_GATES.invites];
    expect(run().showsInvites).toBe(false);
  });

  it('hides every entry from an admin in User view, whatever RBAC grants', () => {
    isAdmin = true;
    granted = ['/mentors/#create', '/platforms/acme/#can_invite'];
    expect(run()).toMatchObject({
      isLiveAdmin: false,
      studentCanCreateMentors: false,
      showsNewAgent: false,
      showsMyAgents: false,
      showsInvites: false,
    });
  });

  it('hides every entry from a plain non-admin', () => {
    expect(run()).toMatchObject({
      showsNewAgent: false,
      showsMyAgents: false,
      showsInvites: false,
    });
  });

  it('shows New Agent and My Agents to a non-admin who may create agents', () => {
    granted = ['/mentors/#create'];
    expect(run()).toMatchObject({
      studentCanCreateMentors: true,
      showsNewAgent: true,
      showsMyAgents: true,
      showsInvites: false,
    });
  });

  it('shows Invites to a non-admin with the invite permission', () => {
    granted = ['/platforms/acme/#can_invite'];
    expect(run().showsInvites).toBe(true);
  });

  it('gives a non-admin no Invites through RBAC when RBAC is off', () => {
    enableRBAC = false;
    expect(run().showsInvites).toBe(false);
  });

  it.each([
    ['signed out', () => (loggedIn = false), 'showAnonymousAdminMenu'],
    ['trial-gated', () => (trialGated = true), 'showTrialGatedAdminMenu'],
  ])('shows a %s person every entry', (_, arrange, flag) => {
    arrange();
    expect(run()).toMatchObject({
      [flag]: true,
      showsNewAgent: true,
      showsMyAgents: true,
      showsInvites: true,
    });
  });

  it('names the RBAC resource each gate falls back to', () => {
    expect(PERMISSION_GATES.agentsNew.rbacResource(7)).toBe('/mentors/#create');
    expect(PERMISSION_GATES.analytics.rbacResource(7)).toBe(
      '/mentors/7/#view_analytics',
    );
  });
});
