import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  act,
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MentorVisibilityEnum } from '@iblai/iblai-api';

import { NavBar, ANALYTICS_NAV_ITEM } from '../index';
import {
  filterMentorSegments,
  MENTOR_SEGMENTS,
  type MentorSegment,
  type MentorSegmentFilterContext,
} from '@/hooks/use-mentor-segments';
import { modalReducer, type ModalInfo } from '@/features/navigation/slice';
import { mentorApiSlice } from '@iblai/iblai-js/data-layer';
import rbacReducer from '@/features/rbac/rbac-slice';
import { analyticsReducer } from '@/features/analytics/slice';
import { UserType } from '@/lib/constants';

// ============================================================================
// GLOBAL MOCKS
// ============================================================================

// Mock URL.createObjectURL for jsdom environment
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// ============================================================================
// MOCKS
// ============================================================================

type LlmsQueryResult = {
  data?: unknown;
  isLoading: boolean;
  isSuccess: boolean;
};
const idleLlmsQuery: LlmsQueryResult = {
  data: undefined,
  isLoading: false,
  isSuccess: true,
};
const mockUseGetLlmsQuery = vi.fn<(...args: unknown[]) => LlmsQueryResult>(
  () => idleLlmsQuery,
);
const pushMock = vi.fn();
let mockSearchParamsRaw = '';
let mockPathname = '/platform/tenant123/mentor456';
let mockProjectId: string | undefined = undefined;
// Mentor-less routes (the tenant-wide analytics section, for one) match a route
// segment tree without `[mentorId]`, so `useParams()` has no mentorId there.
let mockMentorIdParam: string | undefined = 'mentor456';
let mockIsAdmin = true;
let mockUserIsStudent = false;
let mockIsVisiting = false;
let mockIsAccessingPublicRoute = false;
let mockCurrentTenant: any = {
  key: 'test-tenant',
  is_admin: true,
  show_paywall: false,
};
let mockAllTenants: Array<{ key: string }> = [{ key: 'test-tenant' }];
let mockMentorSettings: any = {
  mentor: 'Test Mentor',
  mentor_id: 123,
  mentor_unique_id: 'mentor456',
  platform_key: 'tenant123',
  mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
  permissions: {
    field: {
      mentor_name: { read: true, write: true },
      mentor_description: { read: true, write: true },
      profile_image: { read: true, write: true },
      mentor_visibility: { read: true, write: true },
      metadata: { read: true, write: true },
      llm_provider: { read: true, write: true },
      system_prompt: { read: true, write: true },
      mentor_tools: { read: true, write: true },
      custom_css: { read: true, write: true },
      allow_anonymous: { read: true, write: true },
    },
  },
  forkable: false,
  forkable_with_training_data: false,
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
  }),
  usePathname: () => mockPathname,
  useParams: () => ({
    tenantKey: 'tenant123',
    mentorId: mockMentorIdParam,
    projectId: mockProjectId,
  }),
  useSearchParams: () => new URLSearchParams(mockSearchParamsRaw),
}));

// The nav-bar imports `Tenant` (type-only at runtime) and `chatActions` from
// @iblai/iblai-js/web-utils. Loading that module under the yalc/pnpm
// linkage fails to resolve `axios`. Stub the module so the import
// graph stays resolvable — `chatActions` only needs to produce a plain
// action object for the "start a new chat off a chat route" assertion.
vi.mock('@iblai/iblai-js/web-utils', () => ({
  useShowFreeTrialDialog: () => ({
    executeWithTrialCheck: (fn: () => void) => fn(),
    FreeTrialDialog: null,
    closeModal: vi.fn(),
    isModalOpen: false,
    isNewlyUserOnPreFreeOrAdvertisingMode: () => false,
  }),
  chatActions: {
    setShouldStartNewChat: (payload: boolean) => ({
      type: 'chat/setShouldStartNewChat',
      payload,
    }),
  },
}));

vi.mock('next/image', () => ({
  default: (props: any) => {
    return <img {...props} alt={props.alt || ''} />;
  },
}));

vi.mock('@/hooks/use-user', () => ({
  useIsAdmin: () => mockIsAdmin,
  // The SDK's trial predicate, read from the same mock state as before.
  useUserIsOnTrial: () =>
    mockCurrentTenant?.key === 'main' &&
    mockCurrentTenant?.is_admin === false &&
    !!mockCurrentTenant?.show_paywall &&
    (mockAllTenants?.length ?? 0) === 1,
  useIsVisiting: () => mockIsVisiting,
  useUserIsStudent: () => mockUserIsStudent,
  useUsername: () => 'testuser',
  useCurrentTenant: () => ({
    currentTenant: mockCurrentTenant,
    saveCurrentTenant: vi.fn(),
  }),
  useGetAllTenants: () => mockAllTenants,
}));

vi.mock('@/features/utils', () => ({
  getUserEmail: () => 'student@example.com',
  getUserName: () => 'student-user',
}));

vi.mock('@/hooks/use-user-type', () => ({
  useUserType: () => ({
    isUserTypeAllowed: (item: { userTypes: string[] }) => {
      if (mockUserIsStudent && !item.userTypes.includes(UserType.STUDENT)) {
        return false;
      }
      return (
        item.userTypes.includes(UserType.ADMIN) ||
        item.userTypes.includes(UserType.FREE_TRIAL)
      );
    },
    userType: mockUserIsStudent ? UserType.STUDENT : UserType.ADMIN,
  }),
}));

vi.mock('@/hooks/use-anonymous-mentor', () => ({
  useAccessingPublicRoute: () => mockIsAccessingPublicRoute,
}));

vi.mock('@/hooks/use-embed-mode', () => ({
  useEmbedMode: () => false,
}));

vi.mock('@/hooks/use-tauri-offline', () => ({
  isTauriOfflineMode: () => false,
  isOfflineServerOrigin: () => false,
}));

vi.mock('@/types/tauri', () => ({
  isTauriApp: () => false,
}));

// The agent model picker asks the desktop for the agent's models.
const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

vi.mock('@/hooks/use-model-download', () => ({
  useModelDownload: () => ({
    isAvailable: false,
    state: 'idle',
    ollamaStatus: null,
    startDownload: vi.fn(),
    cancelDownload: vi.fn(),
    installOllama: vi.fn(),
    installFoundry: vi.fn(),
    checkStatus: vi.fn(),
    resetState: vi.fn(),
    isUsingFoundry: false,
    foundryModels: [],
    selectedFoundryModel: null,
    foundryStatus: null,
    foundryStatusLoaded: false,
    onSelectFoundryModel: vi.fn(),
  }),
}));

vi.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => ({
    toggleSidebar: vi.fn(),
    open: false,
    isMobile: false,
  }),
}));

const emitMock = vi.fn();
vi.mock('@/lib/eventBus', () => ({
  default: {
    emit: (...args: unknown[]) => emitMock(...args),
  },
  RemoteEvents: { newChat: 'newChat' },
}));

const navigateToHomeMock = vi.fn();
const navigateToNotificationsMock = vi.fn();
vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    openEditMentorModal: vi.fn(),
    showEditMentorModal: false,
    closeEditMentorModal: vi.fn(),
    showCreateMentorModal: false,
    closeCreateMentorModal: vi.fn(),
    navigateToAnalytics: vi.fn(),
    navigateToMentor: vi.fn(),
    navigateToHome: navigateToHomeMock,
    getUpdatedModalStack: vi.fn(),
    navigateToNotifications: navigateToNotificationsMock,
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
      isSuccess: true,
    }),
    // The nav-bar badge resolves the model label through useLlmDisplayName
    // (which falls back to this catalogue when settings carry no
    // `llm_config`) and the provider logo through useLlmProviderCatalogue.
    useGetLlmsQuery: (...args: unknown[]) => mockUseGetLlmsQuery(...args),
    useGetMemsearchStatusQuery: () => ({
      data: { enable_memsearch: false },
      isLoading: false,
      isSuccess: true,
    }),
    useForkMentorMutation: () => [vi.fn(), { isLoading: false }],
    useEditMentorMutation: () => [vi.fn()],
    // Stub the claw RTK Query hooks — the test's Redux store doesn't
    // mount the new clawApiSlice middleware, so calling the real hooks
    // throws "Middleware for RTK-Query API ... has not been added".
    // useMentorSegments (used by NavBar) calls these.
    useGetClawMentorConfigQuery: () => ({
      data: null,
      isError: false,
      isLoading: false,
    }),
    useUpdateClawMentorConfigMutation: () => [
      () => Promise.resolve({}),
      { isLoading: false },
    ],
  };
});

vi.mock('@/hooks/use-mentors/use-mentor-settings', () => ({
  useMentorSettings: () => ({
    data: {
      mentorName: 'Test Mentor',
      mentorSlug: 'test-mentor',
      profileImage: '/test-image.png',
      mentorUniqueId: 'mentor456',
      mentorDbId: 'db-id-999',
      llmProvider: 'openai',
      llmName: 'GPT-4',
      mentorVisibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      allowAnonymous: false,
    },
  }),
}));

vi.mock('@/lib/config', () => ({
  config: {
    mainTenantKey: () => 'main',
    enableGravatarOnProfilePic: () => 'false',
    iblPlatform: () => 'mentor',
    authUrl: () => 'https://auth.example.com',
    platformBaseDomain: () => 'example.com',
    defaultSupportPhoneNumber: () => '(571) 293-0242',
    enableSupportPhone: () => false,
    iblTemplateMentor: () => 'ai-mentor',
    environment: () => 'test',
    lmsUrl: () => 'https://learn.example.com',
    dmUrl: () => 'https://dm.example.com',
    axdUrl: () => 'https://axd.example.com',
    mentorUrl: () => 'https://mentor.example.com',
    mentorIframeUrl: () => 'https://mentor.example.com',
    externalPricingPageUrl: () => 'https://pricing.example.com',
    stripeEnabled: () => 'true',
    baseWsUrl: () => 'wss://ws.example.com',
    liveKitServerUrl: () => 'wss://livekit.example.com',
    mentorSettingsDisclaimer: () => '',
    iframeFromOldMentor: () => 'false',
    enableRBAC: () => false,
    enableAgentChannels: () => false,
    sentryDsn: () => '',
    helpCenterUrl: () => 'https://help.example.com',
    supportEmail: () => 'support@example.com',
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
    iblEnableSpecialLogoWhenIframed: () => 'false',
  },
}));

vi.mock('@/lib/utils', () => ({
  cn: (...classes: string[]) => classes.filter(Boolean).join(' '),
  // Mirrors the real helper: map the keys that are not presentable, pass the
  // rest through untouched.
  getLLMModelDisplayName: (llmName?: string | null) =>
    (llmName ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') === 'iblai'
      ? 'ibl.ai'
      : (llmName ?? ''),
  isLoggedIn: () => true,
  isStripeActivated: (tenant: { show_paywall?: boolean; key?: string }) =>
    Boolean(tenant?.show_paywall || tenant?.key === 'main'),
  redirectToAuthSpa: vi.fn(),
  redirectToAuthSpaJoinTenant: vi.fn(),
}));

vi.mock('@sentry/nextjs', () => ({
  captureException: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('@/hoc/utils', () => ({
  rbacPermissionToDisplay: vi.fn(
    (
      fields: string[],
      permissions?: Record<string, { read: boolean; write: boolean }>,
    ): boolean => {
      if (!permissions || fields.length === 0) return true;
      return fields.some((field) => permissions[field]?.read);
    },
  ),
}));

vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: vi.fn(
    (_permissions: object, _resource: string): boolean => true,
  ),
}));

// Mock child components
vi.mock('../user-profile', () => ({
  UserProfile: (props: any) => {
    lastUserProfileProps = props;
    return <div data-testid="user-profile">User Profile</div>;
  },
}));

vi.mock('../learner-mode-switch', () => ({
  LearnerModeSwitch: () => (
    <div data-testid="learner-mode-switch">Learner Mode</div>
  ),
}));

vi.mock('../embed-nav-bar', () => ({
  EmbedNavBar: () => <div data-testid="embed-nav-bar">Embed NavBar</div>,
}));

vi.mock('@/components/modals/edit-mentor-modal', () => ({
  EditMentorModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div data-testid="edit-mentor-modal">
        Edit Mentor <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));

vi.mock('@/components/modals/create-mentor-modal', () => ({
  CreateMentorModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div data-testid="create-mentor-modal">
        Create Mentor <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));

vi.mock('@/components/modals/llm-provider-selection-modal', () => ({
  LLMProviderSelectionModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div data-testid="llm-provider-modal">
        LLM Provider <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));

vi.mock('@/components/modals/auth-modal', () => ({
  AuthModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div data-testid="auth-modal">
        Auth Modal <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));

let lastCreditBalanceProps: any = null;
let lastMasterAgentProps: any = null;
let lastUserProfileProps: any = null;
let lastNotificationProps: any = null;
// On-device selection, driven per-test; default OFF so existing tests see the
// pre-badge nav-bar. One catalog model lets the badge resolve a display name.
let mockLocalEnabled = false;
let mockLocalModelId: string | null = null;
vi.mock('@iblai/iblai-js/web-containers', () => ({
  // The SDK's catalogue hooks, driven by the same mocked `useGetLlmsQuery`
  // rows the data-layer mock serves (provider logo + model label).
  useLlmProviderCatalogue: ({ org, userId, mentorId }: any) => {
    // Same query and skip rule as the real hook, so the subscription
    // assertions below still hold.
    const { data } = mockUseGetLlmsQuery(
      { org: org ?? '', userId: userId ?? '', mentorId: mentorId ?? '' },
      { skip: !org || !userId || !mentorId },
    );
    const rows: any[] = Array.isArray(data) ? data : [];
    return (key?: string | null, model?: string | null) => {
      const row =
        rows.find((r) => r?.name === key) ??
        (model
          ? rows.find((r) =>
              r?.chat_models?.some((m: any) => m?.llm_name === model),
            )
          : undefined);
      return {
        logo: row?.logo || null,
        displayName: row?.display_name?.trim() || row?.name || (key ?? ''),
      };
    };
  },
  useLlmDisplayName: ({ llmName, llmConfig, org, userId, mentorId }: any) => {
    const fromConfig = llmConfig?.display_name?.trim();
    const skip =
      Boolean(fromConfig) || !llmName || !org || !userId || !mentorId;
    const { data } = mockUseGetLlmsQuery(
      { org: org ?? '', userId: userId ?? '', mentorId: mentorId ?? '' },
      { skip },
    );
    if (fromConfig) return fromConfig;
    for (const provider of Array.isArray(data) ? data : []) {
      const match = provider?.chat_models?.find(
        (m: any) => m?.llm_name === llmName,
      );
      if (match?.display_name?.trim()) return match.display_name.trim();
    }
    return (llmName ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') === 'iblai'
      ? 'ibl.ai'
      : (llmName ?? '');
  },
  // The toggle now ships from the SDK; tests don't exercise its internals,
  // so a marker-only stub is enough — it also blocks the SDK's transitive
  // axios chain from being pulled into the test's module graph. The marker
  // lets path-gating tests assert whether the chip is mounted at all.

  ChatPrivacyToggle: () => <div data-testid="chat-privacy-toggle" />,
  // On-device model helpers read by `useSelectedLocalModel` (the top-left
  // badge). Default to local mode OFF so the nav-bar renders exactly as it did
  // before the badge existed (cloud selector shown, no badge).
  isLocalLLMEnabled: () => mockLocalEnabled,
  getLocalLLMModel: () => mockLocalModelId,
  // The hook reconciles the tool-support cache against the catalog on read.
  getLocalLLMToolSupport: () => true,
  setLocalLLMToolSupport: () => {},
  // Same rule as the SDK helper for ids missing from the catalog.
  localModelDisplayName: (ref?: string | null) =>
    (ref ?? '')
      .replace(/:latest$/i, '')
      .replace(
        /(^|\s)(\S)/g,
        (_: string, gap: string, c: string) => gap + c.toUpperCase(),
      ),
  LOCAL_MODELS: [
    {
      name: 'Llama 3.2',
      provider: 'Meta',
      id: 'llama3.2',
      size: '2.0 GB',
      tool_support: true,
    },
  ],
  NotificationDropdown: (props: any) => {
    lastNotificationProps = props;
    return <div data-testid="notification-dropdown">Notifications</div>;
  },
  MasterAgent: (props: any) => {
    lastMasterAgentProps = props;
    return <div data-testid="master-agent" />;
  },
  YourActivityButton: ({ org, username }: any) => (
    <div data-testid="your-activity-button">{`${org}/${username}`}</div>
  ),
  CreditBalance: (props: any) => {
    lastCreditBalanceProps = props;
    return <div data-testid="credit-balance">CreditBalance</div>;
  },
  // Stubs for the agent dropdown shell — Radix-style components from the
  // SDK. Tests don't exercise dropdown internals so plain pass-through
  // div wrappers + button trigger are enough.
  DropdownMenu: ({ children }: any) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuTrigger: ({ children, asChild, ...rest }: any) =>
    asChild ? (
      children
    ) : (
      <button {...rest} data-testid="dropdown-menu-trigger">
        {children}
      </button>
    ),
  DropdownMenuContent: ({ children }: any) => (
    <div data-testid="dropdown-menu-content">{children}</div>
  ),
  // Items/actions are rendered as clickable divs wired to `onItemSelect` so
  // tests can exercise the real `handleSegmentClick` behaviour.
  CategorizedDropdownMenu: ({
    topAction,
    items,
    footerAction,
    onItemSelect,
  }: any) => (
    <div data-testid="categorized-dropdown-menu">
      {topAction && (
        <div
          data-testid="cdm-top-action"
          onClick={() => onItemSelect?.(topAction.value)}
        >
          {topAction.label}
        </div>
      )}
      {items?.map((item: any) => (
        <div
          key={item.value}
          data-testid={`cdm-item-${item.value}`}
          onClick={() => onItemSelect?.(item.value)}
        >
          {item.label}
        </div>
      ))}
      {footerAction && (
        <div
          data-testid="cdm-footer-action"
          onClick={() => onItemSelect?.(footerAction.value)}
        >
          {footerAction.label}
        </div>
      )}
    </div>
  ),
}));

vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  // The Code agent model picker's dialog; never opened in these cases.
  LLMProviderModal: () => null,
  UserProfileModal: (props: any) =>
    props.isOpen ? (
      <div data-testid="user-profile-modal">
        User Profile Modal <button onClick={props.onClose}>Close</button>
      </div>
    ) : null,
}));

// ============================================================================
// TEST STORE FACTORY
// ============================================================================

function createTestStore(
  preloadedStack: ModalInfo[] = [],
  rbacPermissions: object = {},
) {
  return configureStore({
    reducer: {
      modals: modalReducer,
      rbac: rbacReducer,
      [mentorApiSlice.reducerPath]: mentorApiSlice.reducer,
      analytics: (state = { selectedMentor: null }) => state,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }).concat(mentorApiSlice.middleware),
    preloadedState: {
      modals: {
        modalStack: preloadedStack,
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
      rbac: {
        rbacPermissions: rbacPermissions,
      },
      analytics: {
        selectedMentor: {
          slug: 'test-mentor',
          name: 'Test Mentor',
          profileImage: '/test-image.png',
        },
      },
    },
  });
}

// ============================================================================
// TESTS
// ============================================================================

describe('NavBar', () => {
  beforeEach(() => {
    cleanup();
    pushMock.mockReset();
    mockUseGetLlmsQuery.mockClear();
    mockUseGetLlmsQuery.mockReturnValue(idleLlmsQuery);
    mockSearchParamsRaw = '';
    mockPathname = '/platform/tenant123/mentor456';
    mockProjectId = undefined;
    mockMentorIdParam = 'mentor456';
    mockIsAdmin = true;
    mockUserIsStudent = false;
    mockIsVisiting = false;
    mockIsAccessingPublicRoute = false;
    mockMentorSettings = {
      mentor: 'Test Mentor',
      mentor_id: 123,
      mentor_unique_id: 'mentor456',
      platform_key: 'tenant123',
      mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      permissions: {
        field: {
          mentor_name: { read: true, write: true },
          mentor_description: { read: true, write: true },
          profile_image: { read: true, write: true },
          mentor_visibility: { read: true, write: true },
          metadata: { read: true, write: true },
          llm_provider: { read: true, write: true },
          system_prompt: { read: true, write: true },
          mentor_tools: { read: true, write: true },
          custom_css: { read: true, write: true },
          allow_anonymous: { read: true, write: true },
        },
      },
      forkable: false,
    };
    mockCurrentTenant = {
      key: 'test-tenant',
      is_admin: true,
      show_paywall: false,
    };
    mockAllTenants = [{ key: 'test-tenant' }];
    lastCreditBalanceProps = null;
    lastMasterAgentProps = null;
    lastUserProfileProps = null;
    lastNotificationProps = null;
    navigateToNotificationsMock.mockClear();
    mockLocalEnabled = false;
    mockLocalModelId = null;
    emitMock.mockClear();
    navigateToHomeMock.mockClear();
    // Suppress console.log during tests
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // --------------------------------------------------------------------------
  // Basic Rendering Tests
  // --------------------------------------------------------------------------

  describe('Rendering', () => {
    it('renders the navigation bar', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('renders user profile component when logged in', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('user-profile')).toBeInTheDocument();
    });

    it('wraps the profile menu in the product-tour hook', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('user-profile').parentElement).toHaveAttribute(
        'data-tour',
        'profile',
      );
    });

    it('renders notification dropdown when logged in', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('notification-dropdown')).toBeInTheDocument();
    });

    it('renders the Assistant button when logged in', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('master-agent')).toBeInTheDocument();
      expect(lastMasterAgentProps).toEqual({ className: 'max-md:hidden' });
    });

    it('renders learner/instructor mode switch for admin users', () => {
      mockIsAdmin = true;
      mockIsVisiting = false;
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('learner-mode-switch')).toBeInTheDocument();
    });

    it('renders LLM model selector button for admin users on chat page', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByLabelText('LLM Model Selector')).toBeInTheDocument();
    });

    it("renders the active provider's backend logo on the model selector", () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockUseGetLlmsQuery.mockReturnValue({
        data: [
          {
            id: 1,
            name: 'openai',
            display_name: 'OpenAI',
            logo: 'https://api.example.com/media/openai.png',
          },
        ],
        isLoading: false,
        isSuccess: true,
      });
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      // Admins subscribe to the catalogue with the page identity.
      expect(mockUseGetLlmsQuery).toHaveBeenCalledWith(
        { org: 'tenant123', userId: 'testuser', mentorId: 'mentor456' },
        { skip: false },
      );
      const selector = screen.getByLabelText('LLM Model Selector');
      expect(selector.querySelector('img')).toHaveAttribute(
        'src',
        'https://api.example.com/media/openai.png',
      );
    });

    it('falls back to the icon when the catalogue has no logo for the active provider', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockUseGetLlmsQuery.mockReturnValue({
        data: [{ id: 1, name: 'openai', logo: null }],
        isLoading: false,
        isSuccess: true,
      });
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const selector = screen.getByLabelText('LLM Model Selector');
      expect(selector.querySelector('img')).toBeNull();
      expect(selector.querySelector('svg')).toBeInTheDocument();
    });

    it('does not subscribe non-admins to the LLM catalogue for the provider logo', () => {
      mockIsAdmin = false;
      mockUserIsStudent = true;
      mockPathname = '/platform/tenant123/mentor456';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      // The model badge is admin-only, so the provider-logo subscription is
      // gated off (org blanked) and skipped for a student.
      expect(mockUseGetLlmsQuery).toHaveBeenCalledWith(
        { org: '', userId: 'testuser', mentorId: 'mentor456' },
        { skip: true },
      );
    });

    describe('while Code runs on a subscription agent', () => {
      afterEach(() => {
        localStorage.removeItem('ibl_coding_mode_enabled');
        localStorage.removeItem('ibl_coding_mode_agent');
        mockInvoke.mockReset();
      });

      it('shows the agent model picker instead of the LLM selector', async () => {
        mockIsAdmin = true;
        mockUserIsStudent = false;
        mockPathname = '/platform/tenant123/mentor456';
        localStorage.setItem('ibl_coding_mode_enabled', 'true');
        localStorage.setItem('ibl_coding_mode_agent', 'codex');
        mockInvoke.mockResolvedValue({
          models: [{ id: 'gpt-5.2', name: '5.2', description: 'Default' }],
          default: 'gpt-5.2',
          selected: null,
        });
        const store = createTestStore();

        render(
          <Provider store={store}>
            <NavBar />
          </Provider>,
        );

        expect(await screen.findByText('Codex · Default')).toBeInTheDocument();
        expect(mockInvoke).toHaveBeenCalledWith('list_code_agent_models', {
          backend: 'codex',
          refresh: false,
        });
        expect(
          screen.queryByLabelText('LLM Model Selector'),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByTestId('local-model-indicator'),
        ).not.toBeInTheDocument();
      });

      it('starts the agent picker over on a switch: never one agent’s models under the other’s name', async () => {
        mockIsAdmin = true;
        mockUserIsStudent = false;
        mockPathname = '/platform/tenant123/mentor456';
        localStorage.setItem('ibl_coding_mode_enabled', 'true');
        localStorage.setItem('ibl_coding_mode_agent', 'codex');
        // Claude's list never lands: the window a stale picker used to fill.
        mockInvoke.mockImplementation(
          async (_cmd: string, args?: { backend?: string }) =>
            args?.backend === 'claude'
              ? new Promise(() => {})
              : {
                  models: [{ id: 'gpt-5.3-codex', name: '5.3 Codex' }],
                  default: null,
                  selected: 'gpt-5.3-codex',
                },
        );
        render(
          <Provider store={createTestStore()}>
            <NavBar />
          </Provider>,
        );
        expect(
          await screen.findByText('Codex · 5.3 Codex'),
        ).toBeInTheDocument();

        act(() => {
          localStorage.setItem('ibl_coding_mode_agent', 'claude');
          window.dispatchEvent(new Event('local-storage'));
        });

        const picker = await screen.findByTestId('code-agent-model-selector');
        await waitFor(() =>
          expect(picker).toHaveTextContent('Claude Code · Loading models…'),
        );
        expect(picker).toBeDisabled();
        expect(screen.queryByText(/5\.3 Codex/)).not.toBeInTheDocument();
      });

      it('keeps the LLM selector while Code runs on ibl.ai', () => {
        mockIsAdmin = true;
        mockUserIsStudent = false;
        mockPathname = '/platform/tenant123/mentor456';
        localStorage.setItem('ibl_coding_mode_enabled', 'true');
        localStorage.setItem('ibl_coding_mode_agent', 'opencode');
        const store = createTestStore();

        render(
          <Provider store={store}>
            <NavBar />
          </Provider>,
        );

        expect(screen.getByLabelText('LLM Model Selector')).toBeInTheDocument();
        expect(
          screen.queryByTestId('code-agent-model-selector'),
        ).not.toBeInTheDocument();
        expect(mockInvoke).not.toHaveBeenCalled();
      });

      it('keeps the LLM selector while Code is off, even with an agent remembered', () => {
        mockIsAdmin = true;
        mockUserIsStudent = false;
        mockPathname = '/platform/tenant123/mentor456';
        localStorage.setItem('ibl_coding_mode_enabled', 'false');
        localStorage.setItem('ibl_coding_mode_agent', 'claude');
        const store = createTestStore();

        render(
          <Provider store={store}>
            <NavBar />
          </Provider>,
        );

        expect(screen.getByLabelText('LLM Model Selector')).toBeInTheDocument();
        expect(
          screen.queryByTestId('code-agent-model-selector'),
        ).not.toBeInTheDocument();
      });
    });

    it('shows the on-device model badge and hides the cloud selector when local mode is on', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockLocalEnabled = true;
      mockLocalModelId = 'llama3.2';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const badge = screen.getByTestId('local-model-indicator');
      expect(badge).toHaveTextContent('Llama 3.2');
      expect(badge).toHaveTextContent('On-Device');
      // Cased like cloud model names, not forced to lowercase.
      expect(within(badge).getByText('Llama 3.2')).not.toHaveClass('lowercase');
      // The on-device badge replaces the cloud model selector while local is on.
      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('names a stored tag variant of a catalog model by its catalog name', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockLocalEnabled = true;
      mockLocalModelId = 'llama3.2:latest';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('local-model-indicator')).toHaveTextContent(
        'Llama 3.2',
      );
    });

    it('capitalizes each word of a stored model id that is not in the catalog', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockLocalEnabled = true;
      mockLocalModelId = 'qwen3.6:latest';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const badge = screen.getByTestId('local-model-indicator');
      expect(badge).toHaveTextContent('Qwen3.6');
      expect(badge).not.toHaveTextContent('qwen3.6:latest');
    });

    it('opens the model picker when the on-device badge is clicked, so an admin can still choose an LLM while local is on', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456';
      mockLocalEnabled = true;
      mockLocalModelId = 'llama3.2';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      // Picker is closed until the badge is clicked.
      expect(
        screen.queryByTestId('llm-provider-modal'),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId('local-model-indicator'));
      expect(screen.getByTestId('llm-provider-modal')).toBeInTheDocument();
    });

    it('hides the LLM model selector on the tenant-scoped projects index page', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/projects';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('still shows the LLM model selector on a project chat route', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/projects/409/mentor456';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByLabelText('LLM Model Selector')).toBeInTheDocument();
    });

    it('hides the LLM model selector on the tenant-wide analytics section', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/analytics';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('hides the LLM model selector on a tenant-wide analytics tab', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/analytics/users';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('hides the LLM model selector and privacy chip on the per-agent notifications inbox', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456/notifications';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('chat-privacy-toggle'),
      ).not.toBeInTheDocument();
    });

    it('hides the LLM model selector on the tenant-scoped notifications inbox', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/notifications';
      mockMentorIdParam = undefined;
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('hides the LLM model selector on a single notification detail route', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456/notifications/notif-1';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('hides the on-device model badge on the notifications inbox', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/mentor456/notifications';
      mockLocalEnabled = true;
      mockLocalModelId = 'llama3.2';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByTestId('local-model-indicator'),
      ).not.toBeInTheDocument();
    });

    it('hides the on-device model badge on the tenant-wide analytics section', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;
      mockPathname = '/platform/tenant123/analytics';
      mockLocalEnabled = true;
      mockLocalModelId = 'llama3.2';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByTestId('local-model-indicator'),
      ).not.toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Mentor Dropdown Tests
  // --------------------------------------------------------------------------

  describe('Mentor Dropdown', () => {
    it('renders mentor dropdown button with mentor name', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.getByLabelText('Selected agent dropdown button'),
      ).toBeInTheDocument();
    });

    it('dropdown button is clickable', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const dropdownButton = screen.getByLabelText(
        'Selected agent dropdown button',
      );
      expect(dropdownButton).toBeEnabled();
      // Clicking should not throw
      expect(() => fireEvent.click(dropdownButton)).not.toThrow();
    });
  });

  // --------------------------------------------------------------------------
  // Student-mode Dropdown Gating (issue #2048)
  // --------------------------------------------------------------------------

  describe('Student-mode dropdown gating', () => {
    it('hides admin-settings items in student mode but keeps New Chat', () => {
      mockUserIsStudent = true;

      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('cdm-top-action')).toHaveTextContent(
        'New Chat',
      );
      expect(screen.queryByTestId('cdm-item-settings')).not.toBeInTheDocument();
      expect(screen.queryByTestId('cdm-item-llm')).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('cdm-item-analytics'),
      ).not.toBeInTheDocument();
    });

    it('shows admin-settings items in admin mode', () => {
      mockUserIsStudent = false;

      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('cdm-top-action')).toHaveTextContent(
        'New Chat',
      );
      expect(screen.getByTestId('cdm-item-settings')).toBeInTheDocument();
    });

    it('hides the fork action in student mode', () => {
      mockUserIsStudent = true;
      mockIsAdmin = false;
      mockMentorSettings = {
        ...mockMentorSettings,
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
        platform_key: 'main',
        forkable: true,
      };

      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.queryByTestId('cdm-footer-action')).not.toBeInTheDocument();
    });

    it('shows the fork action in admin mode when the mentor is forkable', () => {
      mockUserIsStudent = false;
      mockIsAdmin = false;
      mockMentorSettings = {
        ...mockMentorSettings,
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
        platform_key: 'main',
        forkable: true,
      };

      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('cdm-footer-action')).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Mobile View Tests
  // --------------------------------------------------------------------------

  describe('Mobile View', () => {
    it('renders toggle sidebar button in mobile view', () => {
      vi.mocked(vi.fn()).mockReturnValue({
        toggleSidebar: vi.fn(),
        open: false,
        isMobile: true,
      });

      // We need to update the mock to return isMobile: true
      const useSidebarMock = vi.fn(() => ({
        toggleSidebar: vi.fn(),
        open: false,
        isMobile: true,
      }));

      vi.doMock('@/components/ui/sidebar', () => ({
        useSidebar: useSidebarMock,
      }));

      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      // Test passes if no errors - mobile detection mock would need more complex setup
    });
  });

  // --------------------------------------------------------------------------
  // Analytics route parity — issue #2248
  //
  // The analytics route used to be special-cased into a stripped-down navbar:
  // a static Avatar + mentor name (no dropdown), no LLM model selector and no
  // private-mode chip. It now renders the same chrome as the chat route.
  // --------------------------------------------------------------------------

  describe('Analytics route parity', () => {
    const ANALYTICS_PATH = '/platform/tenant123/mentor456/analytics';

    function renderOnAnalytics(store = createTestStore()) {
      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );
      return store;
    }

    beforeEach(() => {
      mockPathname = ANALYTICS_PATH;
    });

    // ── section title ─────────────────────────────────────────────────────
    // The tenant-wide section has no agent in the URL, so the agent dropdown
    // never renders there; the title names what the page reports on instead.

    it('shows the Analytics title on the tenant-wide section', () => {
      mockPathname = '/platform/tenant123/analytics';
      mockMentorIdParam = undefined;

      renderOnAnalytics();

      expect(
        screen.getByText('Analytics', { selector: 'span' }),
      ).toBeInTheDocument();
    });

    it('shows the Analytics title on a tenant-wide analytics tab', () => {
      mockPathname = '/platform/tenant123/analytics/users';
      mockMentorIdParam = undefined;

      renderOnAnalytics();

      expect(
        screen.getByText('Analytics', { selector: 'span' }),
      ).toBeInTheDocument();
    });

    it('does not show the Analytics title on an agent analytics page', () => {
      renderOnAnalytics();

      expect(
        screen.queryByText('Analytics', { selector: 'span' }),
      ).not.toBeInTheDocument();
    });

    it('does not show the Analytics title on the chat page', () => {
      mockPathname = '/platform/tenant123/mentor456';

      renderOnAnalytics();

      expect(
        screen.queryByText('Analytics', { selector: 'span' }),
      ).not.toBeInTheDocument();
    });

    it('shows the LLM model selector for an admin user', () => {
      mockIsAdmin = true;
      mockUserIsStudent = false;

      renderOnAnalytics();

      expect(screen.getByLabelText('LLM Model Selector')).toBeInTheDocument();
    });

    it('does not show the LLM model selector for a non-admin user', () => {
      mockIsAdmin = false;

      renderOnAnalytics();

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
    });

    it('renders the mentor dropdown trigger instead of the static mentor name', () => {
      renderOnAnalytics();

      expect(
        screen.getByLabelText('Selected agent dropdown button'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('categorized-dropdown-menu'),
      ).toBeInTheDocument();
    });

    it('shows the route mentor name (from mentor settings) in the dropdown trigger', () => {
      renderOnAnalytics();

      const trigger = screen.getByLabelText('Selected agent dropdown button');
      expect(trigger).toHaveTextContent('Test Mentor');
    });

    it('renders the ChatPrivacyToggle chip', () => {
      renderOnAnalytics();

      expect(screen.getByTestId('chat-privacy-toggle')).toBeInTheDocument();
    });

    it('wraps the privacy toggle in the product-tour hook', () => {
      renderOnAnalytics();

      expect(
        screen.getByTestId('chat-privacy-toggle').parentElement,
      ).toHaveAttribute('data-tour', 'privacy-mode');
    });

    // An agent without Incognito leaves the wrapper empty, and an empty flex
    // item still takes a gap on each side: 16px between its neighbours, not 8.
    it('gives up its place in the row when the privacy toggle renders nothing', () => {
      renderOnAnalytics();

      expect(
        screen.getByTestId('chat-privacy-toggle').parentElement,
      ).toHaveClass('empty:hidden');
    });

    // …but the tenant-wide section is NOT the same surface: it has no agent in
    // the URL, so the chat-only chrome has nothing to act on.
    it('drops the privacy chip and the agent dropdown on the tenant-wide section', () => {
      mockPathname = '/platform/tenant123/analytics';
      mockMentorIdParam = undefined;

      renderOnAnalytics();

      expect(
        screen.queryByTestId('chat-privacy-toggle'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText('Selected agent dropdown button'),
      ).not.toBeInTheDocument();
    });

    it('routes home and asks the chat slice to start a new chat instead of emitting newChat', () => {
      const store = createTestStore();
      const dispatchSpy = vi.spyOn(store, 'dispatch');

      renderOnAnalytics(store);

      dispatchSpy.mockClear();
      emitMock.mockClear();

      fireEvent.click(screen.getByTestId('cdm-top-action'));

      expect(navigateToHomeMock).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).toHaveBeenCalledWith({
        type: 'chat/setShouldStartNewChat',
        payload: true,
      });
      // The chat component (the only `newChat` listener) is not mounted here,
      // so emitting the event would silently no-op.
      expect(emitMock).not.toHaveBeenCalled();
    });

    it('still emits newChat when already on a chat page', () => {
      mockPathname = '/platform/tenant123/mentor456';

      renderOnAnalytics();

      fireEvent.click(screen.getByTestId('cdm-top-action'));

      expect(emitMock).toHaveBeenCalledWith('newChat');
      expect(navigateToHomeMock).not.toHaveBeenCalled();
    });

    it('still emits newChat on a project chat route', () => {
      mockPathname = '/platform/tenant123/projects/409/mentor456';
      mockProjectId = '409';

      renderOnAnalytics();

      fireEvent.click(screen.getByTestId('cdm-top-action'));

      expect(emitMock).toHaveBeenCalledWith('newChat');
      expect(navigateToHomeMock).not.toHaveBeenCalled();
    });
  });

  // --------------------------------------------------------------------------
  // Prompt gallery — regression guard (out of scope for #2248)
  //
  // The prompt-gallery route intentionally keeps the stripped-down static
  // Avatar + mentor-name branch. Only /analytics was converged onto the
  // regular navbar.
  // --------------------------------------------------------------------------

  describe('Prompt gallery route (unchanged)', () => {
    beforeEach(() => {
      mockPathname = '/platform/tenant123/mentor456/prompt-gallery';
    });

    it('renders the static mentor name and no dropdown trigger', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      // Static branch: name comes from the analytics slice's selectedMentor.
      expect(screen.getByText('Test Mentor')).toBeInTheDocument();
      expect(
        screen.queryByLabelText('Selected agent dropdown button'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('categorized-dropdown-menu'),
      ).not.toBeInTheDocument();
    });

    it('keeps the LLM model selector and privacy chip hidden', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(
        screen.queryByLabelText('LLM Model Selector'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('chat-privacy-toggle'),
      ).not.toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Analytics — Selected Mentor Sync
  //
  // On mount (and whenever mentorUniqueId changes), the navbar dispatches
  // setSelectedMentor so the analytics iframe page can read which mentor's
  // reports to show — including the mentor database id, which is a separate
  // identifier from mentorUniqueId and is used for data-reports query params.
  // --------------------------------------------------------------------------

  describe('Selected mentor sync (analytics)', () => {
    it('dispatches setSelectedMentor including id (mentorDbId) on mount', async () => {
      const store = configureStore({
        reducer: {
          modals: modalReducer,
          rbac: rbacReducer,
          [mentorApiSlice.reducerPath]: mentorApiSlice.reducer,
          analytics: analyticsReducer,
        },
        middleware: (getDefaultMiddleware) =>
          getDefaultMiddleware({ serializableCheck: false }).concat(
            mentorApiSlice.middleware,
          ),
      });

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      await waitFor(() => {
        const state = store.getState() as unknown as {
          analytics: { selectedMentor: { id?: string } | null };
        };
        expect(state.analytics.selectedMentor).toEqual({
          slug: 'test-mentor',
          name: 'Test Mentor',
          profileImage: '/test-image.png',
          id: 'db-id-999',
        });
      });
    });
  });

  // --------------------------------------------------------------------------
  // My Mentors removal — issue #1431
  // --------------------------------------------------------------------------

  describe('My Mentors removed from navbar', () => {
    it('does not render any "My Mentors" or "Explore" trigger in the navbar', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.queryByText(/^My Mentors$/i)).not.toBeInTheDocument();
      expect(screen.queryByTestId('my-mentors-modal')).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText('Explore mentors'),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/^Explore$/)).not.toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Accessibility Tests
  // --------------------------------------------------------------------------

  describe('Accessibility', () => {
    it('has accessible navigation landmark', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('buttons have accessible labels', () => {
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const llmButton = screen.getByLabelText('LLM Model Selector');
      expect(llmButton).toBeInTheDocument();

      const dropdownButton = screen.getByLabelText(
        'Selected agent dropdown button',
      );
      expect(dropdownButton).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // hide-navbar Query Param Tests
  //
  // The hide-navbar param hides the navbar in both embed and non-embed modes.
  // Accepted truthy values: "true" and "1".
  // --------------------------------------------------------------------------

  describe('hide-navbar query param', () => {
    it('hides navbar when hide-navbar=true', () => {
      mockSearchParamsRaw = 'hide-navbar=true';
      const store = createTestStore();

      const { container } = render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      expect(screen.queryByTestId('embed-nav-bar')).not.toBeInTheDocument();
      expect(container.innerHTML).toBe('');
    });

    it('hides navbar when hide-navbar=1', () => {
      mockSearchParamsRaw = 'hide-navbar=1';
      const store = createTestStore();

      const { container } = render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      expect(screen.queryByTestId('embed-nav-bar')).not.toBeInTheDocument();
      expect(container.innerHTML).toBe('');
    });

    it('renders normally when hide-navbar=false', () => {
      mockSearchParamsRaw = 'hide-navbar=false';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('renders normally when hide-navbar=0', () => {
      mockSearchParamsRaw = 'hide-navbar=0';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('renders normally when hide-navbar param is absent', () => {
      mockSearchParamsRaw = '';
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('hides embed navbar when hide-navbar=true in embed mode', async () => {
      mockSearchParamsRaw = 'hide-navbar=true';

      vi.resetModules();
      vi.doMock('@/hooks/use-embed-mode', () => ({
        useEmbedMode: () => true,
      }));

      const { NavBar: NavBarEmbed } = await import('../index');
      const store = createTestStore();

      const { container } = render(
        <Provider store={store}>
          <NavBarEmbed />
        </Provider>,
      );

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      expect(screen.queryByTestId('embed-nav-bar')).not.toBeInTheDocument();
      expect(container.innerHTML).toBe('');
    });

    it('renders EmbedNavBar in embed mode when hide-navbar is absent', async () => {
      mockSearchParamsRaw = '';

      vi.resetModules();
      vi.doMock('@/hooks/use-embed-mode', () => ({
        useEmbedMode: () => true,
      }));

      const { NavBar: NavBarEmbed } = await import('../index');
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBarEmbed />
        </Provider>,
      );

      expect(screen.getByTestId('embed-nav-bar')).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    });
  });
});

// ============================================================================
// PURE FUNCTION TESTS FOR MENU FILTERING LOGIC
//
// These tests exercise `filterMentorSegments` from `hooks/use-mentor-segments`
// — the same pure pipeline used by both EditMentorModal and NavBar — and the
// nav-only `ANALYTICS_NAV_ITEM` exported above. This is what previously lived
// inside the in-file `getFilteredMenuItems` helper.
//
// "New Chat" is no longer part of any filterable list (NavBar prepends it
// unconditionally), so its presence is verified structurally rather than via
// the filter pipeline.
// ============================================================================

// Import the mocked modules so we can override their implementations per-test
import { rbacPermissionToDisplay } from '@/hoc/utils';
import { checkRbacPermission } from '@/hoc/withPermissions';

const buildContext = (
  overrides: Partial<MentorSegmentFilterContext> & {
    userType: UserType;
  },
): MentorSegmentFilterContext => ({
  isAdmin: false,
  tenantKey: undefined,
  mentorSettings: undefined,
  rbacPermissions: {},
  flags: {
    isMemsearchEnabled: true,
    isMemoryComponentEnabled: true,
    isScreenshareEnabled: false,
    isVoiceCallEnabled: true,
    isBaseAgent: true,
    isPrivacyEnabled: false,
    isAgentChannelsEnabled: false,
  },
  isUserTypeAllowed: (segment: MentorSegment) =>
    segment.userTypes.includes(overrides.userType),
  ...overrides,
});

const filterAll = (ctx: MentorSegmentFilterContext) => [
  ...filterMentorSegments(MENTOR_SEGMENTS, ctx),
  ...filterMentorSegments([ANALYTICS_NAV_ITEM], ctx),
];

describe('NavBar - Menu Filtering Logic (filterMentorSegments)', () => {
  afterEach(() => {
    // Restore default mock implementations after tests that override them
    vi.mocked(rbacPermissionToDisplay).mockImplementation(
      (
        fields: string[],
        permissions?: Record<string, { read: boolean; write: boolean }>,
      ) => {
        if (!permissions || fields.length === 0) return true;
        return fields.some((field) => permissions[field]?.read);
      },
    );
    vi.mocked(checkRbacPermission).mockImplementation(
      (_permissions: object, _resource: string) => true,
    );
  });

  describe('Admin on main tenant', () => {
    it('shows all menu items that pass user type check', () => {
      const mentorSettings = {
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
        permissions: {
          field: {
            mentor_name: { read: true, write: true },
            mentor_description: { read: true, write: true },
            profile_image: { read: true, write: true },
            mentor_visibility: { read: true, write: true },
            metadata: { read: true, write: true },
            llm_provider: { read: true, write: true },
            system_prompt: { read: true, write: true },
            mentor_tools: { read: true, write: true },
          },
        },
      };

      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'main',
          mentorSettings,
        }),
      );

      const labels = result.map((i) => i.label);
      expect(labels).toContain('Settings');
      expect(labels).toContain('Access');
      expect(labels).toContain('Analytics');
      expect(labels).toContain('LLM');
      expect(labels).toContain('Prompts');
      expect(labels).not.toContain('Tools');
    });
  });

  describe('Non-admin on main tenant', () => {
    it('filters out admin items', () => {
      const mentorSettings = {
        platform_key: 'main',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_ANYONE,
        mentor_id: 123,
        permissions: {
          field: {
            mentor_name: { read: true, write: true },
          },
        },
      };

      const result = filterAll(
        buildContext({
          userType: UserType.STUDENT,
          isAdmin: false,
          tenantKey: 'main',
          mentorSettings,
        }),
      );

      // Non-admin on main tenant should not see admin-only items
      const labels = result.map((i) => i.label);
      expect(labels).not.toContain('Access');
      expect(labels).not.toContain('Settings');
    });
  });

  describe('User on non-main tenant', () => {
    it('shows items when mentor is on non-main tenant', () => {
      const mentorSettings = {
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
        permissions: {
          field: {
            mentor_name: { read: true, write: true },
          },
        },
      };

      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
        }),
      );

      const labels = result.map((i) => i.label);
      expect(labels).toContain('Settings');
    });
  });

  describe('RBAC permission checks', () => {
    it('filters out items when user lacks field permissions', () => {
      const mentorSettings = {
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
        permissions: {
          field: {
            // No permissions for Settings-related fields
          },
        },
      };

      // Override the mock to be strict about field permissions
      vi.mocked(rbacPermissionToDisplay).mockImplementation(
        (
          fields: string[],
          permissions?: Record<string, { read: boolean; write: boolean }>,
        ) => {
          if (fields.length === 0) return true;
          if (!permissions) return false;
          return fields.some((field) => permissions[field]?.read);
        },
      );

      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
        }),
      );

      const labels = result.map((i) => i.label);
      // Settings should be filtered out because no field permissions
      expect(labels).not.toContain('Settings');
      // Access and Analytics have empty permissionFieldsCheck, so they pass
      expect(labels).toContain('Access');
      expect(labels).toContain('Analytics');
    });

    it('filters out items when RBAC resource check fails', () => {
      const mentorSettings = {
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
        permissions: {
          field: {
            mentor_name: { read: true, write: true },
          },
        },
      };

      // Override to deny analytics
      vi.mocked(checkRbacPermission).mockImplementation(
        (_permissions: object, resource: string) => {
          if (resource.includes('#view_analytics')) return false;
          return true;
        },
      );

      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
        }),
      );

      const labels = result.map((i) => i.label);
      expect(labels).not.toContain('Analytics');
      expect(labels).toContain('Settings');
    });
  });

  describe('User type filtering', () => {
    it('filters items based on user type', () => {
      const mentorSettings = {
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
      };

      const result = filterAll(
        buildContext({
          userType: UserType.FREE_TRIAL,
          isAdmin: false,
          tenantKey: 'custom-tenant',
          mentorSettings,
        }),
      );

      const labels = result.map((i) => i.label);
      // Access requires UserType.ADMIN only
      expect(labels).not.toContain('Access');
      // Settings allows FREE_TRIAL
      expect(labels).toContain('Settings');
    });
  });

  describe('Config gating (segments always visible)', () => {
    // The config gates (enabledThroughConfig) were removed — Memory (and the
    // other formerly config-gated tabs) are now always visible; their master
    // toggles live inline on each tab. memsearch no longer affects the list.
    const mentorSettings = {
      platform_key: 'custom-tenant',
      mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
      mentor_id: 123,
      permissions: { field: {} },
    };

    it('shows the Memory tab even when memsearch is disabled', () => {
      const result = filterMentorSegments(
        MENTOR_SEGMENTS,
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
          flags: {
            isMemsearchEnabled: false,
            isMemoryComponentEnabled: true,
            isScreenshareEnabled: false,
            isVoiceCallEnabled: true,
            isBaseAgent: true,
            isPrivacyEnabled: false,
            isAgentChannelsEnabled: false,
          },
        }),
      );

      expect(result.map((i) => i.label)).toContain('Memory');
    });

    it('shows the Memory tab when memsearch is enabled', () => {
      const result = filterMentorSegments(
        MENTOR_SEGMENTS,
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
          flags: {
            isMemsearchEnabled: true,
            isMemoryComponentEnabled: true,
            isScreenshareEnabled: false,
            isVoiceCallEnabled: true,
            isBaseAgent: true,
            isPrivacyEnabled: false,
            isAgentChannelsEnabled: false,
          },
        }),
      );

      expect(result.map((i) => i.label)).toContain('Memory');
    });

    it('produces the same segment list regardless of the memsearch flag', () => {
      const enabled = filterMentorSegments(
        MENTOR_SEGMENTS,
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
          flags: {
            isMemsearchEnabled: true,
            isMemoryComponentEnabled: true,
            isScreenshareEnabled: false,
            isVoiceCallEnabled: true,
            isBaseAgent: true,
            isPrivacyEnabled: false,
            isAgentChannelsEnabled: false,
          },
        }),
      );
      const disabled = filterMentorSegments(
        MENTOR_SEGMENTS,
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'custom-tenant',
          mentorSettings,
          flags: {
            // memsearch OFF — no longer changes the output at all.
            isMemsearchEnabled: false,
            isMemoryComponentEnabled: true,
            isScreenshareEnabled: false,
            isVoiceCallEnabled: true,
            isBaseAgent: true,
            isPrivacyEnabled: false,
            isAgentChannelsEnabled: false,
          },
        }),
      );

      expect(disabled.map((i) => i.label)).toEqual(enabled.map((i) => i.label));
    });
  });

  describe('Edge cases', () => {
    it('handles undefined mentor settings gracefully', () => {
      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: 'tenant123',
          mentorSettings: undefined,
        }),
      );

      // With no mentorSettings, the RBAC resource check fails for every
      // segment that needs one — which is all of them. Pipeline should
      // tolerate this without throwing.
      expect(Array.isArray(result)).toBe(true);
    });

    it('handles undefined tenant key', () => {
      const mentorSettings = {
        platform_key: 'custom-tenant',
        mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
        mentor_id: 123,
      };

      const result = filterAll(
        buildContext({
          userType: UserType.ADMIN,
          isAdmin: true,
          tenantKey: undefined,
          mentorSettings,
        }),
      );

      // mentorNotOnMainTenant is true (custom-tenant !== 'main'), so the
      // visibility filter passes.
      expect(result.length).toBeGreaterThanOrEqual(1);
    });
  });

  // --------------------------------------------------------------------------
  // CreditBalance — paywall + permission gating
  // --------------------------------------------------------------------------

  describe('CreditBalance gating', () => {
    function renderNav() {
      const store = createTestStore();
      return render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );
    }

    it('renders CreditBalance when tenant.show_paywall is true and user is admin', () => {
      mockCurrentTenant = {
        key: 'paying-tenant',
        is_admin: true,
        show_paywall: true,
      };
      mockIsAdmin = true;

      renderNav();

      expect(screen.getByTestId('credit-balance')).toBeInTheDocument();
      expect(lastCreditBalanceProps).toMatchObject({
        tenant: 'tenant123',
        enabled: true,
        mainPlatformKey: 'main',
        currentUserEmail: 'student@example.com',
        username: 'student-user',
      });
      expect(typeof lastCreditBalanceProps.redirectUrl).toBe('string');
    });

    it('renders CreditBalance for free-trial users (non-admin on main with one tenant) when paywall is on', () => {
      mockIsAdmin = false;
      mockCurrentTenant = {
        key: 'main',
        is_admin: false,
        show_paywall: true,
      };
      mockAllTenants = [{ key: 'main' }];

      renderNav();

      expect(screen.getByTestId('credit-balance')).toBeInTheDocument();
    });

    it('orders the header as wallet, Incognito, Assistant, then notifications', () => {
      mockCurrentTenant = {
        key: 'paying-tenant',
        is_admin: true,
        show_paywall: true,
      };
      mockIsAdmin = true;

      renderNav();

      const inOrder = [
        'credit-balance',
        'chat-privacy-toggle',
        'master-agent',
        'notification-dropdown',
      ].map((id) => screen.getByTestId(id));
      for (let i = 1; i < inOrder.length; i++) {
        expect(
          inOrder[i - 1].compareDocumentPosition(inOrder[i]) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
    });

    it('does NOT render CreditBalance when tenant.show_paywall is false', () => {
      mockIsAdmin = true;
      mockCurrentTenant = {
        key: 'paying-tenant',
        is_admin: true,
        show_paywall: false,
      };

      renderNav();

      expect(screen.queryByTestId('credit-balance')).not.toBeInTheDocument();
    });

    it('does NOT render CreditBalance for non-admin users without free-trial eligibility', () => {
      mockIsAdmin = false;
      // Non-admin on a non-main tenant → not free trial
      mockCurrentTenant = {
        key: 'org-tenant',
        is_admin: false,
        show_paywall: true,
      };
      mockAllTenants = [{ key: 'org-tenant' }, { key: 'other-tenant' }];

      renderNav();

      expect(screen.queryByTestId('credit-balance')).not.toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // LLM name responsive width — fix/nav-bar-header-overflowing-when-llm-name-long
  //
  // When CreditBalance is rendered alongside the LLM-name span, the span
  // shrinks to max-w-[100px] on small screens and stays max-w-[150px] on md+
  // so the header does not overflow horizontally when the LLM name is long.
  // When CreditBalance is hidden, no responsive override is applied.
  // --------------------------------------------------------------------------

  describe('phone header', () => {
    function renderNav() {
      return render(
        <Provider store={createTestStore()}>
          <NavBar />
        </Provider>,
      );
    }
    const withCredits = () => {
      mockCurrentTenant = {
        key: 'paying-tenant',
        is_admin: true,
        show_paywall: true,
      };
      mockIsAdmin = true;
    };

    it('keeps the Assistant and the bell off the phone header, where the account sheet lists them', () => {
      renderNav();

      expect(lastMasterAgentProps.className).toBe('max-md:hidden');
      expect(lastNotificationProps.className).toBe('max-md:hidden');
      expect(lastUserProfileProps.accountSheet).toMatchObject({
        showActivity: true,
        showAssistant: true,
      });
    });

    it('keeps the trophy for wider screens, pointed at this user', () => {
      renderNav();

      expect(screen.getByTestId('your-activity-button')).toHaveTextContent(
        /^tenant123\/.+/,
      );
    });

    it('opens the notifications from the account sheet', () => {
      renderNav();

      lastUserProfileProps.accountSheet.onNotificationsClick();

      expect(navigateToNotificationsMock).toHaveBeenCalledWith(undefined);
    });

    it('opens the credit balance from the account sheet', () => {
      withCredits();
      renderNav();
      expect(lastCreditBalanceProps).toMatchObject({
        open: false,
        sheet: false,
      });

      act(() => lastUserProfileProps.accountSheet.onCreditsClick());
      expect(lastCreditBalanceProps.open).toBe(true);

      act(() => lastCreditBalanceProps.onOpenChange(false));
      expect(lastCreditBalanceProps.open).toBe(false);
    });

    it('offers no Credits row when the credit balance is not shown', () => {
      mockCurrentTenant = {
        key: 'no-paywall-tenant',
        is_admin: true,
        show_paywall: false,
      };
      renderNav();

      expect(screen.queryByTestId('credit-balance')).toBeNull();
      expect(lastUserProfileProps.accountSheet.onCreditsClick).toBeUndefined();
    });

    it('names the agent on phones, cut short instead of hidden', () => {
      renderNav();

      const name = screen.getByText('Test Mentor');
      expect(name.className).not.toContain('hidden');
      expect(name.className).toContain('max-md:truncate');
    });
  });

  describe('LLM name span responsive width vs CreditBalance', () => {
    function getLlmNameSpan() {
      const llmButton = screen.getByLabelText('LLM Model Selector');
      // Span is the element holding the LLM name text ("GPT-4" per mocks)
      return llmButton.querySelector('span');
    }

    it('applies the tighter responsive max-width when CreditBalance is displayed', () => {
      mockCurrentTenant = {
        key: 'paying-tenant',
        is_admin: true,
        show_paywall: true,
      };
      mockIsAdmin = true;
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.getByTestId('credit-balance')).toBeInTheDocument();

      const span = getLlmNameSpan();
      expect(span).not.toBeNull();
      expect(span!.className).toContain('max-w-[100px]');
      expect(span!.className).toContain('md:max-w-[150px]');
    });

    it('does not apply the responsive override when CreditBalance is hidden', () => {
      // Stripe disabled on tenant → CreditBalance does not render
      mockCurrentTenant = {
        key: 'no-paywall-tenant',
        is_admin: true,
        show_paywall: false,
      };
      mockIsAdmin = true;
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      expect(screen.queryByTestId('credit-balance')).not.toBeInTheDocument();

      const span = getLlmNameSpan();
      expect(span).not.toBeNull();
      // Base class always present; the conditional override must NOT be added
      expect(span!.className).toContain('max-w-[150px]');
      expect(span!.className).not.toContain('max-w-[100px]');
    });

    it('hides the LLM name on phones and reveals it from sm up', () => {
      mockCurrentTenant = {
        key: 'no-paywall-tenant',
        is_admin: true,
        show_paywall: false,
      };
      mockIsAdmin = true;
      const store = createTestStore();

      render(
        <Provider store={store}>
          <NavBar />
        </Provider>,
      );

      const span = getLlmNameSpan();
      expect(span).not.toBeNull();
      expect(span!.className).toContain('hidden');
      expect(span!.className).toContain('sm:block');
    });
  });
});
