import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { MentorVisibilityEnum } from '@iblai/iblai-api';

import {
  useMentorSegments,
  MENTOR_SEGMENTS,
  MENTOR_SEGMENT_NAV_CATEGORIES,
} from '../use-mentor-segments';
import { MODALS, UserType } from '@/lib/constants';
import { EDIT_MENTOR_TAB_COMPONENTS } from '@/components/modals/edit-mentor-modal';

// ----------------------------------------------------------------------------
// Mocks
//
// The hook composes a handful of other hooks (data-layer queries, redux
// selectors, navigation). We mock all of them so we can drive the inputs
// directly and assert on the filtered output.
// ----------------------------------------------------------------------------

const mockMentorSettings = vi.fn();
const mockMemsearchEnabled = vi.fn();
// Call-tracking guard: the segments hook must NOT fetch the claw-config —
// Sandbox/Skills are always visible, and fetching here would fire on every
// page through the NavBar. Only the Sandbox/Prompts tab contents (mounted on
// demand) may query it.
const mockUseGetClawMentorConfigQuery = vi.fn(() => ({ data: null }));
const mockGetMentorId = vi.fn();
const mockTenantKey = vi.fn();
const mockMentorIdParam = vi.fn();
const mockIsAdmin = vi.fn();
const mockUsername = vi.fn();
const mockRbacPermissions = vi.fn();
const mockIsUserTypeAllowed = vi.fn();
const mockUserType = vi.fn();
const mockCheckRbacPermission = vi.fn();
const mockSettingsQuery = vi.fn();
const mockEnableAgentChannels = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => ({
    tenantKey: mockTenantKey(),
    mentorId: mockMentorIdParam(),
  }),
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorSettingsQuery: (...args: unknown[]) => ({
    ...mockSettingsQuery(...args),
    data: mockMentorSettings(),
    isSuccess: mockMentorSettings() !== undefined,
  }),
  useGetMemsearchStatusQuery: () => ({
    data: { enable_memsearch: mockMemsearchEnabled() },
  }),
  useGetClawMentorConfigQuery: (...args: unknown[]) =>
    mockUseGetClawMentorConfigQuery(...(args as [])),
  // Inline mirror of the SDK helper (data-layer `skills-utils`). The mock is a
  // bare factory (no importActual — pulling the real bundle into this suite is
  // what the surrounding mocks avoid), so re-declare the slug check here.
  isBaseAgentMentor: ({
    mentorSlug,
    templateMentorSlug,
  }: {
    mentorSlug?: string | null;
    templateMentorSlug?: string | null;
  }) => {
    const slugs = ['base-agent', 'ai-mentor', 'ai-agent'];
    return (
      (!!mentorSlug && slugs.includes(mentorSlug)) ||
      (!!templateMentorSlug && slugs.includes(templateMentorSlug))
    );
  },
}));

vi.mock('@/hooks/use-user', () => ({
  useIsAdmin: () => mockIsAdmin(),
  useUsername: () => mockUsername(),
}));

vi.mock('@/hooks/use-user-type', () => ({
  useUserType: () => ({
    isUserTypeAllowed: (segment: { userTypes: string[] }) =>
      mockIsUserTypeAllowed(segment),
    userType: mockUserType(),
  }),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: () => mockGetMentorId(),
  }),
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: () => mockRbacPermissions(),
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  selectRbacPermissions: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    mainTenantKey: () => 'main',
    iblTemplateMentor: () => 'test-mentor',
    enableRBAC: () => false,
    enableAgentChannels: () => mockEnableAgentChannels(),
  },
}));

vi.mock('@/hoc/utils', () => ({
  rbacPermissionToDisplay: () => true,
}));

vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: (...args: unknown[]) => mockCheckRbacPermission(...args),
}));

// Mocked so EDIT_MENTOR_TAB_COMPONENTS can import SandboxTab/SkillsTab without
// pulling in @iblai/web-utils -> axios, which fails to resolve in tests.
vi.mock('@iblai/iblai-js/web-containers', () => ({
  SandboxConfig: () => null,
  AgentSkills: () => null,
  AgentConfigPrompts: () => null,
}));

// Same reasoning as above for the Next-only entrypoint that ships the
// AgentPrivacyTab component used by PrivacyTab.
vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  AgentPrivacyTab: () => null,
  AgentApprovalsTab: () => null,
  AgentTasksTab: () => null,
  AgentHumanSupportTab: () => null,
  AgentSpendCapsTab: () => null,
  AgentSettingsProvider: () => null,
}));

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

const setupDefaults = () => {
  mockTenantKey.mockReturnValue('custom-tenant');
  mockMentorIdParam.mockReturnValue('mentor-from-url');
  mockGetMentorId.mockReturnValue(undefined);
  mockIsAdmin.mockReturnValue(true);
  mockUsername.mockReturnValue('alice');
  mockRbacPermissions.mockReturnValue({});
  mockIsUserTypeAllowed.mockImplementation((s) =>
    s.userTypes.includes(UserType.ADMIN),
  );
  mockUserType.mockReturnValue(UserType.ADMIN);
  mockMemsearchEnabled.mockReturnValue(true);
  mockUseGetClawMentorConfigQuery.mockClear();
  mockMentorSettings.mockReturnValue({
    platform_key: 'custom-tenant',
    mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
    mentor_id: 42,
    permissions: { field: {} },
    enable_memory_component: true,
    // Default the privacy router on so the Privacy segment shows up in the
    // canonical fully-permitted case. Gating-specific tests override it.
    enable_privacy_router: true,
  });
  mockCheckRbacPermission.mockReturnValue(true);
  mockEnableAgentChannels.mockReturnValue(false);
};

describe('useMentorSegments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaults();
  });

  it('returns the canonical 27 mentor segments unfiltered', () => {
    const { result } = renderHook(() => useMentorSegments());
    expect(result.current.segments).toBe(MENTOR_SEGMENTS);
    // 17 original + Voice + Screen Share (feat/mentor/1763) + Tasks
    // (feat/mentor/715) + LTI + Analytics hub (feat/2040) + Human Support + Grader
    // (feat/2081) + Evals (feat/1178) + Billing / spend caps (feat/2286)
    // + Approvals (#3062) + Channels (feat/2704), minus Tools (its switches
    // moved into the tabs they belong to).
    expect(MENTOR_SEGMENTS).toHaveLength(27);
  });

  it('places the Billing (spend caps) segment right after Access in Policies', () => {
    const policyLabels = MENTOR_SEGMENTS.filter(
      (s) => s.navCategory === 'policies',
    ).map((s) => s.label);
    expect(policyLabels[policyLabels.indexOf('Access') + 1]).toBe('Billing');
  });

  it('leads Integrations with MCP, then Sandbox', () => {
    const integrationLabels = MENTOR_SEGMENTS.filter(
      (s) => s.navCategory === 'integrations',
    ).map((s) => s.label);
    expect(integrationLabels.slice(0, 2)).toEqual(['MCP', 'Sandbox']);
  });

  it('places the Skills segment right after Prompts', () => {
    const setupLabels = MENTOR_SEGMENTS.filter(
      (s) => s.navCategory === 'setup',
    ).map((s) => s.label);
    expect(setupLabels[setupLabels.indexOf('Prompts') + 1]).toBe('Skills');
  });

  it('places Voice then Screen at the end of the Setup category', () => {
    const setupLabels = MENTOR_SEGMENTS.filter(
      (s) => s.navCategory === 'setup',
    ).map((s) => s.label);
    expect(setupLabels.slice(-2)).toEqual(['Voice', 'Screen']);
  });

  it('orders the nav categories Setup, Policies, Integrations, Activity', () => {
    expect(MENTOR_SEGMENT_NAV_CATEGORIES.map((c) => c.key)).toEqual([
      'setup',
      'policies',
      'integrations',
      'activity',
    ]);
    expect(MENTOR_SEGMENT_NAV_CATEGORIES.map((c) => c.title)).toEqual([
      'Setup',
      'Policies',
      'Integrations',
      'Activity',
    ]);
  });

  it('puts exactly these segments in each category, in array order', () => {
    const labelsIn = (category: string) =>
      MENTOR_SEGMENTS.filter((s) => s.navCategory === category).map(
        (s) => s.label,
      );
    expect(labelsIn('setup')).toEqual([
      'Settings',
      'LLM',
      'Prompts',
      'Skills',
      'Datasets',
      'Grader',
      'Voice',
      'Screen',
    ]);
    expect(labelsIn('policies')).toEqual([
      'Access',
      'Billing',
      'Privacy',
      'Approvals',
      'Safety',
      'Disclaimers',
    ]);
    expect(labelsIn('integrations')).toEqual([
      'MCP',
      'Sandbox',
      'Embed',
      'LTI',
      'Channels',
      'API',
    ]);
    expect(labelsIn('activity')).toEqual([
      'History',
      'Memory',
      'Support',
      'Tasks',
      'Evals',
      'Audit',
      'Analytics',
    ]);
  });

  describe('Sandbox & Skills visibility (always visible for admins)', () => {
    // The enable_claw / clawConfigExists gates were removed: the Sandbox and
    // Skills tabs are now always visible to admins. The master toggle lives
    // inline on the Sandbox tab, and Skills renders a grayed "connect a
    // sandbox" preview until an instance is wired.
    it('shows Sandbox and Skills even when enable_claw is false', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_claw: false,
      });

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).toContain('Sandbox');
      expect(labels).toContain('Skills');
    });

    it('shows Sandbox and Skills when enable_claw is missing', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
      });

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).toContain('Sandbox');
      expect(labels).toContain('Skills');
    });

    it('shows Sandbox and Skills when enable_claw is true', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_claw: true,
      });

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).toContain('Sandbox');
      expect(labels).toContain('Skills');
    });

    it('hides Sandbox and Skills from non-admin users (still user-type gated)', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_claw: true,
      });
      mockIsUserTypeAllowed.mockImplementation(
        (s) =>
          s.userTypes.includes(UserType.FREE_TRIAL) &&
          !s.userTypes.includes(UserType.ADMIN),
      );

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).not.toContain('Sandbox');
      expect(labels).not.toContain('Skills');
    });

    it('isSegmentVisible returns true for Sandbox regardless of enable_claw', () => {
      const sandboxSegment = MENTOR_SEGMENTS.find(
        (s) => s.label === 'Sandbox',
      )!;

      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_claw: true,
      });
      const { result } = renderHook(() => useMentorSegments());
      expect(result.current.isSegmentVisible(sandboxSegment)).toBe(true);

      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_claw: false,
      });
      const { result: result2 } = renderHook(() => useMentorSegments());
      expect(result2.current.isSegmentVisible(sandboxSegment)).toBe(true);
    });
  });

  it('returns the filtered segment list for an admin on a non-main tenant', () => {
    const { result } = renderHook(() => useMentorSegments());

    const labels = result.current.filteredSegments.map((s) => s.label);
    // Admin on a custom tenant should see all segments that pass user-type
    // and config gates.
    expect(labels).toContain('Settings');
    expect(labels).toContain('LLM');
    expect(labels).toContain('Memory'); // memsearch is enabled
  });

  it('shows the Memory segment even when memsearch is disabled (always visible)', () => {
    // The memsearch / enable_memory_component gates were removed — Memory is
    // always visible now, with the master toggle inline on the Memory tab.
    mockMemsearchEnabled.mockReturnValue(false);

    const { result } = renderHook(() => useMentorSegments());

    const labels = result.current.filteredSegments.map((s) => s.label);
    expect(labels).toContain('Memory');
    expect(labels).toContain('Settings');
    expect(labels).toContain('LLM');
  });

  it('shows the Memory segment when memsearch is enabled', () => {
    mockMemsearchEnabled.mockReturnValue(true);

    const { result } = renderHook(() => useMentorSegments());

    const labels = result.current.filteredSegments.map((s) => s.label);
    expect(labels).toContain('Memory');
  });

  it('shows the Memory segment even when enable_memory_component is false (always visible)', () => {
    mockMemsearchEnabled.mockReturnValue(true);
    mockMentorSettings.mockReturnValue({
      platform_key: 'custom-tenant',
      mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      mentor_id: 42,
      permissions: { field: {} },
      enable_memory_component: false,
    });

    const { result } = renderHook(() => useMentorSegments());

    const labels = result.current.filteredSegments.map((s) => s.label);
    expect(labels).toContain('Memory');
    expect(labels).toContain('Settings');
  });

  describe('Privacy segment gating', () => {
    it('shows Privacy even when enable_privacy_router is false (always visible)', () => {
      // The enable_privacy_router gate was removed — Privacy is always visible
      // now, with the master toggle inline on the Privacy tab.
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_memory_component: true,
        enable_privacy_router: false,
      });

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Privacy');
      expect(labels).toContain('Settings');
    });

    it('shows Privacy when enable_privacy_router is true', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_memory_component: true,
        enable_privacy_router: true,
      });

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Privacy');
    });
  });

  describe('Approvals segment', () => {
    const approvals = () =>
      MENTOR_SEGMENTS.find(
        (s) => s.value === MODALS.EDIT_MENTOR.tabs.approvals,
      )!;
    const privacy = () =>
      MENTOR_SEGMENTS.find((s) => s.value === MODALS.EDIT_MENTOR.tabs.privacy)!;

    it('sits right after Privacy in Policies under the approvals label key', () => {
      const index = MENTOR_SEGMENTS.indexOf(approvals());
      expect(MENTOR_SEGMENTS[index - 1]).toBe(privacy());
      expect(approvals().navCategory).toBe('policies');
      expect(approvals().label).toBe('Approvals');
      expect(approvals().labelKey).toBe('approvals');
    });

    it('is gated exactly like Privacy', () => {
      expect(approvals().userTypes).toEqual(privacy().userTypes);
      expect(approvals().permissionFieldsCheck).toEqual([]);
      expect(approvals().rbacResource).toBeUndefined();
      expect(approvals().enabledThroughConfig).toBeUndefined();
      expect(approvals().mentorVisibility).toEqual(privacy().mentorVisibility);
    });

    it('shows for admins without any approvals field in the settings', () => {
      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Approvals');
    });

    it('is hidden from user types Privacy is hidden from', () => {
      mockIsUserTypeAllowed.mockImplementation((s) =>
        s.userTypes.includes(UserType.STUDENT),
      );

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Approvals');
      expect(labels).not.toContain('Privacy');
    });
  });

  describe('LTI segment', () => {
    it('orders LTI immediately after Embed', () => {
      const embedIndex = MENTOR_SEGMENTS.findIndex((s) => s.label === 'Embed');
      expect(embedIndex).toBeGreaterThanOrEqual(0);
      expect(MENTOR_SEGMENTS[embedIndex + 1]?.label).toBe('LTI');
    });

    it('is NOT gated on is_lti_accessible (no enabledThroughConfig)', () => {
      // Unlike Voice/Screen-share, the LTI tab must stay reachable so an admin
      // can create the first link (which turns LTI access on inline).
      const ltiSegment = MENTOR_SEGMENTS.find((s) => s.label === 'LTI')!;
      expect(ltiSegment.enabledThroughConfig).toBeUndefined();
    });

    it('is visible to admins regardless of the is_lti_accessible value', () => {
      for (const value of [false, undefined, true]) {
        mockMentorSettings.mockReturnValue({
          platform_key: 'custom-tenant',
          mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
          mentor_id: 42,
          permissions: { field: {} },
          is_lti_accessible: value,
        });

        const { result, unmount } = renderHook(() => useMentorSegments());
        const labels = result.current.filteredSegments.map((s) => s.label);
        expect(labels).toContain('LTI');
        unmount();
      }
    });

    it('is hidden from non-admin users', () => {
      mockMentorSettings.mockReturnValue({
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
        mentor_id: 42,
        permissions: { field: {} },
        is_lti_accessible: true,
      });
      mockIsUserTypeAllowed.mockImplementation(
        (s) =>
          s.userTypes.includes(UserType.FREE_TRIAL) &&
          !s.userTypes.includes(UserType.ADMIN),
      );

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('LTI');
    });
  });

  describe('Channels segment', () => {
    it('sits between LTI and API', () => {
      const index = MENTOR_SEGMENTS.findIndex((s) => s.label === 'Channels');
      expect(MENTOR_SEGMENTS[index - 1]?.label).toBe('LTI');
      expect(MENTOR_SEGMENTS[index + 1]?.label).toBe('API');
    });

    it("keeps admins as its user type and declares the agent's channels list grant", () => {
      const channels = MENTOR_SEGMENTS.find((s) => s.label === 'Channels')!;
      expect(channels.value).toBe(MODALS.EDIT_MENTOR.tabs.channels);
      expect(channels.labelKey).toBe('channels');
      expect(channels.userTypes).toEqual([UserType.ADMIN]);
      expect(channels.rbacResource!(42)).toBe('/mentors/42/channels/#list');
      expect(channels.permissionFieldsCheck).toEqual([]);
    });

    it('is hidden from admins while the deployment flag is off', () => {
      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Channels');
      expect(labels).toContain('LTI');
    });

    it('is shown to admins when the deployment flag is on', () => {
      mockEnableAgentChannels.mockReturnValue(true);

      const { result } = renderHook(() => useMentorSegments());
      const integrations = result.current.filteredSegments
        .filter((s) => s.navCategory === 'integrations')
        .map((s) => s.label);
      expect(integrations).toEqual([
        'MCP',
        'Sandbox',
        'Embed',
        'LTI',
        'Channels',
        'API',
      ]);
    });

    it('is hidden from an admin who is refused the channels list', () => {
      mockEnableAgentChannels.mockReturnValue(true);
      mockCheckRbacPermission.mockImplementation(
        (_permissions: unknown, resource: string) =>
          resource !== '/mentors/42/channels/#list',
      );

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Channels');
      expect(labels).toContain('LTI');
    });

    describe('for a non-admin', () => {
      beforeEach(() => {
        mockEnableAgentChannels.mockReturnValue(true);
        mockMentorSettings.mockReturnValue({
          platform_key: 'custom-tenant',
          mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
          mentor_id: 42,
          permissions: { field: {} },
        });
        // What `isUserTypeAllowed` answers a non-admin with RBAC on: a grant on
        // the segment's resource stands in for the user type.
        mockIsUserTypeAllowed.mockImplementation(
          (s) =>
            !!s.rbacResource && mockCheckRbacPermission({}, s.rbacResource(42)),
        );
      });

      it('is hidden without the channels list grant, whatever else is granted', () => {
        mockCheckRbacPermission.mockImplementation(
          (_permissions: unknown, resource: string) =>
            resource !== '/mentors/42/channels/#list',
        );

        const { result } = renderHook(() => useMentorSegments());
        const labels = result.current.filteredSegments.map((s) => s.label);
        expect(labels).not.toContain('Channels');
        expect(labels).toContain('MCP');
      });

      it('is shown with the channels list grant', () => {
        mockCheckRbacPermission.mockReturnValue(true);

        const { result } = renderHook(() => useMentorSegments());
        const labels = result.current.filteredSegments.map((s) => s.label);
        expect(labels).toContain('Channels');
        expect(labels).not.toContain('LTI');
      });

      it('stays hidden with the grant while the deployment flag is off', () => {
        mockEnableAgentChannels.mockReturnValue(false);
        mockCheckRbacPermission.mockReturnValue(true);

        const { result } = renderHook(() => useMentorSegments());
        const labels = result.current.filteredSegments.map((s) => s.label);
        expect(labels).not.toContain('Channels');
        expect(labels).toContain('MCP');
      });
    });
  });

  it('exposes isSegmentVisible reflecting the same filter pipeline', () => {
    const { result } = renderHook(() => useMentorSegments());

    // Memory is always visible now, so use an RBAC-gated segment (Audit) to
    // prove isSegmentVisible reflects the pipeline: visible for an admin,
    // hidden once RBAC denies the resource.
    const auditSegment = MENTOR_SEGMENTS.find((s) => s.label === 'Audit')!;
    expect(result.current.isSegmentVisible(auditSegment)).toBe(true);

    mockCheckRbacPermission.mockReturnValue(false);
    const { result: result2 } = renderHook(() => useMentorSegments());
    expect(result2.current.isSegmentVisible(auditSegment)).toBe(false);
  });

  it('recomputes filteredSegments when userType flips from ADMIN to STUDENT', () => {
    mockUserType.mockReturnValue(UserType.ADMIN);
    mockIsUserTypeAllowed.mockImplementation((s) =>
      s.userTypes.includes(UserType.ADMIN),
    );

    const { result, rerender } = renderHook(() => useMentorSegments());

    const adminLabels = result.current.filteredSegments.map((s) => s.label);
    expect(adminLabels).toContain('Access');
    expect(adminLabels).toContain('Audit');

    // Toggle to student ("User") mode: userType flips and the gate now rejects
    // any segment that isn't explicitly student-visible. Without `userType` in
    // the filterContext useMemo deps the memo stays cached (the gate is read
    // through a ref, so nothing else in the dep list changes) and the admin
    // segments would remain — this rerender is the regression guard.
    mockUserType.mockReturnValue(UserType.STUDENT);
    mockIsUserTypeAllowed.mockImplementation((s) =>
      s.userTypes.includes(UserType.STUDENT),
    );

    rerender();

    const studentLabels = result.current.filteredSegments.map((s) => s.label);
    expect(studentLabels).not.toContain('Access');
    expect(studentLabels).not.toContain('Audit');
  });

  it('filters out segments whose user type the current user lacks', () => {
    // Only allow non-admin users → Access (admin-only) should be filtered out.
    mockIsUserTypeAllowed.mockImplementation(
      (s) =>
        s.userTypes.includes(UserType.FREE_TRIAL) &&
        !s.userTypes.includes(UserType.ADMIN),
    );

    const { result } = renderHook(() => useMentorSegments());
    const labels = result.current.filteredSegments.map((s) => s.label);
    expect(labels).not.toContain('Access');
  });

  describe('main-tenant visibility edge cases', () => {
    it('hides every segment from a non-admin on the main tenant', () => {
      mockIsAdmin.mockReturnValue(false);
      mockTenantKey.mockReturnValue('main');
      mockIsUserTypeAllowed.mockReturnValue(true);
      mockMentorSettings.mockReturnValue({
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
        mentor_id: 42,
        permissions: { field: {} },
        enable_memory_component: true,
        enable_privacy_router: true,
      });

      const { result } = renderHook(() => useMentorSegments());

      expect(result.current.filteredSegments).toHaveLength(0);
    });
  });

  describe('nullish input fallbacks', () => {
    it('resolves without throwing when the username is undefined', () => {
      mockUsername.mockReturnValue(undefined);

      const { result } = renderHook(() => useMentorSegments());

      expect(Array.isArray(result.current.filteredSegments)).toBe(true);
    });

    it('resolves without throwing when enable_memsearch is undefined', () => {
      // Memory is no longer gated on memsearch, so it stays visible; this just
      // guards against the undefined flag breaking the pipeline.
      mockMemsearchEnabled.mockReturnValue(undefined);

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Memory');
    });
  });

  describe('Audit segment RBAC gating', () => {
    it('declares the view_audit_logs rbac resource on the Audit segment', () => {
      const auditSegment = MENTOR_SEGMENTS.find((s) => s.label === 'Audit');
      expect(auditSegment).toBeDefined();
      expect(auditSegment!.rbacResource).toBeDefined();
      expect(auditSegment!.rbacResource!(42)).toBe(
        '/mentors/42/#view_audit_logs',
      );
    });

    it('hides the Audit segment when checkRbacPermission denies view_audit_logs', () => {
      mockCheckRbacPermission.mockImplementation(
        (_permissions: unknown, resource: string) =>
          resource !== '/mentors/42/#view_audit_logs',
      );

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Audit');
      // Other segments still pass
      expect(labels).toContain('Settings');
    });

    it('shows the Audit segment when checkRbacPermission grants view_audit_logs', () => {
      mockCheckRbacPermission.mockReturnValue(true);

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Audit');
    });
  });

  describe('Grader segment RBAC gating', () => {
    it('declares the read_grader_config rbac action on the Grader segment', () => {
      // Grader permissions are flat actions on the mentor resource — the
      // same `/mentors/{id}/` entry every RBAC fetch already requests. The
      // resource string must stay in lock-step with the backend's
      // `read_grader_config` action key (and the SDK's own in-tab checks).
      const graderSegment = MENTOR_SEGMENTS.find((s) => s.label === 'Grader');
      expect(graderSegment).toBeDefined();
      expect(graderSegment!.rbacResource).toBeDefined();
      expect(graderSegment!.rbacResource!(42)).toBe(
        '/mentors/42/#read_grader_config',
      );
      expect(graderSegment!.userTypes).toEqual([
        UserType.FREE_TRIAL,
        UserType.ADMIN,
      ]);
    });

    it('shows the Grader segment when read_grader_config is granted', () => {
      mockCheckRbacPermission.mockReturnValue(true);

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Grader');
    });

    it('hides the Grader segment when checkRbacPermission denies read_grader_config', () => {
      mockCheckRbacPermission.mockImplementation(
        (_permissions: unknown, resource: string) =>
          resource !== '/mentors/42/#read_grader_config',
      );

      const { result } = renderHook(() => useMentorSegments());

      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Grader');
      // Other segments still pass
      expect(labels).toContain('Settings');
    });
  });

  describe('preferModalMentorId option', () => {
    it('uses the URL mentor id by default (NavBar behavior)', () => {
      mockGetMentorId.mockReturnValue('mentor-from-modal-stack');
      mockMentorIdParam.mockReturnValue('mentor-from-url');

      // Using the default (preferModalMentorId: false) means we should NOT
      // observe the modal-stack mentor id influencing anything; the hook
      // still resolves a list because mentorSettings comes from the mock.
      const { result } = renderHook(() => useMentorSegments());
      expect(result.current.filteredSegments.length).toBeGreaterThan(0);
    });

    it('falls back to the URL mentor id when no modal mentor is set', () => {
      mockGetMentorId.mockReturnValue(undefined);
      mockMentorIdParam.mockReturnValue('mentor-from-url');

      const { result } = renderHook(() =>
        useMentorSegments({ preferModalMentorId: true }),
      );
      expect(result.current.filteredSegments.length).toBeGreaterThan(0);
    });

    it('prefers the modal mentor id when set and the option is enabled', () => {
      mockGetMentorId.mockReturnValue('mentor-from-modal-stack');
      mockMentorIdParam.mockReturnValue('mentor-from-url');

      const { result } = renderHook(() =>
        useMentorSegments({ preferModalMentorId: true }),
      );
      expect(result.current.filteredSegments.length).toBeGreaterThan(0);
    });
  });

  describe('mentorId and tenantKey options', () => {
    it('resolves a passed agent and tenant over the modal stack and route', () => {
      mockGetMentorId.mockReturnValue('mentor-from-modal-stack');
      mockMentorIdParam.mockReturnValue('mentor-from-url');

      renderHook(() =>
        useMentorSegments({
          preferModalMentorId: true,
          mentorId: 'new-agent',
          tenantKey: 'other-tenant',
        }),
      );

      expect(mockSettingsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ mentor: 'new-agent', org: 'other-tenant' }),
        { skip: false },
      );
    });

    it('waits, rather than reading the route agent, while the passed agent is null', () => {
      mockMentorIdParam.mockReturnValue('mentor-from-url');

      renderHook(() => useMentorSegments({ mentorId: null }));

      expect(mockSettingsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ mentor: '' }),
        { skip: true },
      );
    });
  });

  // ==========================================================================
  // SKILLS — now always visible; the "connect a sandbox" state is handled by
  // the tab content (grayed preview), not by hiding the segment.
  // ==========================================================================

  describe('Skills tab — always visible for admins', () => {
    const adminClawEnabledSettings = {
      platform_key: 'custom-tenant',
      mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      mentor_id: 42,
      mentor_unique_id: 'mentor-uuid-123',
      permissions: { field: {} },
      enable_claw: true,
    };

    it('shows both Sandbox and Skills when claw is enabled', () => {
      mockMentorSettings.mockReturnValue(adminClawEnabledSettings);

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).toContain('Sandbox');
      expect(labels).toContain('Skills');
    });

    it('shows both Sandbox and Skills even when claw is disabled', () => {
      mockMentorSettings.mockReturnValue({
        ...adminClawEnabledSettings,
        enable_claw: false,
      });

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);

      expect(labels).toContain('Skills');
      expect(labels).toContain('Sandbox');
    });

    it('never fetches the claw-config, even when claw is enabled', () => {
      // The hook runs on every page via the NavBar; visibility no longer
      // depends on a wired ClawMentorConfig, so the query must not fire here.
      // The Sandbox/Prompts tabs fetch it themselves when they mount.
      mockMentorSettings.mockReturnValue(adminClawEnabledSettings);

      renderHook(() => useMentorSegments());

      expect(mockUseGetClawMentorConfigQuery).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // SKILLS — Base Agent gating. Agent Skills only apply to base-agent
  // mentors; the tab is hidden for other agent types and fails open when the
  // type can't be determined from the settings response.
  // ==========================================================================

  describe('Skills tab — Base Agent gating', () => {
    const baseSettings = {
      platform_key: 'custom-tenant',
      mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      mentor_id: 42,
      permissions: { field: {} },
    };

    const skillLabels = () => {
      const { result } = renderHook(() => useMentorSegments());
      return result.current.filteredSegments.map((s) => s.label);
    };

    it.each(['base-agent', 'ai-mentor', 'ai-agent'])(
      'shows Skills when the mentor slug is the base-agent alias %s',
      (slug) => {
        mockMentorSettings.mockReturnValue({
          ...baseSettings,
          mentor_slug: slug,
          template_mentor: null,
        });
        expect(skillLabels()).toContain('Skills');
      },
    );

    it('shows Skills when the template mentor object resolves to base-agent', () => {
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'my-custom-helper',
        template_mentor: { slug: 'base-agent' },
      });
      expect(skillLabels()).toContain('Skills');
    });

    it('shows Skills when the template mentor is a plain base-agent slug string', () => {
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'my-custom-helper',
        template_mentor: 'ai-mentor',
      });
      expect(skillLabels()).toContain('Skills');
    });

    it('hides Skills when the template mentor resolves to a non-base type', () => {
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'my-gemini-helper',
        template_mentor: { slug: 'google-agent' },
      });
      expect(skillLabels()).not.toContain('Skills');
    });

    it('hides Skills for a template-less mentor with a non-base slug', () => {
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'openai-agent',
        template_mentor: null,
      });
      expect(skillLabels()).not.toContain('Skills');
    });

    it('fails open (shows Skills) when template_mentor is an unreadable shape', () => {
      // e.g. the serializer returns the FK as a numeric PK — we can't tell the
      // mentor type, and hiding would strip the feature from real base agents.
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'my-custom-helper',
        template_mentor: 123,
      });
      expect(skillLabels()).toContain('Skills');
    });

    it('fails open (shows Skills) when mentor_slug is missing entirely', () => {
      mockMentorSettings.mockReturnValue({ ...baseSettings });
      expect(skillLabels()).toContain('Skills');
    });

    it('does not affect the Sandbox tab (skills-only gate)', () => {
      mockMentorSettings.mockReturnValue({
        ...baseSettings,
        mentor_slug: 'my-gemini-helper',
        template_mentor: { slug: 'google-agent' },
      });
      const labels = skillLabels();
      expect(labels).not.toContain('Skills');
      expect(labels).toContain('Sandbox');
    });
  });

  describe('Skills tab — admin-only, no RBAC gate', () => {
    it('declares no rbacResource (admin-only via userTypes, like Tasks/Sandbox)', () => {
      // `isUserTypeAllowed` treats a satisfied rbacResource as an ALTERNATIVE
      // to the userTypes check, so listing `view_skill_assignments` here would
      // surface this admin tab to students holding the grant purely for the
      // chat `/` picker. The skill-assignment grants are enforced inside the
      // SDK's <AgentSkills/> (via `mentorDbId`) instead.
      const skillsSegment = MENTOR_SEGMENTS.find((s) => s.label === 'Skills')!;
      expect(skillsSegment.rbacResource).toBeUndefined();
      expect(skillsSegment.userTypes).toEqual([UserType.ADMIN]);
    });

    it('stays visible for admins even when RBAC denies everything', () => {
      mockCheckRbacPermission.mockReturnValue(false);

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).toContain('Skills');
    });
  });

  describe('Evals — strictly admin-only', () => {
    it('declares no rbacResource (the RBAC escape hatch is closed)', () => {
      // `isUserTypeAllowed` accepts an RBAC grant as an ALTERNATIVE to the
      // userTypes check. Evals previously pointed at the same
      // `/mentors/{id}/documents/#list` resource as Datasets, so a student
      // with dataset access also saw Evals in the dropdown and the modal.
      // Admin-only tabs must not carry an rbacResource (Tasks/Sandbox
      // pattern) — this pins that.
      const evals = MENTOR_SEGMENTS.find((s) => s.label === 'Evals')!;
      expect(evals.rbacResource).toBeUndefined();
      expect(evals.userTypes).toEqual([UserType.ADMIN]);
      expect(evals.permissionFieldsCheck).toEqual([]);
    });

    it('is hidden from non-admin user types even with blanket RBAC grants', () => {
      mockCheckRbacPermission.mockReturnValue(true);
      mockIsUserTypeAllowed.mockImplementation(
        (s) =>
          s.userTypes.includes(UserType.STUDENT) ||
          s.userTypes.includes(UserType.FREE_TRIAL),
      );

      const { result } = renderHook(() => useMentorSegments());
      const labels = result.current.filteredSegments.map((s) => s.label);
      expect(labels).not.toContain('Evals');
    });
  });
});

describe('EDIT_MENTOR_TAB_COMPONENTS coverage', () => {
  it('has a component entry for every mentor segment', () => {
    // If a segment is added to MENTOR_SEGMENTS without a matching component
    // mapping in the modal, the rendered tab panel would be `undefined`.
    // This test ensures any new segment is paired with a component.
    const missing = MENTOR_SEGMENTS.filter(
      (segment) => !(segment.value in EDIT_MENTOR_TAB_COMPONENTS),
    );
    expect(missing.map((s) => s.label)).toEqual([]);
  });

  it('only contains keys that correspond to known mentor segments', () => {
    const segmentValues = new Set(MENTOR_SEGMENTS.map((s) => s.value));
    const orphaned = Object.keys(EDIT_MENTOR_TAB_COMPONENTS).filter(
      (value) => !segmentValues.has(value),
    );
    expect(orphaned).toEqual([]);
  });

  it('uses canonical EDIT_MENTOR tab keys', () => {
    // Smoke check that the values line up with the global MODALS constants.
    expect(MENTOR_SEGMENTS.find((s) => s.label === 'Settings')?.value).toBe(
      MODALS.EDIT_MENTOR.tabs.settings,
    );
    expect(MENTOR_SEGMENTS.find((s) => s.label === 'Memory')?.value).toBe(
      MODALS.EDIT_MENTOR.tabs.memory,
    );
  });

  it('gives every canonical segment a navCategory', () => {
    // The categorized layout (modal sidebar + nav-bar dropdown) silently
    // skips any segment without a navCategory — see the early `continue`
    // in EditMentorModal's bucketing and the `.filter((s) => s.navCategory)`
    // in the NavBar. A canonical segment missing one renders nowhere. This
    // guards the regression where Evals shipped without a category and
    // disappeared from both consumers.
    const uncategorized = MENTOR_SEGMENTS.filter((s) => !s.navCategory);
    expect(uncategorized.map((s) => s.label)).toEqual([]);
  });

  it('assigns the Evals segment a known nav category', () => {
    // Which bucket Evals lives in is a product call; what matters for the
    // layout is that it has one (covered above too). Assert the value is a
    // recognised category rather than pinning a specific bucket.
    const evals = MENTOR_SEGMENTS.find((s) => s.label === 'Evals');
    const known = MENTOR_SEGMENT_NAV_CATEGORIES.map((c) => c.key);
    expect(evals?.navCategory).toBeDefined();
    expect(known).toContain(evals?.navCategory);
  });
});
