import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  screen,
  cleanup,
  waitFor,
  fireEvent,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MentorVisibilityEnum } from '@iblai/iblai-api';
import { EditMentorModal } from './index';
import { modalReducer, type ModalInfo } from '@/features/navigation/slice';
import { mentorApiSlice } from '@iblai/iblai-js/data-layer';
import rbacReducer from '@/features/rbac/rbac-slice';
import { MODALS, UserType } from '@/lib/constants';

global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

const pushMock = vi.fn();
const changeModalTabMock = vi.fn();
let mockSearchParamsRaw = '';
let mockIsAdmin = true;
let mockGetEditMentorTab: string | undefined = MODALS.EDIT_MENTOR.tabs.settings;
let mockGetMentorId: string | null = 'mentor456';
type GatedItem = {
  userTypes: string[];
  rbacResource?: (mentorDbId: number) => string;
};
let mockIsUserTypeAllowed: (item: GatedItem) => boolean = (item) =>
  item.userTypes.includes(UserType.ADMIN) ||
  item.userTypes.includes(UserType.FREE_TRIAL);
let mockEnableRBAC = false;
let mockEnableAgentChannels = false;
let mockCheckRbacPermissionResult = true;
let mockRefusedRbacResources: string[] = [];
let mockMentorSettings: any = null;
let mockIsSuccess = true;

const dfp = {
  mentor_name: { read: true, write: true },
  mentor_description: { read: true, write: true },
  profile_image: { read: true, write: true },
  mentor_visibility: { read: true, write: true },
  metadata: { read: true, write: true },
  allow_anonymous: { read: true, write: true },
  is_lti_accessible: { read: true, write: true },
  show_attachment: { read: true, write: true },
  show_voice_call: { read: true, write: true },
  show_voice_record: { read: true, write: true },
  llm_provider: { read: true, write: true },
  system_prompt: { read: true, write: true },
  proactive_prompt: { read: true, write: true },
  guided_prompt_instructions: { read: true, write: true },
  safety_system_prompt: { read: true, write: true },
  moderation_system_prompt: { read: true, write: true },
  moderation_response: { read: true, write: true },
  safety_response: { read: true, write: true },
  disclaimer: { read: true, write: true },
  mentor_tools: { read: true, write: true },
  custom_css: { read: true, write: true },
};

function dms() {
  return {
    mentor: 'Test Mentor',
    mentor_id: 123,
    mentor_unique_id: 'mentor456',
    platform_key: 'tenant123',
    mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
    permissions: { field: { ...dfp } },
    // The Memory segment is gated on this flag (in addition to memsearch).
    // Default to true so the canonical fully-permitted-mentor case still
    // exposes the Memory tab in tests that don't override settings.
    enable_memory_component: true,
    // Gates the Privacy tab segment; default on so the Privacy tab shows.
    enable_privacy_router: true,
  };
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/platform/tenant123/mentor456',
  useParams: () => ({ tenantKey: 'tenant123', mentorId: 'mentor456' }),
  useSearchParams: () => new URLSearchParams(mockSearchParamsRaw),
}));

vi.mock('@/hooks/use-user', () => ({
  useIsAdmin: () => mockIsAdmin,
  useUsername: () => 'testuser',
}));

vi.mock('@/hooks/use-user-type', () => ({
  useUserType: () => ({
    isUserTypeAllowed: (item: GatedItem) => mockIsUserTypeAllowed(item),
    userType: UserType.ADMIN,
  }),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    changeModalTab: changeModalTabMock,
    getEditMentorTab: () => mockGetEditMentorTab,
    getMentorId: () => mockGetMentorId,
  }),
}));

vi.mock('@iblai/iblai-js/data-layer', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@iblai/iblai-js/data-layer')>();
  return {
    ...actual,
    useGetMentorSettingsQuery: () => ({
      data: mockMentorSettings,
      isLoading: false,
      isSuccess: mockIsSuccess,
    }),
    useGetMemsearchStatusQuery: () => ({
      data: { enable_memsearch: true },
    }),
    // The mentor-segments hook now queries the claw-config to gate the Skills
    // segment. We don't add the clawApiSlice middleware to the test store, so
    // mock the hook to return `null` (no wired config) — Skills stays hidden.
    useGetClawMentorConfigQuery: () => ({ data: null }),
    // EditMentorModal hydrates the mentor's RBAC on open via this hook; stub
    // to keep the test Redux store free of the coreApiSlice middleware.
    useGetRbacPermissionsMutation: () => [
      () => ({ unwrap: () => Promise.resolve({}) }),
      { isLoading: false },
    ],
  };
});

vi.mock('@/lib/config', () => ({
  config: {
    mainTenantKey: () => 'main',
    iblTemplateMentor: () => 'ai-mentor',
    environment: () => 'test',
    authUrl: () => '',
    lmsUrl: () => '',
    dmUrl: () => '',
    axdUrl: () => '',
    mentorUrl: () => '',
    mentorIframeUrl: () => '',
    externalPricingPageUrl: () => '',
    stripeEnabled: () => 'true',
    baseWsUrl: () => '',
    liveKitServerUrl: () => '',
    mentorSettingsDisclaimer: () => '',
    iframeFromOldMentor: () => 'false',
    enableRBAC: () => mockEnableRBAC,
    enableAgentChannels: () => mockEnableAgentChannels,
    sentryDsn: () => '',
    helpCenterUrl: () => '',
    supportEmail: () => '',
    enableGravatarOnProfilePic: () => 'false',
    defaultEmbedCssUrl: () => '',
    appBannerLink: () => '',
    appBannerLinkText: () => '',
    appBannerBadge: () => '',
    appBannerText: () => '',
    showAppBanner: () => 'false',
    mentorTrainingMaximumFileSize: () => '60',
    hideAnalytics: () => 'false',
    showBaseMentor: () => false,
    disabedDatasets: () => '',
    advertisingEnabled: () => false,
    disabledAnalyticsReports: () => '',
    platformBaseDomain: () => 'example.com',
    iblPlatform: () => 'mentor',
    iblEnableSpecialLogoWhenIframed: () => 'false',
  },
}));

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

// @iblai/iblai-js/web-containers transitively imports @iblai/web-utils which imports
// axios — which fails to resolve in Vitest's transform pipeline. Stub it here
// so importing the tabs barrel (which re-exports SandboxTab/PromptsTab that use
// these components) doesn't break the test.
vi.mock('@iblai/iblai-js/web-containers', () => ({
  SandboxConfig: () => null,
  AgentConfigPrompts: () => null,
}));

// The settings slot now renders the SDK-wired wrapper from its own module
// (index.tsx no longer imports SettingsTab from ./tabs). Mock the wrapper so
// the existing settings-tab assertions keep exercising the settings panel.
vi.mock('./settings-tab', () => ({
  SettingsTab: () => <div data-testid="settings-tab">Settings Tab</div>,
}));

// Same for the LLM slot — index.tsx now renders the SDK-wired wrapper from
// ./llm-tab instead of the OS-local LLMTab in ./tabs.
vi.mock('./llm-tab', () => ({
  LLMTab: () => <div data-testid="llm-tab">LLM Tab</div>,
}));

vi.mock('./tabs', () => ({
  PromptsTab: () => <div data-testid="prompts-tab">Prompts Tab</div>,
  McpTab: () => <div data-testid="mcp-tab">MCP Tab</div>,
  SafetyTab: () => <div data-testid="safety-tab">Safety Tab</div>,
  SpendCapsTab: () => <div data-testid="spend-caps-tab">Spend Caps Tab</div>,
  PrivacyTab: () => <div data-testid="privacy-tab">Privacy Tab</div>,
  ApprovalsTab: () => <div data-testid="approvals-tab">Approvals Tab</div>,
  TasksTab: () => <div data-testid="tasks-tab">Tasks Tab</div>,
  HistoryTab: () => <div data-testid="history-tab">History Tab</div>,
  EvaluationTab: () => <div data-testid="evaluation-tab">Evaluation Tab</div>,
  ApiTab: () => <div data-testid="api-tab">API Tab</div>,
  EmbedTab: () => <div data-testid="embed-tab">Embed Tab</div>,
  AccessTab: () => <div data-testid="access-tab">Access Tab</div>,
  SandboxTab: () => <div data-testid="sandbox-tab">Sandbox Tab</div>,
  SkillsTab: () => <div data-testid="skills-tab">Skills Tab</div>,
  GraderTab: () => <div data-testid="grader-tab">Grader Tab</div>,
  AuditLogTab: () => <div data-testid="audit-log-tab">Audit Log Tab</div>,
  VoiceTab: () => <div data-testid="voice-tab">Voice Tab</div>,
  ScreenShareTab: () => (
    <div data-testid="screenshare-tab">Screen Share Tab</div>
  ),
  HumanSupportTab: () => (
    <div data-testid="human-support-tab">Human Support Tab</div>
  ),
  LtiTab: () => <div data-testid="lti-tab">LTI Tab</div>,
  ChannelsTab: () => <div data-testid="channels-tab">Channels Tab</div>,
  AnalyticsTab: () => <div data-testid="analytics-tab">Analytics Tab</div>,
}));

vi.mock('./tabs/datasets-tab/agent-datasets-tab', () => ({
  AgentDatasetsTabWrapper: () => (
    <div data-testid="datasets-tab">Datasets Tab</div>
  ),
}));

vi.mock('./tabs/memory-tab', () => ({
  MemoryTab: () => <div data-testid="memory-tab">Memory Tab</div>,
}));

vi.mock('./disclaimers-tab', () => ({
  DisclaimersTab: () => (
    <div data-testid="disclaimers-tab">Disclaimers Tab</div>
  ),
}));

vi.mock('@/hoc/utils', () => ({
  rbacPermissionToDisplay: (pf: string[], perms: any) => {
    if (!mockEnableRBAC || !perms || pf.length === 0) return true;
    for (const f of pf) {
      if (perms[f]?.read) return true;
    }
    return false;
  },
}));

vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: (_permissions: object, resource: string) =>
    mockCheckRbacPermissionResult &&
    !mockRefusedRbacResources.includes(resource),
}));

function createTestStore(ps: ModalInfo[] = [], rp: object = {}) {
  return configureStore({
    reducer: {
      modals: modalReducer,
      rbac: rbacReducer,
      [mentorApiSlice.reducerPath]: mentorApiSlice.reducer,
    },
    middleware: (g) =>
      g({ serializableCheck: false }).concat(mentorApiSlice.middleware),
    preloadedState: {
      modals: {
        modalStack: ps,
        customAlertDialog: {
          message: '',
          validateTrigger: '',
          cancelTrigger: '',
          isOpen: false,
          title: '',
        },
        iframeCloseButton: false,
        darkMode: false,
        shortcutsModal: false,
      },
      rbac: { rbacPermissions: rp },
    },
  });
}

function renderM(isOpen = true, onClose = vi.fn(), store = createTestStore()) {
  return render(
    <Provider store={store}>
      <EditMentorModal isOpen={isOpen} onClose={onClose} />
    </Provider>,
  );
}

describe('EditMentorModal', () => {
  beforeEach(() => {
    cleanup();
    pushMock.mockReset();
    changeModalTabMock.mockReset();
    mockSearchParamsRaw = '';
    mockIsAdmin = true;
    mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.settings;
    mockGetMentorId = 'mentor456';
    mockEnableRBAC = false;
    mockEnableAgentChannels = false;
    mockCheckRbacPermissionResult = true;
    mockRefusedRbacResources = [];
    mockIsSuccess = true;
    mockIsUserTypeAllowed = (item) =>
      item.userTypes.includes(UserType.ADMIN) ||
      item.userTypes.includes(UserType.FREE_TRIAL);
    mockMentorSettings = dms();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('renders dialog when isOpen true', () => {
      renderM(true);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('no dialog when isOpen false', () => {
      renderM(false);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows Edit Mentor title', async () => {
      renderM();
      await waitFor(() => {
        const h = screen
          .getAllByRole('heading')
          .find((el) => el.textContent?.includes('Edit Agent'));
        expect(h).toBeTruthy();
      });
    });

    it('shows Edit Mentor fallback', async () => {
      mockGetMentorId = null;
      renderM();
      await waitFor(() => {
        const h = screen
          .getAllByRole('heading')
          .find((el) => el.textContent?.includes('Edit Agent'));
        expect(h).toBeTruthy();
      });
    });

    it('sr-only description', async () => {
      renderM();
      await waitFor(() => {
        const d = screen.getByText(
          /Edit Agent settings, prompts, tools, safety/i,
        );
        expect(d).toHaveClass('sr-only');
      });
    });

    it('default settings tab', async () => {
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('settings-tab')).toBeInTheDocument(),
      );
    });
  });

  describe('Active Tab', () => {
    it('uses getEditMentorTab', async () => {
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.llm;
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('llm-tab')).toBeInTheDocument(),
      );
    });

    it('defaults to settings', async () => {
      mockGetEditMentorTab = undefined;
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('settings-tab')).toBeInTheDocument(),
      );
    });

    it('opens settings for a tab that no longer exists', async () => {
      mockGetEditMentorTab = 'tools';
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('settings-tab')).toBeInTheDocument(),
      );
      expect(
        document
          .getElementById(`desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`)
          ?.getAttribute('data-state'),
      ).toBe('active');
    });
  });

  describe('handleTabChange', () => {
    it('LLM tab trigger is clickable and has correct role', async () => {
      renderM();
      await waitFor(() => {
        const llmTab = document.getElementById(
          `desktop-tab-${MODALS.EDIT_MENTOR.tabs.llm}`,
        );
        expect(llmTab).toBeTruthy();
        expect(llmTab?.getAttribute('role')).toBe('tab');
        expect(llmTab?.getAttribute('type')).toBe('button');
      });
    });

    it('Prompts tab trigger is clickable and has correct value', async () => {
      renderM();
      await waitFor(() => {
        const promptsTab = document.getElementById(
          `desktop-tab-${MODALS.EDIT_MENTOR.tabs.prompts}`,
        );
        expect(promptsTab).toBeTruthy();
        expect(promptsTab?.getAttribute('role')).toBe('tab');
        // The active tab should be settings by default, prompts should be inactive
        expect(promptsTab?.getAttribute('data-state')).toBe('inactive');
      });
    });

    it('active settings tab has data-state active', async () => {
      renderM();
      await waitFor(() => {
        const settingsTab = document.getElementById(
          `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
        );
        expect(settingsTab?.getAttribute('data-state')).toBe('active');
      });
    });
  });

  describe('Desktop Sidebar', () => {
    it('tablist aria-label', async () => {
      renderM();
      await waitFor(() => {
        expect(
          screen
            .getAllByRole('tablist')
            .find(
              (t) => t.getAttribute('aria-label') === 'Agent settings tabs',
            ),
        ).toBeTruthy();
      });
    });

    it('desktop-tab IDs', async () => {
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('aria-controls', async () => {
      renderM();
      await waitFor(() => {
        expect(
          document
            .getElementById(`desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`)
            ?.getAttribute('aria-controls'),
        ).toBe(`panel-${MODALS.EDIT_MENTOR.tabs.settings}`);
      });
    });

    it('panel aria-labelledby', async () => {
      renderM();
      await waitFor(() => {
        const p = document.getElementById(
          `panel-${MODALS.EDIT_MENTOR.tabs.settings}`,
        );
        expect(p).toBeInTheDocument();
        expect(p?.getAttribute('aria-labelledby')).toBe(
          `tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
        );
      });
    });
  });

  describe('Mobile Tabs', () => {
    it('multiple tablists', async () => {
      renderM();
      await waitFor(() =>
        expect(screen.getAllByRole('tablist').length).toBeGreaterThanOrEqual(2),
      );
    });

    it('narrow screen tabs', async () => {
      Object.defineProperty(window, 'innerWidth', {
        value: 500,
        writable: true,
      });
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(`tab-${MODALS.EDIT_MENTOR.tabs.settings}`),
        ).toBeInTheDocument(),
      );
    });

    it('tablet tabs', async () => {
      Object.defineProperty(window, 'innerWidth', {
        value: 1024,
        writable: true,
      });
      renderM();
      await waitFor(() =>
        expect(screen.getAllByRole('tablist').length).toBeGreaterThanOrEqual(2),
      );
    });

    it('overflow dropdown', async () => {
      Object.defineProperty(window, 'innerWidth', {
        value: 500,
        writable: true,
      });
      renderM();
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toBeInTheDocument(),
      );
    });
  });

  describe('Tab Filtering', () => {
    it('shows tabs for ADMIN/FREE_TRIAL', async () => {
      renderM();
      await waitFor(() => {
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument();
        // Skills is admin-only and lives in the Setup category (the
        // default active category), so it renders alongside Settings.
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.skills}`,
          ),
        ).toBeInTheDocument();
      });
    });

    it('filters when user type STUDENT', async () => {
      mockIsUserTypeAllowed = (i) => i.userTypes.includes(UserType.STUDENT);
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('shows when mentor not on main tenant', async () => {
      mockIsAdmin = false;
      mockMentorSettings = {
        ...dms(),
        platform_key: 'custom',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('shows when visibility matches for admin', async () => {
      mockMentorSettings = {
        ...dms(),
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('filters when visibility no match', async () => {
      mockIsAdmin = false;
      mockMentorSettings = {
        ...dms(),
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('filters when RBAC fails', async () => {
      mockCheckRbacPermissionResult = false;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('shows when RBAC passes', async () => {
      mockCheckRbacPermissionResult = true;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('filters when field perms missing RBAC on', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = { ...dms(), permissions: { field: {} } };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('shows empty permissionFieldsCheck tabs', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = { ...dms(), permissions: { field: {} } };
      renderM();
      // Skills has an empty permissionFieldsCheck and lives in the default
      // Setup category, so it renders under permissive RBAC.
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.skills}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('no tabs when null settings', async () => {
      mockMentorSettings = null;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('no tabs when undefined settings', async () => {
      mockMentorSettings = undefined;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });
  });

  describe('getMentorId fallback', () => {
    it('uses truthy getMentorId', async () => {
      mockGetMentorId = 'x';
      renderM();
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toBeInTheDocument(),
      );
    });

    it('fallback on null', async () => {
      mockGetMentorId = null;
      renderM();
      await waitFor(() =>
        expect(
          screen
            .getAllByRole('heading')
            .find((h) => h.textContent?.includes('Edit Agent')),
        ).toBeTruthy(),
      );
    });

    it('fallback on empty', async () => {
      mockGetMentorId = '';
      renderM();
      await waitFor(() =>
        expect(
          screen
            .getAllByRole('heading')
            .find((h) => h.textContent?.includes('Edit Agent')),
        ).toBeTruthy(),
      );
    });
  });

  describe('onClose', () => {
    it('calls onClose', async () => {
      const fn = vi.fn();
      renderM(true, fn);
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toBeInTheDocument(),
      );
      const b = screen.getByRole('button', { name: /close/i });
      if (b) {
        fireEvent.click(b);
        expect(fn).toHaveBeenCalled();
      }
    });
  });

  describe('All Tabs', () => {
    const cases = [
      { t: MODALS.EDIT_MENTOR.tabs.settings, id: 'settings-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.access, id: 'access-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.llm, id: 'llm-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.prompts, id: 'prompts-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.safety, id: 'safety-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.privacy, id: 'privacy-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.approvals, id: 'approvals-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.tasks, id: 'tasks-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.disclaimer, id: 'disclaimers-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.mcp, id: 'mcp-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.memory, id: 'memory-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.history, id: 'history-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.datasets, id: 'datasets-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.api, id: 'api-tab' },
      { t: MODALS.EDIT_MENTOR.tabs.embed, id: 'embed-tab' },
    ];
    cases.forEach(({ t, id }) => {
      it(`renders ${t}`, async () => {
        mockGetEditMentorTab = t;
        renderM();
        await waitFor(() => expect(screen.getByTestId(id)).toBeInTheDocument());
      });
    });
  });

  describe('Channels tab', () => {
    it('renders the Channels tab for an admin when agent channels are on', async () => {
      mockEnableAgentChannels = true;
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.channels;
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('channels-tab')).toBeInTheDocument(),
      );
      expect(
        screen.getAllByRole('tab', { name: 'Channels' }).length,
      ).toBeGreaterThan(0);
    });

    it('offers no Channels tab while agent channels are off', async () => {
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.api;
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('api-tab')).toBeInTheDocument(),
      );
      expect(screen.queryByRole('tab', { name: 'Channels' })).toBeNull();
      expect(screen.queryByTestId('channels-tab')).toBeNull();
    });

    it('opens settings for a Channels link while agent channels are off', async () => {
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.channels;
      renderM();
      await waitFor(() =>
        expect(screen.getByTestId('settings-tab')).toBeInTheDocument(),
      );
      expect(
        document
          .getElementById(`desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`)
          ?.getAttribute('data-state'),
      ).toBe('active');
      expect(screen.queryByTestId('channels-tab')).toBeNull();
    });

    describe('gated on the channels grant', () => {
      const CHANNELS_LIST_GRANT = '/mentors/123/channels/#list';

      // What `isUserTypeAllowed` answers a non-admin with RBAC on: a grant on
      // the tab's resource stands in for the user type.
      const signInNonAdmin = (refused: string[]) => {
        mockIsAdmin = false;
        mockEnableRBAC = true;
        mockEnableAgentChannels = true;
        mockRefusedRbacResources = refused;
        mockIsUserTypeAllowed = (item) =>
          !!item.rbacResource && !refused.includes(item.rbacResource(123));
      };

      it('offers no Channels tab to a non-admin without the grant', async () => {
        signInNonAdmin([CHANNELS_LIST_GRANT]);
        mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.api;
        renderM();
        await waitFor(() =>
          expect(screen.getByTestId('api-tab')).toBeInTheDocument(),
        );
        expect(screen.queryByRole('tab', { name: 'Channels' })).toBeNull();
      });

      it('opens settings for a non-admin following a Channels link', async () => {
        signInNonAdmin([CHANNELS_LIST_GRANT]);
        mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.channels;
        renderM();
        await waitFor(() =>
          expect(screen.getByTestId('settings-tab')).toBeInTheDocument(),
        );
        expect(
          document
            .getElementById(`desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`)
            ?.getAttribute('data-state'),
        ).toBe('active');
        expect(screen.queryByTestId('channels-tab')).toBeNull();
      });

      it('renders the Channels tab for a non-admin holding the grant', async () => {
        signInNonAdmin([]);
        mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.channels;
        renderM();
        await waitFor(() =>
          expect(screen.getByTestId('channels-tab')).toBeInTheDocument(),
        );
        expect(
          screen.getAllByRole('tab', { name: 'Channels' }).length,
        ).toBeGreaterThan(0);
        // An admins-only tab with no grant of its own stays out of reach.
        expect(screen.queryByRole('tab', { name: 'LTI' })).toBeNull();
      });
    });
  });

  describe('Edge Cases', () => {
    it('Access filtered STUDENTS visibility', async () => {
      mockMentorSettings = {
        ...dms(),
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
      };
      // Open on Policies, Access's own category, so the assertion fails if
      // the visibility filter lets Access through.
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.privacy;
      renderM();
      await waitFor(() => {
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.access}`,
          ),
        ).not.toBeInTheDocument();
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.privacy}`,
          ),
        ).toBeInTheDocument();
      });
    });

    it('empty permissionFieldsCheck passes', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = { ...dms(), permissions: { field: {} } };
      // MCP lives under the Integrations category. The sidebar only renders
      // segments belonging to the active category, so we open the modal
      // pre-pointed at MCP — the modal derives activeCategory from the
      // segment's navCategory, which puts MCP into the DOM.
      mockGetEditMentorTab = MODALS.EDIT_MENTOR.tabs.mcp;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(`desktop-tab-${MODALS.EDIT_MENTOR.tabs.mcp}`),
        ).toBeInTheDocument(),
      );
    });

    it('AND: field ok RBAC fail', async () => {
      mockCheckRbacPermissionResult = false;
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('AND: RBAC ok field fail', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = {
        ...dms(),
        permissions: { field: { x: { read: true, write: true } } },
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('AND: both fail', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = false;
      mockMentorSettings = {
        ...dms(),
        permissions: { field: { x: { read: true, write: true } } },
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });

    it('visibility false branch', async () => {
      mockIsAdmin = false;
      mockMentorSettings = {
        ...dms(),
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });
  });

  describe('Full 13 tabs', () => {
    // The sidebar now groups segments under four category tabs, and only
    // the segments belonging to the active category render. We exercise each
    // category by opening the modal with that category's first segment as
    // the active tab — the modal derives activeCategory from navCategory and
    // mounts the category's segments. Re-mount with cleanup() between
    // groups so each fresh render reflects the new mockGetEditMentorTab.
    const groups: Array<{ tabs: string[] }> = [
      // Setup
      {
        tabs: [
          MODALS.EDIT_MENTOR.tabs.settings,
          MODALS.EDIT_MENTOR.tabs.llm,
          MODALS.EDIT_MENTOR.tabs.prompts,
          MODALS.EDIT_MENTOR.tabs.datasets,
        ],
      },
      // Policies
      {
        tabs: [
          MODALS.EDIT_MENTOR.tabs.access,
          MODALS.EDIT_MENTOR.tabs.spend_caps,
          MODALS.EDIT_MENTOR.tabs.safety,
          MODALS.EDIT_MENTOR.tabs.disclaimer,
        ],
      },
      // Integrations
      {
        tabs: [
          MODALS.EDIT_MENTOR.tabs.mcp,
          MODALS.EDIT_MENTOR.tabs.api,
          MODALS.EDIT_MENTOR.tabs.embed,
        ],
      },
      // Activity
      {
        tabs: [MODALS.EDIT_MENTOR.tabs.memory, MODALS.EDIT_MENTOR.tabs.history],
      },
    ];

    for (const [idx, group] of groups.entries()) {
      it(`category #${idx + 1} renders all its tabs`, async () => {
        mockGetEditMentorTab = group.tabs[0];
        renderM();
        await waitFor(() => {
          for (const v of group.tabs)
            expect(
              document.getElementById(`desktop-tab-${v}`),
            ).toBeInTheDocument();
        });
      });
    }
  });

  describe('Re-runs', () => {
    it('handles settings null', async () => {
      const { rerender } = renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
      mockMentorSettings = null;
      rerender(
        <Provider store={createTestStore()}>
          <EditMentorModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('updates on isSuccess', async () => {
      mockIsSuccess = false;
      mockMentorSettings = null;
      const { rerender } = renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
      mockIsSuccess = true;
      mockMentorSettings = dms();
      rerender(
        <Provider store={createTestStore()}>
          <EditMentorModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });
  });

  describe('STUDENTS visibility', () => {
    it('shows STUDENTS tabs', async () => {
      mockMentorSettings = {
        ...dms(),
        platform_key: 'tenant123',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });
  });

  describe('Partial perms', () => {
    it('partial read ok', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = {
        ...dms(),
        permissions: { field: { mentor_name: { read: true, write: false } } },
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });

    it('all read false hides', async () => {
      mockEnableRBAC = true;
      mockCheckRbacPermissionResult = true;
      mockMentorSettings = {
        ...dms(),
        permissions: {
          field: {
            mentor_name: { read: false, write: true },
            mentor_description: { read: false, write: true },
            profile_image: { read: false, write: true },
            mentor_visibility: { read: false, write: true },
            metadata: { read: false, write: true },
            allow_anonymous: { read: false, write: true },
            is_lti_accessible: { read: false, write: true },
            show_attachment: { read: false, write: true },
            show_voice_call: { read: false, write: true },
            show_voice_record: { read: false, write: true },
          },
        },
      };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).not.toBeInTheDocument(),
      );
    });
  });

  describe('Missing perms', () => {
    it('undefined perms ok', async () => {
      mockMentorSettings = { ...dms(), permissions: undefined };
      renderM();
      await waitFor(() =>
        expect(
          document.getElementById(
            `desktop-tab-${MODALS.EDIT_MENTOR.tabs.settings}`,
          ),
        ).toBeInTheDocument(),
      );
    });
  });
});
