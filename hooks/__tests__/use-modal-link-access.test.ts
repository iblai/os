import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useModalLinkAccess } from '../use-modal-link-access';
import type { ModalInfo } from '@/features/navigation/slice';

const entry = {
  isAdmin: false,
  isLiveAdmin: false,
  showTrialGatedAdminMenu: false,
  showAnonymousAdminMenu: false,
  showsNewAgent: false,
  showsMyAgents: false,
  showsInvites: false,
};
let access: typeof entry;
let rbac: {
  mentorPermissionsLoaded: boolean;
  platformPermissionsLoaded: boolean;
};
let enableRBAC: boolean;
let settingsQuery: { data?: object; isSuccess: boolean; isError: boolean };
let visibleSegments: object[];
let params: { tenantKey?: string; mentorId?: string };
const settingsQueryMock = vi.fn();
const filterMock = vi.fn();

vi.mock('next/navigation', () => ({ useParams: () => params }));

vi.mock('@/hooks/use-admin-entry-access', () => ({
  useAdminEntryAccess: () => access,
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  selectRbacPermissions: () => ({ mentors: {} }),
  selectMentorPermissionsLoaded: () => rbac.mentorPermissionsLoaded,
  selectPlatformPermissionsLoaded: () => rbac.platformPermissionsLoaded,
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: (selector: () => unknown) => selector(),
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorSettingsQuery: (args: unknown, options: unknown) => {
    settingsQueryMock(args, options);
    return settingsQuery;
  },
}));

vi.mock('@/lib/mentor-segments', () => ({
  MENTOR_SEGMENTS: ['settings', 'llm', 'prompts', 'audit_log', 'analytics'].map(
    (value) => ({ value }),
  ),
  filterMentorSegments: (...args: unknown[]) => {
    filterMock(...args);
    return visibleSegments;
  },
  mentorSegmentConfigFlags: () => ({ isBaseAgent: true }),
}));

let username: string | null;
vi.mock('@/hooks/use-user', () => ({ useUsername: () => username }));

const onDemandMock = vi.fn();
vi.mock('@/hooks/use-platform-permissions-on-demand', () => ({
  usePlatformPermissionsOnDemand: (tenantKey?: string, enabled?: boolean) =>
    onDemandMock(tenantKey, enabled),
}));

vi.mock('@/hooks/use-user-type', () => ({
  useUserType: () => ({ isUserTypeAllowed: () => false }),
}));

vi.mock('@/lib/config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/config')>();
  return {
    ...actual,
    config: { ...actual.config, enableRBAC: () => enableRBAC },
  };
});

const verdicts = (stack: ModalInfo[]) =>
  renderHook(() => useModalLinkAccess(stack)).result.current;
const verdict = (modal: ModalInfo) => verdicts([modal])[0];

const admin = { ...entry, isAdmin: true, isLiveAdmin: true };
const adminInUserView = { ...entry, isAdmin: true };

describe('useModalLinkAccess', () => {
  beforeEach(() => {
    access = { ...entry };
    rbac = { mentorPermissionsLoaded: true, platformPermissionsLoaded: true };
    enableRBAC = true;
    settingsQuery = { data: { mentor_id: 7 }, isSuccess: true, isError: false };
    visibleSegments = [];
    onDemandMock.mockReset();
    username = 'learner';
    params = { tenantKey: 'acme', mentorId: 'agent-1' };
    settingsQueryMock.mockReset();
    filterMock.mockReset();
  });

  it('always allows the no-agent-selected window', () => {
    access = { ...entry, showAnonymousAdminMenu: true };
    expect(verdict({ name: 'no_mentor_selected' })).toBe('allowed');
  });

  it('refuses unknown windows, even for an admin', () => {
    access = admin;
    expect(verdict({ name: 'llm_providers' })).toBe('denied');
    expect(verdict({ name: 'whatever' })).toBe('denied');
  });

  describe('an admin', () => {
    beforeEach(() => {
      rbac = {
        mentorPermissionsLoaded: false,
        platformPermissionsLoaded: false,
      };
      access = {
        ...admin,
        showsNewAgent: true,
        showsMyAgents: true,
        showsInvites: true,
      };
    });

    it.each(['create_mentor', 'settings', 'invite_user', 'edit_mentor'])(
      'opens %s at once, without waiting on permissions',
      (name) => {
        expect(verdict({ name })).toBe('allowed');
      },
    );

    it('opens a prompt window on top of the edit window', () => {
      expect(
        verdicts([{ name: 'edit_mentor' }, { name: 'add_prompt' }]),
      ).toEqual(['allowed', 'allowed']);
    });

    it('never fetches agent settings for the check', () => {
      verdict({ name: 'edit_mentor' });
      expect(settingsQueryMock.mock.calls[0][1]).toEqual({ skip: true });
    });

    it('waits on platform permissions for Invites when RBAC is on', () => {
      access = { ...admin, showsInvites: false };
      expect(verdict({ name: 'invite_user' })).toBe('pending');
    });

    it('is refused Invites once platform permissions say no', () => {
      access = { ...admin, showsInvites: false };
      rbac.platformPermissionsLoaded = true;
      expect(verdict({ name: 'invite_user' })).toBe('denied');
    });

    it('is refused Invites without waiting when RBAC is off', () => {
      access = { ...admin, showsInvites: false };
      enableRBAC = false;
      expect(verdict({ name: 'invite_user' })).toBe('denied');
    });
  });

  describe('an admin in User view', () => {
    beforeEach(() => {
      access = adminInUserView;
      rbac = {
        mentorPermissionsLoaded: false,
        platformPermissionsLoaded: false,
      };
    });

    it.each(['create_mentor', 'settings', 'invite_user', 'edit_mentor'])(
      'is refused %s without waiting',
      (name) => {
        expect(verdict({ name })).toBe('denied');
      },
    );
  });

  describe('a non-admin', () => {
    it.each(['create_mentor', 'settings', 'invite_user', 'edit_mentor'])(
      'is refused %s when the entry point is hidden',
      (name) => {
        expect(verdict({ name })).toBe('denied');
      },
    );

    it('opens New Agent and My Agents where RBAC lets them create agents', () => {
      access = { ...entry, showsNewAgent: true, showsMyAgents: true };
      expect(verdict({ name: 'create_mentor' })).toBe('allowed');
      expect(verdict({ name: 'settings' })).toBe('allowed');
    });

    it('opens Invites where RBAC lets them invite', () => {
      access = { ...entry, showsInvites: true };
      expect(verdict({ name: 'invite_user' })).toBe('allowed');
    });

    it('waits on agent permissions before refusing New Agent or My Agents', () => {
      rbac.mentorPermissionsLoaded = false;
      expect(verdict({ name: 'create_mentor' })).toBe('pending');
      expect(verdict({ name: 'settings' })).toBe('pending');
    });

    it('waits on platform permissions before refusing Invites', () => {
      rbac.platformPermissionsLoaded = false;
      expect(verdict({ name: 'invite_user' })).toBe('pending');
    });

    it('asks for platform permissions itself while an Invites link waits', () => {
      rbac.platformPermissionsLoaded = false;
      verdict({ name: 'invite_user' });
      expect(onDemandMock).toHaveBeenLastCalledWith('acme', true);
    });

    it('asks for nothing when no Invites link waits on them', () => {
      rbac.platformPermissionsLoaded = false;
      verdict({ name: 'create_mentor' });
      expect(onDemandMock).toHaveBeenLastCalledWith('acme', false);
    });

    it('asks for nothing for someone signed out', () => {
      username = null;
      rbac.platformPermissionsLoaded = false;
      expect(verdict({ name: 'invite_user' })).toBe('denied');
      expect(onDemandMock).toHaveBeenLastCalledWith('acme', false);
    });

    it('asks for nothing once platform permissions are in', () => {
      verdict({ name: 'invite_user' });
      expect(onDemandMock).toHaveBeenLastCalledWith('acme', false);
    });

    it('asks for nothing when the entry point already shows Invites', () => {
      access = { ...entry, showsInvites: true };
      rbac.platformPermissionsLoaded = false;
      expect(verdict({ name: 'invite_user' })).toBe('allowed');
      expect(onDemandMock).toHaveBeenLastCalledWith('acme', false);
    });

    it('does not wait when RBAC is off', () => {
      enableRBAC = false;
      rbac = {
        mentorPermissionsLoaded: false,
        platformPermissionsLoaded: false,
      };
      expect(verdict({ name: 'create_mentor' })).toBe('denied');
      expect(verdict({ name: 'invite_user' })).toBe('denied');
    });

    it('opens the edit window when the Edit Agent menu shows them a tab', () => {
      visibleSegments = [
        { value: 'settings', navCategory: 'setup' },
        { value: 'llm', navCategory: 'setup' },
      ];
      expect(verdict({ name: 'edit_mentor', tab: 'llm' })).toBe('allowed');
      expect(settingsQueryMock.mock.calls[0]).toEqual([
        { mentor: 'agent-1', org: 'acme', userId: 'learner' },
        { skip: false },
      ]);
      expect(filterMock.mock.calls[0][1]).toMatchObject({
        isAdmin: false,
        tenantKey: 'acme',
        mentorSettings: { mentor_id: 7 },
        flags: { isBaseAgent: true },
      });
    });

    it('is refused the edit window when the menu shows no tab', () => {
      expect(verdict({ name: 'edit_mentor' })).toBe('denied');
      expect(verdict({ name: 'add_prompt' })).toBe('denied');
    });

    it('waits on the agent settings and permissions for the edit window', () => {
      settingsQuery = { isSuccess: false, isError: false };
      expect(verdict({ name: 'edit_mentor' })).toBe('pending');
      settingsQuery = { data: {}, isSuccess: true, isError: false };
      rbac.mentorPermissionsLoaded = false;
      expect(verdict({ name: 'edit_mentor' })).toBe('pending');
    });

    it('is refused the edit window when the agent settings fail', () => {
      settingsQuery = { isSuccess: false, isError: true };
      expect(verdict({ name: 'edit_mentor' })).toBe('denied');
    });

    it('is refused a tab the Edit Agent menu does not show them', () => {
      visibleSegments = [{ value: 'settings', navCategory: 'setup' }];
      expect(verdict({ name: 'edit_mentor', tab: 'settings' })).toBe('allowed');
      expect(verdict({ name: 'edit_mentor', tab: 'llm' })).toBe('denied');
    });

    it('is refused the edit window when analytics is all the menu shows', () => {
      visibleSegments = [{ value: 'analytics', navCategory: 'activity' }];
      expect(verdict({ name: 'edit_mentor' })).toBe('denied');
      expect(verdict({ name: 'edit_mentor', tab: 'analytics' })).toBe('denied');
    });

    describe('add_prompt', () => {
      const withPromptsField = (field?: object) => {
        settingsQuery = {
          data: {
            mentor_id: 7,
            permissions: { field: field ? { suggested_prompts: field } : {} },
          },
          isSuccess: true,
          isError: false,
        };
      };

      it('opens only where the Prompts tab shows', () => {
        withPromptsField({ read: true, write: true });
        visibleSegments = [{ value: 'settings', navCategory: 'setup' }];
        expect(verdict({ name: 'add_prompt' })).toBe('denied');
        visibleSegments = [{ value: 'prompts', navCategory: 'setup' }];
        expect(verdict({ name: 'add_prompt' })).toBe('allowed');
      });

      it('is refused where the Add New Prompt button is greyed out', () => {
        visibleSegments = [{ value: 'prompts', navCategory: 'setup' }];
        withPromptsField({ read: true, write: false });
        expect(verdict({ name: 'add_prompt' })).toBe('denied');
        withPromptsField({ read: false, write: true });
        expect(verdict({ name: 'add_prompt' })).toBe('denied');
      });

      it('follows RBAC when the agent lists no prompts permission', () => {
        visibleSegments = [{ value: 'prompts', navCategory: 'setup' }];
        withPromptsField();
        expect(verdict({ name: 'add_prompt' })).toBe('denied');
        enableRBAC = false;
        expect(verdict({ name: 'add_prompt' })).toBe('allowed');
      });
    });

    it('needs Settings for a link naming no tab, or one that no longer exists', () => {
      visibleSegments = [{ value: 'llm', navCategory: 'setup' }];
      expect(verdict({ name: 'edit_mentor' })).toBe('denied');
      expect(verdict({ name: 'edit_mentor', tab: 'tools' })).toBe('denied');
      visibleSegments = [{ value: 'settings', navCategory: 'setup' }];
      expect(verdict({ name: 'edit_mentor' })).toBe('allowed');
      expect(verdict({ name: 'edit_mentor', tab: 'tools' })).toBe('allowed');
    });

    it('is refused the edit window for another agent than the page one', () => {
      visibleSegments = [{ value: 'settings', navCategory: 'setup' }];
      expect(verdict({ name: 'edit_mentor', mentorId: 'agent-2' })).toBe(
        'denied',
      );
      expect(verdict({ name: 'edit_mentor', mentorId: 'agent-1' })).toBe(
        'allowed',
      );
    });

    it('is refused the edit window off an agent page', () => {
      params = { tenantKey: 'acme' };
      expect(verdict({ name: 'edit_mentor' })).toBe('denied');
      expect(settingsQueryMock.mock.calls[0][1]).toEqual({ skip: true });
    });

    it('does not fetch agent settings when no agent window is linked', () => {
      verdict({ name: 'settings' });
      expect(settingsQueryMock.mock.calls[0][1]).toEqual({ skip: true });
    });
  });

  it.each([
    ['signed out', { showAnonymousAdminMenu: true }],
    ['trial-gated', { showTrialGatedAdminMenu: true }],
  ])('refuses every admin window to a %s person', (_, flags) => {
    access = {
      ...entry,
      ...flags,
      showsNewAgent: true,
      showsMyAgents: true,
      showsInvites: true,
    };
    for (const name of [
      'create_mentor',
      'settings',
      'invite_user',
      'edit_mentor',
    ]) {
      expect(verdict({ name })).toBe('denied');
    }
  });
});
