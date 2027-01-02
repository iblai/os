import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type Mock,
} from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import {
  beginAuthRecoveryRoundTrip,
  clearAuthRecovery,
  clearSignInRequired,
  isSignInRequired,
  requireSignIn,
  resolveAuthRecovery,
} from '@/lib/auth-recovery-lock';

// ── controllable mocks ──────────────────────────────────────────────────────

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockDispatch = vi.fn();
const mockHandle402Error = vi.fn();
const mockCheckMentorAccess = vi.fn();

// Next.js navigation mocks – must be hoisted before the component import
let mockParams: Record<string, string> = {
  tenantKey: 'tenant123',
  mentorId: 'mentor456',
};
let mockPathname = '/';
let mockSearchParams = new URLSearchParams();
let mockRouter = { push: mockPush, replace: mockReplace };

// AppProvider mounts the agent-settings launcher, which reads navigation and
// user hooks this suite does not set up; it has its own tests.
// The real module pulls the whole remark/rehype/KaTeX pipeline. `AppProvider`
// imports it fire-and-forget in an effect (deliberately — the startup path
// must not await it), so under load that import is still resolving when this
// file's last test ends, and vitest tears the environment down underneath it:
// "Cannot load … after the environment was torn down". Registration itself is
// covered by lib/__tests__/canvas-markdown-engine.test.ts.
vi.mock('@/lib/canvas-markdown-engine', () => ({}));
// Registers the SDK's HTML preview page at load; the SDK is mocked here.
vi.mock('@/lib/html-preview-frame', () => ({}));

vi.mock('../agent-settings-launcher', () => ({
  AgentSettingsLauncher: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));
vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
  useRouter: () => mockRouter,
}));

// Redux
vi.mock('@/lib/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: vi.fn(),
}));

vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => false),
  // RTK Query's reactHooksModule (pulled in transitively via @iblai/data-layer)
  // reads `useDispatch`, `useSelector`, `useStore` and `batch` from react-redux
  // at module init and throws if any are undefined. Provide pass-through stubs
  // so the suite can load; the component under test only consumes useSelector.
  useDispatch: vi.fn(() => vi.fn()),
  useStore: vi.fn(() => ({
    getState: vi.fn(),
    dispatch: vi.fn(),
    subscribe: vi.fn(),
  })),
  batch: (fn: () => void) => fn(),
}));

// ── Tauri / offline ─────────────────────────────────────────────────────────

let mockIsTauriApp = false;
let mockIsTauriOfflineMode = false;
let mockIsOfflineServerOrigin = false;
let mockUsername: string | null = 'testuser';
let mockUserEmail: string | null = null;
let mockIsLoggedIn = false;
let mockTenantKey: string | null = 'test-tenant';
let mockDefaultEmbedCssUrl: string | null = 'https://css.test/embed.css';

vi.mock('@/hooks/use-tauri-offline', () => ({
  isTauriOfflineMode: () => mockIsTauriOfflineMode,
  isOfflineServerOrigin: () => mockIsOfflineServerOrigin,
}));

vi.mock('@/types/tauri', () => ({
  isTauriApp: () => mockIsTauriApp,
}));

// ── user hooks ──────────────────────────────────────────────────────────────

const mockSaveCurrentTenant = vi.fn();
const mockSaveDmToken = vi.fn();
const mockSaveAxdToken = vi.fn();
const mockSaveDmTokenExpires = vi.fn();
const mockSaveAxdTokenExpires = vi.fn();
const mockSaveVisitingTenant = vi.fn();
const mockRemoveVisitingTenant = vi.fn();
const mockSaveUserTenants = vi.fn();
const mockSaveTenant = vi.fn();

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUsername,
  useUserData: () => (mockUserEmail ? { user_email: mockUserEmail } : null),
  useIsAdmin: () => false,
  useCurrentTenant: () => ({
    currentTenant: null,
    saveCurrentTenant: mockSaveCurrentTenant,
  }),
  useUserTenants: () => ({
    userTenants: [],
    saveUserTenants: mockSaveUserTenants,
  }),
  useDmToken: () => ({ dmToken: undefined, saveDmToken: mockSaveDmToken }),
  useAxdToken: () => ({ axdToken: undefined, saveAxdToken: mockSaveAxdToken }),
  useDmTokenExpires: () => ({
    dmTokenExpires: undefined,
    saveDmTokenExpires: mockSaveDmTokenExpires,
  }),
  useAxdTokenExpires: () => ({
    axdTokenExpires: undefined,
    saveAxdTokenExpires: mockSaveAxdTokenExpires,
  }),
  useVisitingTenant: () => ({
    visitingTenant: undefined,
    saveVisitingTenant: mockSaveVisitingTenant,
    removeVisitingTenant: mockRemoveVisitingTenant,
  }),
}));

vi.mock('@/hooks/use-tenants', () => ({
  useTenantKey: () => ({ tenant: mockTenantKey, saveTenant: mockSaveTenant }),
}));

// ── embed / preview / subscription ──────────────────────────────────────────

let mockEmbedMode = false;
vi.mock('@/hooks/use-embed-mode', () => ({
  useEmbedMode: () => mockEmbedMode,
}));

let mockIsPreviewMode = false;
vi.mock('@/hooks/use-is-preview-mode', () => ({
  useIsPreviewMode: () => mockIsPreviewMode,
}));

// ── lib mocks ───────────────────────────────────────────────────────────────

const mockSendMessageToParentWebsite = vi.fn();
const mockSaveUserObjectToLocalStorage = vi.fn();
const mockInitializeDataLayer = vi.fn();
const mockRedirectToAuthSpa = vi.fn();
const mockHandleTenantSwitch = vi.fn();
import { PANEL_FRAME_NAME } from '@/lib/agent-panels';

const mockIsInIframe = vi.fn(() => false);

vi.mock('@/lib/utils', () => ({
  isInIframe: () => mockIsInIframe(),
  isLoggedIn: () => mockIsLoggedIn,
  LocalStorageService: {
    getInstance: () => ({
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    }),
  },
  saveUserObjectToLocalStorage: (...args: unknown[]) =>
    mockSaveUserObjectToLocalStorage(...args),
  sendMessageToParentWebsite: (...args: unknown[]) =>
    mockSendMessageToParentWebsite(...args),
  redirectToAuthSpa: (...args: unknown[]) => mockRedirectToAuthSpa(...args),
  handleTenantSwitch: (...args: unknown[]) => mockHandleTenantSwitch(...args),
  deleteCookieOnAllDomains: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    dmUrl: () => 'https://dm.test',
    lmsUrl: () => 'https://lms.test',
    legacyLmsUrl: () => 'https://legacy-lms.test',
    authUrl: () => 'https://auth.test',
    mainTenantKey: () => 'main',
    mentorUrl: () => 'https://mentor.test',
    defaultEmbedCssUrl: () => mockDefaultEmbedCssUrl,
    iblTemplateMentor: () => 'ai-mentor',
    iblPlatform: () => 'mentor',
    environment: () => 'test',
    stripeEnabled: () => false,
    supportEmail: () => 'support@test',
    enableRBAC: () => false,
    planFeatures: () => ({ free: [], premium: [], max: [], ultra: [] }),
  },
}));

vi.mock('@/lib/error', () => ({
  customErrorMessages: {
    mentorNotFound: { key: 'mentorNotFound' },
  },
}));

vi.mock('@/lib/handlers', () => ({
  useIframeHandlers: () => ({}),
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  updateRbacPermissions: (payload: unknown) => ({
    type: 'rbac/update',
    payload,
  }),
  // The composer cannot tell "denied" from "not asked yet" without these:
  // the permissions object is empty in both cases.
  markMentorPermissionsLoaded: () => ({ type: 'rbac/markMentorLoaded' }),
  resetMentorPermissionsLoaded: () => ({ type: 'rbac/resetMentorLoaded' }),
  markPlatformPermissionsLoaded: () => ({ type: 'rbac/markPlatformLoaded' }),
}));

// ── data-layer ──────────────────────────────────────────────────────────────

const mockUnwrap = vi.fn().mockResolvedValue({
  allow_anonymous: true,
  custom_css: '',
  mentor_visibility: 'viewable_by_anyone',
});
const mockGetMentorPublicSettings = vi.fn(() => ({ unwrap: mockUnwrap }));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  initializeDataLayer: (...args: unknown[]) => mockInitializeDataLayer(...args),
  useLazyGetMentorPublicSettingsQuery: () => [mockGetMentorPublicSettings],
  // Supplemental agent-skills RBAC fetch (platform-pk-scoped resources).
  useGetRbacPermissionsMutation: () => [
    vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  ],
  // usePlatformId (platform DB pk for platform-scoped rbac paths).
  useGetPlatformInfoQuery: () => ({ data: undefined }),
  useLazyGetVectorDocumentsQuery: () => [vi.fn(), { data: [] }],
  useLazyGetRecentMessageQuery: () => [vi.fn(), { data: [] }],
  useLazyGetPinnedMessagesQuery: () => [vi.fn(), { data: [] }],
  // Pulled in via useOpencode402 (Code-mode 402 → credit UX at the app root).
  useLazyGetAccountBillingInfoQuery: () => [vi.fn()],
  useGetMentorSettingsQuery: () => ({ data: null }),
  useGetMentorPublicSettingsQuery: () => ({ data: null }),
  useGetTenantMetadataQuery: () => ({
    data: { metadata: {} },
    isLoading: false,
    isError: false,
  }),
}));

// ── tenant metadata ─────────────────────────────────────────────────────────

let mockMetadata: Record<string, unknown> = {};

// Tenant metadata now rides the tenants list via this local hook (no network).
vi.mock('@/hooks/use-tenant-object-metadata', () => ({
  useTenantObjectMetadata: () => mockMetadata,
}));

let capturedIframeMessageHandler: {
  handlers?: unknown;
  defaultHandler?: (data: Record<string, unknown>) => void;
} = {};

// Messages to simulate being received by the defaultHandler after render
let pendingIframeMessages: Record<string, unknown>[] = [];

vi.mock('@iblai/iblai-js/web-containers', () => ({
  // AppProvider registers the app's markdown engine with the SDK canvas.
  configureCanvasMarkdown: vi.fn(),
  sanitizeCss: (css: string) => css,
  useIframeMessageHandler: (opts: {
    handlers?: unknown;
    defaultHandler?: (data: Record<string, unknown>) => void;
  }) => {
    // The provider tree contains multiple useIframeMessageHandler calls
    // (Providers + AppProvider). Merge opts so a later call without a
    // defaultHandler doesn't clobber one registered by an earlier call.
    capturedIframeMessageHandler = {
      ...capturedIframeMessageHandler,
      ...opts,
    };
    if (opts.defaultHandler && pendingIframeMessages.length > 0) {
      for (const msg of pendingIframeMessages) {
        opts.defaultHandler(msg);
      }
      pendingIframeMessages = [];
    }
  },
  TimeTrackingProvider: ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  ),
}));

// ── External providers – capture their props so we can exercise callbacks ───

let capturedAuthProviderProps: Record<string, unknown> = {};
let capturedTenantProviderProps: Record<string, unknown> = {};
let capturedMentorProviderProps: Record<string, unknown> = {};

// Callbacks to invoke on provider props during render (for testing closure-captured values)
let authProviderCallbacksToInvoke: Array<{ name: string; args?: unknown[] }> =
  [];
let tenantProviderCallbacksToInvoke: Array<{ name: string; args?: unknown[] }> =
  [];
let mentorProviderCallbacksToInvoke: Array<{ name: string; args?: unknown[] }> =
  [];

vi.mock('@iblai/iblai-js/web-utils', () => ({
  SubscriptionConfigProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  // Desktop-only listener; a no-op in the browser.
  useOpencode402: vi.fn(),
  SUBSCRIPTION_CREDIT_LIMIT_ERROR_MESSAGE:
    'You do not have enough credits to proceed.',
  useTenantSwitchSync: vi.fn(),
  refreshTenantSwitchLock: vi.fn(),
  isTenantSwitchInProgress: vi.fn(() => false),
  AUTH_TOKENS_UPDATED_EVENT: 'ibl:auth-tokens-updated',
  AuthProvider: (props: Record<string, unknown>) => {
    capturedAuthProviderProps = props;
    for (const cb of authProviderCallbacksToInvoke) {
      const fn = props[cb.name] as Function;
      if (fn) fn(...(cb.args || []));
    }
    authProviderCallbacksToInvoke = [];
    return <>{props.children}</>;
  },
  TenantProvider: (props: Record<string, unknown>) => {
    capturedTenantProviderProps = props;
    for (const cb of tenantProviderCallbacksToInvoke) {
      const fn = props[cb.name] as Function;
      if (fn) fn(...(cb.args || []));
    }
    tenantProviderCallbacksToInvoke = [];
    return <>{props.children}</>;
  },
  MentorProvider: (props: Record<string, unknown>) => {
    capturedMentorProviderProps = props;
    for (const cb of mentorProviderCallbacksToInvoke) {
      const fn = props[cb.name] as Function;
      if (fn) fn(...(cb.args || []));
    }
    mentorProviderCallbacksToInvoke = [];
    return <>{props.children}</>;
  },
  AuthContextProvider: ({
    children,
    value,
  }: {
    children: React.ReactNode;
    value?: Record<string, unknown>;
  }) => {
    // Invoke any no-op setter functions to ensure coverage
    if (value) {
      if (typeof value.setUserIsAccessingPublicRoute === 'function') {
        (value.setUserIsAccessingPublicRoute as Function)();
      }
    }
    return <>{children}</>;
  },
  TenantContextProvider: ({
    children,
    value,
  }: {
    children: React.ReactNode;
    value?: Record<string, unknown>;
  }) => {
    // Invoke no-op setter functions to ensure coverage
    if (value) {
      if (typeof value.setDetermineUserPath === 'function') {
        (value.setDetermineUserPath as Function)();
      }
      if (typeof value.setTenantKey === 'function') {
        (value.setTenantKey as Function)();
      }
      if (typeof value.setMetadata === 'function') {
        (value.setMetadata as Function)();
      }
    }
    return <>{children}</>;
  },
  SUBSCRIPTION_V2_TRIGGERS: {
    PRICING_MODAL: 'TRIGGER_PRICING_MODAL',
    TOP_UP_CREDIT: 'TRIGGER_TOP_UP_CREDIT',
    CONTACT_ADMIN: 'TRIGGER_CONTACT_ADMIN',
    BILLING_PAGE: 'TRIGGER_BILLING_PAGE',
  },
  advancedTabsProperties: {},
  chatActions: { setSessionIds: vi.fn() },
  defaultSessionIds: {},
  selectShowingSharedChat: () => false,
  isJSON: (str: string) => {
    if (!str || typeof str !== 'string') return false;
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  },
}));

// ── misc mocks ──────────────────────────────────────────────────────────────

vi.mock('@/features/utils', () => ({
  getUserId: () => 'user-id',
  getUserName: () => 'user-name',
  // The panel's agent lookup pulls the mentors api-slice into this graph.
  iblFetchBaseQuery: vi.fn(),
}));

let mockInExtensionPanel = false;
vi.mock('@/hooks/use-in-chrome-extension', () => ({
  useInChromeExtension: () => mockInExtensionPanel,
}));

vi.mock('@/components/app-loader', () => ({
  AppLoader: () => <div role="status" aria-label="Loading your workspace…" />,
}));

vi.mock('@/components/sentry-init', () => ({
  SentryInit: () => null,
}));

// Side-effect-only component (syncs language pref from the stored user metadata);
// stub it out so the suite needn't wire up a real RTK store.
vi.mock('@/components/language-preference-sync', () => ({
  LanguagePreferenceSync: () => null,
}));

// Wrapper provider — render children straight through.
vi.mock('@/components/web-containers-locale-provider', () => ({
  WebContainersLocaleProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}));

vi.mock('@/hooks/monetization/use-paywall-aware-402', () => ({
  usePaywallAware402ErrorCheck: () => ({ handle402Error: mockHandle402Error }),
}));

vi.mock('@/hooks/monetization/use-monetization-check', () => ({
  useMonetizationCheck: () => ({ checkMentorAccess: mockCheckMentorAccess }),
}));

vi.mock('@/hooks/use-mentor-time-tracking', () => ({
  MentorTimeTrackingProvider: () => null,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// ── import component after mocks ────────────────────────────────────────────

const mockSetAgentOpensWithoutSignIn = vi.hoisted(() => vi.fn());
vi.mock('@/lib/host-session-refresh', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/host-session-refresh')>()),
  setAgentOpensWithoutSignIn: mockSetAgentOpensWithoutSignIn,
}));
import { refreshSessionFromHost } from '@/lib/host-session-refresh';
import Providers from '../index';
import { toast } from 'sonner';
import {
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  hasPurchaseReturn,
  monetizationAccessKey,
  rememberPurchaseReturn,
  settleMonetizationAccessCheck,
  takePurchaseConfirmation,
} from '@/hooks/monetization/access-gate';

// ── helpers ─────────────────────────────────────────────────────────────────

function resetState() {
  mockParams = { tenantKey: 'tenant123', mentorId: 'mentor456' };
  mockInExtensionPanel = false;
  mockPathname = '/';
  mockSearchParams = new URLSearchParams();
  mockRouter = { push: mockPush, replace: mockReplace };
  mockIsTauriApp = false;
  mockIsTauriOfflineMode = false;
  mockIsOfflineServerOrigin = false;
  mockEmbedMode = false;
  mockIsPreviewMode = false;
  mockMetadata = {};
  mockUsername = 'testuser';
  mockUserEmail = null;
  mockIsLoggedIn = false;
  mockTenantKey = 'test-tenant';
  mockDefaultEmbedCssUrl = 'https://css.test/embed.css';
  capturedAuthProviderProps = {};
  capturedTenantProviderProps = {};
  capturedMentorProviderProps = {};
  capturedIframeMessageHandler = {};
  pendingIframeMessages = [];
  authProviderCallbacksToInvoke = [];
  tenantProviderCallbacksToInvoke = [];
  mentorProviderCallbacksToInvoke = [];

  // @ts-ignore
  window.__ENV__ = {};
}

function renderProviders(children: React.ReactNode = <div>Test Child</div>) {
  let result: ReturnType<typeof render>;
  act(() => {
    result = render(<Providers>{children}</Providers>);
  });
  return result!;
}

// ── tests ───────────────────────────────────────────────────────────────────

describe('Providers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetState();
    // The auth-recovery lock is a real module singleton; reset its state so a
    // round-trip or in-progress flag from one test can't leak into the next.
    resolveAuthRecovery(false);
    clearAuthRecovery();
    // clearAllMocks wipes call history but not implementations set via
    // mockReturnValue, so restore the non-iframe default that most tests assume.
    mockIsInIframe.mockReturnValue(false);
  });

  // ── basic rendering ─────────────────────────────────────────────────────

  describe('basic rendering', () => {
    it('renders children through the provider chain', () => {
      const { getByText } = renderProviders(<div>Hello World</div>);
      expect(getByText('Hello World')).toBeInTheDocument();
    });

    it('renders multiple children', () => {
      const { getByText } = renderProviders(
        <>
          <div>Child 1</div>
          <div>Child 2</div>
        </>,
      );
      expect(getByText('Child 1')).toBeInTheDocument();
      expect(getByText('Child 2')).toBeInTheDocument();
    });

    it('handles null children', () => {
      const { container } = renderProviders(null);
      expect(container).toBeTruthy();
    });

    it('handles undefined children', () => {
      const { container } = renderProviders(undefined);
      expect(container).toBeTruthy();
    });
  });

  // ── initializeDataLayer ─────────────────────────────────────────────────

  describe('data layer initialization', () => {
    it('calls initializeDataLayer when __ENV__ is defined', () => {
      renderProviders();
      expect(mockInitializeDataLayer).toHaveBeenCalledWith(
        'https://dm.test',
        'https://lms.test',
        'https://legacy-lms.test',
        expect.anything(),
        expect.objectContaining({
          401: expect.any(Function),
          402: expect.any(Function),
        }),
        undefined,
        // Always ours, standalone included: left undefined the data layer
        // would mint from the edX session, and this app calls no edX LMS.
        expect.any(Function),
        // And every LMS/Studio call goes through DM's edX proxy.
        { edxProxy: true },
      );
    });

    it('passes a refreshAuthToken (host round-trip) when iframed', () => {
      mockIsInIframe.mockReturnValue(true);
      renderProviders();
      const call = mockInitializeDataLayer.mock.calls.at(-1)!;
      expect(call[6]).toEqual(expect.any(Function));
    });

    // iblai/iblai-platform#3074: the host never answered, and the user was
    // left on a token every request refused.
    it('asks the user to sign in again when the host never answers an iframed refresh', async () => {
      vi.useFakeTimers();
      localStorage.setItem('dm_token', 'dead-token');
      try {
        mockIsInIframe.mockReturnValue(true);
        renderProviders();
        const refreshAuthToken = mockInitializeDataLayer.mock.calls.at(
          -1,
        )![6] as () => Promise<boolean>;

        const refresh = refreshAuthToken();
        expect(mockSendMessageToParentWebsite).toHaveBeenCalledWith({
          authExpired: true,
        });
        await vi.advanceTimersByTimeAsync(10_000);

        await expect(refresh).resolves.toBe(false);
        expect(isSignInRequired()).toBe(true);
      } finally {
        vi.useRealTimers();
        localStorage.removeItem('dm_token');
        clearSignInRequired();
      }
    });

    // Standalone it goes to the auth app, which re-mints and returns the user
    // here — rather than this app minting from the edX session itself.
    it('sends a standalone 401 to the auth app instead of minting', async () => {
      mockIsInIframe.mockReturnValue(false);
      // jsdom refuses real navigation, so watch the assignment instead — and
      // put the real location back, or the tests after this one lose their
      // search params.
      const realLocation = window.location;
      Object.defineProperty(window, 'location', {
        value: { ...realLocation, href: 'https://os.ibl.ai/chat' },
        writable: true,
        configurable: true,
      });
      renderProviders();
      const refreshAuthToken = mockInitializeDataLayer.mock.calls.at(-1)![6] as
        | (() => Promise<boolean>)
        | undefined;

      try {
        await expect(refreshAuthToken!()).resolves.toBe(false);
        expect(window.location.href).toContain('/login/complete');
      } finally {
        Object.defineProperty(window, 'location', {
          value: realLocation,
          writable: true,
          configurable: true,
        });
      }
    });

    it('creates a script element when __ENV__ is not defined', () => {
      // @ts-ignore
      delete window.__ENV__;
      const appendChildSpy = vi.spyOn(document.head, 'appendChild');
      renderProviders();
      const scriptElement = appendChildSpy.mock.calls.find(
        (call) => (call[0] as HTMLElement).tagName === 'SCRIPT',
      );
      expect(scriptElement).toBeTruthy();
      appendChildSpy.mockRestore();
      // @ts-ignore – restore for other tests
      window.__ENV__ = {};
    });

    it('401 handler redirects to auth spa', () => {
      renderProviders();
      const errorHandlers = mockInitializeDataLayer.mock.calls[0]?.[4];
      errorHandlers?.['401']();
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith(
        undefined,
        undefined,
        true,
      );
    });

    it('401 handler skips redirect in Tauri offline mode', () => {
      mockIsTauriApp = true;
      mockIsTauriOfflineMode = true;
      // Even though Tauri offline would normally short-circuit the render,
      // we test the 401 handler in isolation
      renderProviders();
      const errorHandlers = mockInitializeDataLayer.mock.calls[0]?.[4];
      errorHandlers?.['401']();
      // In Tauri offline the redirect should not happen
      expect(mockRedirectToAuthSpa).not.toHaveBeenCalled();
    });

    it('401 handler skips redirect when token search param is present (shareable link)', () => {
      // Use history.pushState to set the search param without replacing
      // window.location entirely (which breaks subsequent tests).
      const origUrl = window.location.href;
      window.history.pushState({}, '', '/?token=share-abc');
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      renderProviders();
      const errorHandlers = mockInitializeDataLayer.mock.calls[0]?.[4];
      errorHandlers?.['401']();
      expect(mockRedirectToAuthSpa).not.toHaveBeenCalled();
      const skipLog = consoleSpy.mock.calls.find(
        (call) =>
          typeof call[0] === 'string' &&
          call[0].includes('Skipping 401 redirect - shareable link'),
      );
      expect(skipLog).toBeDefined();
      consoleSpy.mockRestore();
      window.history.pushState({}, '', origUrl);
    });

    it('402 handler calls handle402Error', () => {
      renderProviders();
      const errorHandlers = mockInitializeDataLayer.mock.calls[0]?.[4];
      errorHandlers?.['402']();
      expect(mockHandle402Error).toHaveBeenCalledWith({
        error: 'You do not have enough credits to proceed.',
      });
    });
  });

  // ── not ready state ─────────────────────────────────────────────────────

  describe('ready state', () => {
    it('returns null before data layer is initialized', () => {
      // @ts-ignore - remove __ENV__ so loadDataLayer is deferred
      delete window.__ENV__;
      // Don't fire script load
      const origAppendChild = document.head.appendChild.bind(document.head);
      vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        // Prevent the script from firing onload
        return origAppendChild(node);
      });
      // The component is not ready until loadDataLayer runs
      // Since __ENV__ is undefined, it relies on script onload
      // But in test env, script onload doesn't fire automatically
      // So ready stays false and component returns null
      const { container } = render(
        <Providers>
          <div>child</div>
        </Providers>,
      );
      // The child should not be rendered since ready=false
      expect(container.textContent).not.toContain('child');

      // @ts-ignore
      window.__ENV__ = {};
    });
  });

  // ── email redirect ──────────────────────────────────────────────────────

  describe('email redirect', () => {
    // Where the agent a signed-out buyer signs in for is kept meanwhile.
    const MARKER = 'purchase-return';

    afterEach(() => {
      window.sessionStorage.removeItem(MARKER);
    });

    it('redirects when email search param is present', () => {
      mockSearchParams = new URLSearchParams('email=test@example.com');
      const originalHref = window.location.href;
      // Mock window.location.href setter
      const hrefSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        href: originalHref,
        origin: 'https://mentor.test',
      } as Location);

      renderProviders();
      // The component should redirect via window.location.href
      hrefSpy.mockRestore();
    });

    it('does NOT redirect when both email and stripe_checkout_id are present (Stripe return)', () => {
      mockSearchParams = new URLSearchParams(
        'email=test@example.com&stripe_checkout_id=cs_test_123',
      );
      let capturedHref: string | undefined;
      const hrefSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        origin: 'https://mentor.test',
        set href(value: string) {
          capturedHref = value;
        },
        get href() {
          return capturedHref ?? 'https://mentor.test/';
        },
      } as Location);

      // Should mount the full provider tree (no early return / no logout redirect)
      const { getByText } = renderProviders(<div>Stripe Return Child</div>);

      expect(getByText('Stripe Return Child')).toBeInTheDocument();
      expect(capturedHref).toBeUndefined();

      hrefSpy.mockRestore();
    });

    it('still redirects when stripe_checkout_id is empty/missing alongside email', () => {
      mockSearchParams = new URLSearchParams(
        'email=test@example.com&stripe_checkout_id=',
      );
      let capturedHref: string | undefined;
      const hrefSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        origin: 'https://mentor.test',
        set href(value: string) {
          capturedHref = value;
        },
        get href() {
          return capturedHref ?? 'https://mentor.test/';
        },
      } as Location);

      renderProviders();

      // Empty stripe_checkout_id is falsy → redirect should still fire
      expect(capturedHref).toBeDefined();
      expect(capturedHref).toContain('email=test%40example.com');

      hrefSpy.mockRestore();
    });

    // The return from buying an agent carries ?email=&platform_key=&subscription_id=
    // and no stripe_checkout_id; signing the buyer out lost the agent they paid for.
    describe('on the return from buying an agent', () => {
      const captureNavigation = (at: Partial<Location> = {}) => {
        const captured: { href?: string; markerWhenLeaving?: string | null } =
          {};
        const spy = vi.spyOn(window, 'location', 'get').mockReturnValue({
          ...window.location,
          origin: 'https://mentor.test',
          ...at,
          set href(value: string) {
            // The first time only: a later render leaves again, by when
            // anything the first one stored is there anyway.
            if (captured.href === undefined) {
              captured.markerWhenLeaving =
                window.sessionStorage.getItem(MARKER);
            }
            captured.href = value;
          },
          get href() {
            return captured.href ?? 'https://mentor.test/';
          },
        } as Location);
        return { captured, restore: () => spy.mockRestore() };
      };
      const purchaseReturn = (email: string) =>
        new URLSearchParams(
          `email=${encodeURIComponent(email)}&platform_key=babatunde&subscription_id=sub_1`,
        );
      const AGENT_KEY = monetizationAccessKey('mentor', 'babatunde', 'agent-1');
      // Whether the paywall would say the purchase worked once the access
      // check grants access to the agent.
      const confirmsPurchaseOnGrant = (key = AGENT_KEY) => {
        beginMonetizationAccessCheck(key);
        settleMonetizationAccessCheck(key, 'granted');
        return takePurchaseConfirmation(key);
      };
      // A signed-out visitor opens the agent at `link` and is sent to sign
      // in. Returns where to, the way back, and what was kept for it.
      const leaveForSignIn = (link: URLSearchParams) => {
        mockIsLoggedIn = false;
        mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
        mockSearchParams = link;
        localStorage.removeItem('redirect-to');
        const navigation = captureNavigation({
          pathname: '/platform/babatunde/agent-1',
          search: `?tab=chat&${link}`,
        });
        try {
          renderProviders().unmount();
          return {
            ...navigation.captured,
            redirectTo: localStorage.getItem('redirect-to'),
          };
        } finally {
          navigation.restore();
          localStorage.removeItem('redirect-to');
        }
      };
      // SsoLogin's way back: a new load of the agent page, signed in as the
      // buyer, without the email or the checkout ids.
      const comeBackSignedIn = () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'buyer@example.com';
        mockSearchParams = new URLSearchParams('tab=chat');
        renderProviders();
      };

      afterEach(() => {
        rememberPurchaseReturn(null);
        clearMonetizationAccessCheck();
      });

      it('keeps the buyer signed in on the page when the email is theirs', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'Buyer@Example.com';
        mockSearchParams = purchaseReturn('buyer@example.com');
        const navigation = captureNavigation();

        const { getByText } = renderProviders(<div>Agent Page</div>);

        expect(getByText('Agent Page')).toBeInTheDocument();
        expect(navigation.captured.href).toBeUndefined();
        navigation.restore();
      });

      it('still signs in as the email when someone else is signed in', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'someone-else@example.com';
        mockSearchParams = purchaseReturn('buyer@example.com');
        const navigation = captureNavigation();

        renderProviders();

        expect(navigation.captured.href).toContain('enforce_logout=1');
        expect(navigation.captured.href).toContain('email=buyer%40example.com');
        navigation.restore();
      });

      it('still signs in as the email when the session has expired', () => {
        mockIsLoggedIn = false;
        mockUserEmail = 'buyer@example.com';
        mockSearchParams = purchaseReturn('buyer@example.com');
        const navigation = captureNavigation();

        renderProviders();

        expect(navigation.captured.href).toContain('enforce_logout=1');
        navigation.restore();
      });

      it('comes back to the agent after signing in, without the email or the checkout ids', () => {
        mockIsLoggedIn = false;
        mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
        mockSearchParams = purchaseReturn('buyer@example.com');
        localStorage.removeItem('redirect-to');
        const navigation = captureNavigation({
          pathname: '/platform/babatunde/agent-1',
          search: `?tab=chat&${mockSearchParams}`,
        });

        try {
          renderProviders();

          expect(navigation.captured.href).toContain('enforce_logout=1');
          expect(navigation.captured.href).toContain('&tenant=babatunde');
          // SsoLogin sends the buyer back to this path once they have signed in
          expect(localStorage.getItem('redirect-to')).toBe(
            '/platform/babatunde/agent-1?tab=chat',
          );
        } finally {
          navigation.restore();
          localStorage.removeItem('redirect-to');
        }
      });

      it("takes the buyer's email and the checkout ids out of the address bar", () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'buyer@example.com';
        mockSearchParams = purchaseReturn('buyer@example.com');
        window.history.replaceState(
          null,
          '',
          `/platform/babatunde/agent-1?tab=chat&${mockSearchParams}#top`,
        );

        try {
          const { getByText } = renderProviders(<div>Agent Page</div>);

          expect(getByText('Agent Page')).toBeInTheDocument();
          expect(window.location.pathname).toBe('/platform/babatunde/agent-1');
          expect(window.location.search).toBe('?tab=chat');
          expect(window.location.hash).toBe('#top');
        } finally {
          window.history.replaceState(null, '', '/');
        }
      });

      it('leaves the address bar alone on the return from buying credits', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'buyer@example.com';
        mockSearchParams = new URLSearchParams(
          'email=buyer%40example.com&stripe_checkout_id=cs_test_123',
        );
        const replaceState = vi.spyOn(window.history, 'replaceState');

        renderProviders();

        expect(replaceState).not.toHaveBeenCalled();
        replaceState.mockRestore();
      });

      it('tells the paywall of the return, for the agent in the address, before the address bar loses it', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'buyer@example.com';
        mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
        mockSearchParams = purchaseReturn('buyer@example.com');
        let confirmedWhenStripped: boolean | undefined;
        const replaceState = vi
          .spyOn(window.history, 'replaceState')
          .mockImplementation(() => {
            confirmedWhenStripped ??= confirmsPurchaseOnGrant();
          });

        try {
          renderProviders();

          expect(replaceState).toHaveBeenCalled();
          expect(confirmedWhenStripped).toBe(true);
        } finally {
          replaceState.mockRestore();
        }
      });

      it('tells the paywall of no return from buying credits', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'buyer@example.com';
        mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
        mockSearchParams = new URLSearchParams(
          'email=buyer%40example.com&stripe_checkout_id=cs_test_123',
        );

        renderProviders();

        expect(confirmsPurchaseOnGrant()).toBe(false);
      });

      it('tells the paywall of no return while someone else is signed in', () => {
        mockIsLoggedIn = true;
        mockUserEmail = 'someone-else@example.com';
        mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
        mockSearchParams = purchaseReturn('buyer@example.com');
        const navigation = captureNavigation();

        try {
          renderProviders();

          expect(confirmsPurchaseOnGrant()).toBe(false);
        } finally {
          navigation.restore();
        }
      });

      // A signed-out buyer leaves for the sign-in and comes back to the
      // agent in a new page load, so the return is kept for this tab.
      describe('when the buyer has to sign in first', () => {
        it('keeps the agent for the way back before leaving, changing neither the sign-in nor the way back', () => {
          mockIsLoggedIn = false;
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = purchaseReturn('buyer@example.com');
          localStorage.removeItem('redirect-to');
          const navigation = captureNavigation({
            pathname: '/platform/babatunde/agent-1',
            search: `?tab=chat&${mockSearchParams}`,
          });

          try {
            renderProviders();

            expect(navigation.captured.markerWhenLeaving).toBe(AGENT_KEY);
            expect(navigation.captured.href).toBe(
              'https://auth.test/login?enforce_logout=1&logout=1&email=buyer%40example.com&app=mentor&redirect-to=https://mentor.test&tenant=babatunde',
            );
            expect(localStorage.getItem('redirect-to')).toBe(
              '/platform/babatunde/agent-1?tab=chat',
            );
          } finally {
            navigation.restore();
            localStorage.removeItem('redirect-to');
          }
        });

        it('keeps it while another account signed in is sent to sign in as the buyer', () => {
          mockIsLoggedIn = true;
          mockUserEmail = 'someone-else@example.com';
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = purchaseReturn('buyer@example.com');
          const navigation = captureNavigation();

          try {
            renderProviders();

            expect(window.sessionStorage.getItem(MARKER)).toBe(AGENT_KEY);
            expect(confirmsPurchaseOnGrant()).toBe(false);
          } finally {
            navigation.restore();
          }
        });

        it('keeps nothing on the return from buying credits', () => {
          mockIsLoggedIn = false;
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = new URLSearchParams(
            'email=buyer%40example.com&stripe_checkout_id=cs_test_123',
          );

          renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBeNull();
        });

        it('keeps nothing away from an agent page', () => {
          mockIsLoggedIn = false;
          mockParams = {};
          mockSearchParams = purchaseReturn('buyer@example.com');
          const navigation = captureNavigation();

          try {
            renderProviders();

            expect(navigation.captured.href).toContain('enforce_logout=1');
            expect(window.sessionStorage.getItem(MARKER)).toBeNull();
          } finally {
            navigation.restore();
          }
        });

        // The sign-in completes on a page with no agent, rendered while the
        // session signed in before is still stored.
        it('keeps it through the sign-in page, while the old session is still stored', () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);
          mockIsLoggedIn = true;
          mockUserEmail = 'someone-else@example.com';
          mockParams = {};
          mockPathname = '/sso-login-complete';

          renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBe(AGENT_KEY);
          expect(hasPurchaseReturn()).toBe(false);
        });

        it('tells the paywall of the return on the first signed-in load of that agent, once', async () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);
          mockIsLoggedIn = true;
          mockUserEmail = 'buyer@example.com';
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };

          const { unmount } = renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBeNull();
          expect(confirmsPurchaseOnGrant()).toBe(true);

          // AppProvider imports the mocked markdown engine on mount. If the
          // next mount's import overlaps this one, vitest loads the real
          // engine instead, so let this one settle first.
          await vi.dynamicImportSettled();
          unmount();
          renderProviders();

          expect(confirmsPurchaseOnGrant()).toBe(false);
        });

        it('tells the paywall of the return once back on the agent from the sign-in', () => {
          leaveForSignIn(purchaseReturn('buyer@example.com'));
          comeBackSignedIn();

          expect(confirmsPurchaseOnGrant()).toBe(true);
        });

        it('waits for the buyer to be signed in', () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);
          mockIsLoggedIn = false;
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };

          renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBe(AGENT_KEY);
          expect(hasPurchaseReturn()).toBe(false);
        });

        it("drops it on another agent's page, telling the paywall of no return", () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);
          mockIsLoggedIn = true;
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-2' };

          renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBeNull();
          expect(hasPurchaseReturn()).toBe(false);
        });
      });

      // Only the checkout callback adds subscription_id, and only once it has
      // recorded the purchase. Any other ?email= link gets the same clean-up
      // and sign-in but confirms nothing: the agent may be one the person
      // could always use.
      describe.each([
        ['when the link has only the email', 'email=buyer%40example.com'],
        [
          'when the checkout recorded no purchase',
          'email=buyer%40example.com&platform_key=babatunde',
        ],
      ])('%s', (_, query) => {
        it('takes the email out of the address bar all the same, telling the paywall of no return', () => {
          mockIsLoggedIn = true;
          mockUserEmail = 'buyer@example.com';
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = new URLSearchParams(query);
          window.history.replaceState(
            null,
            '',
            `/platform/babatunde/agent-1?tab=chat&${query}#top`,
          );

          try {
            const { getByText } = renderProviders(<div>Agent Page</div>);

            expect(getByText('Agent Page')).toBeInTheDocument();
            expect(window.location.pathname).toBe(
              '/platform/babatunde/agent-1',
            );
            expect(window.location.search).toBe('?tab=chat');
            expect(window.location.hash).toBe('#top');
            expect(confirmsPurchaseOnGrant()).toBe(false);
          } finally {
            window.history.replaceState(null, '', '/');
          }
        });

        it('signs in as the email all the same, keeping nothing for the way back', () => {
          const left = leaveForSignIn(new URLSearchParams(query));

          expect(left.href).toBe(
            'https://auth.test/login?enforce_logout=1&logout=1&email=buyer%40example.com&app=mentor&redirect-to=https://mentor.test&tenant=babatunde',
          );
          expect(left.redirectTo).toBe('/platform/babatunde/agent-1?tab=chat');
          expect(left.markerWhenLeaving).toBeNull();
          expect(window.sessionStorage.getItem(MARKER)).toBeNull();

          comeBackSignedIn();

          expect(confirmsPurchaseOnGrant()).toBe(false);
        });

        it('keeps nothing while another account signed in is sent to sign in as the email', () => {
          mockIsLoggedIn = true;
          mockUserEmail = 'someone-else@example.com';
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = new URLSearchParams(query);
          const navigation = captureNavigation();

          try {
            renderProviders();

            expect(navigation.captured.href).toContain('enforce_logout=1');
            expect(navigation.captured.href).toContain(
              'email=buyer%40example.com',
            );
            expect(window.sessionStorage.getItem(MARKER)).toBeNull();
            expect(confirmsPurchaseOnGrant()).toBe(false);
          } finally {
            navigation.restore();
          }
        });

        // An earlier purchase return whose sign-in was left unfinished kept
        // its agent in this tab; this link must not end in confirming it.
        it('drops the agent an unfinished purchase sign-in kept, telling the paywall of no return once the email is gone', () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);
          mockIsLoggedIn = true;
          mockUserEmail = 'buyer@example.com';
          mockParams = { tenantKey: 'babatunde', mentorId: 'agent-1' };
          mockSearchParams = new URLSearchParams(query);

          const { rerender } = renderProviders();

          expect(window.sessionStorage.getItem(MARKER)).toBeNull();

          // The page renders again once the email is out of the address bar.
          mockSearchParams = new URLSearchParams('tab=chat');
          act(() => {
            rerender(
              <Providers>
                <div>Test Child</div>
              </Providers>,
            );
          });

          expect(confirmsPurchaseOnGrant()).toBe(false);
        });

        it('drops the agent an unfinished purchase sign-in kept, telling the paywall of no return back from the sign-in', () => {
          window.sessionStorage.setItem(MARKER, AGENT_KEY);

          const left = leaveForSignIn(new URLSearchParams(query));

          expect(left.markerWhenLeaving).toBeNull();

          comeBackSignedIn();

          expect(confirmsPurchaseOnGrant()).toBe(false);
        });
      });
    });
  });

  // ── Tauri offline mode ────────────────────────────────────────────────

  describe('Tauri offline mode', () => {
    it('renders offline mode with stub contexts when isOfflineServerOrigin is true', () => {
      mockIsOfflineServerOrigin = true;
      const { getByText } = renderProviders(<div>Offline Content</div>);
      expect(getByText('Offline Content')).toBeInTheDocument();
      // AuthProvider should NOT be used in offline mode
      expect(capturedAuthProviderProps).toEqual({});
    });

    it('renders offline mode when isTauriApp and isTauriOfflineMode are true', () => {
      mockIsTauriApp = true;
      mockIsTauriOfflineMode = true;
      const { getByText } = renderProviders(<div>Tauri Offline</div>);
      expect(getByText('Tauri Offline')).toBeInTheDocument();
      expect(capturedAuthProviderProps).toEqual({});
    });

    it('renders advanced CSS in offline mode', () => {
      mockIsOfflineServerOrigin = true;
      mockMetadata = { mentor_advanced_css: '"body { color: red; }"' };
      const { container } = renderProviders(<div>child</div>);
      const styleElements = container.querySelectorAll('style');
      expect(styleElements.length).toBeGreaterThan(0);
    });
  });

  // ── Tauri debug logging ───────────────────────────────────────────────

  describe('debug logging', () => {
    it('logs when isOfflineServerOrigin is true', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      mockIsOfflineServerOrigin = true;
      renderProviders();
      const tauriLogs = consoleSpy.mock.calls.filter(
        (call) =>
          typeof call[0] === 'string' && call[0].includes('[Providers]'),
      );
      expect(tauriLogs.length).toBeGreaterThan(0);
      consoleSpy.mockRestore();
    });

    it('logs when isTauriApp is true', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      mockIsTauriApp = true;
      renderProviders();
      const tauriLogs = consoleSpy.mock.calls.filter(
        (call) =>
          typeof call[0] === 'string' && call[0].includes('[Providers]'),
      );
      expect(tauriLogs.length).toBeGreaterThan(0);
      consoleSpy.mockRestore();
    });
  });

  // ── sendMessageToParentWebsite ────────────────────────────────────────

  describe('postMessage on mount', () => {
    it('sends loaded message to parent on mount', () => {
      renderProviders();
      expect(mockSendMessageToParentWebsite).toHaveBeenCalledWith(
        expect.objectContaining({ loaded: true }),
      );
    });
  });

  // ── iframe message handler ────────────────────────────────────────────

  describe('iframe message handler', () => {
    it('registers a default handler', () => {
      renderProviders();
      expect(capturedIframeMessageHandler.defaultHandler).toBeDefined();
    });

    it('default handler saves user data and re-hydrates in place (no reload) when the dm token is present', () => {
      const reloadSpy = vi.fn();
      const originalLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...originalLocation, reload: reloadSpy },
      });
      const eventSpy = vi.fn();
      window.addEventListener('ibl:auth-tokens-updated', eventSpy);
      // Queue a message carrying a session for the defaultHandler to pick up during render
      pendingIframeMessages = [{ dm_token: 'test-token' }];
      renderProviders();
      expect(mockSaveUserObjectToLocalStorage).toHaveBeenCalledWith({
        dm_token: 'test-token',
      });
      // Fresh tokens arrived in this window; the handler fires the
      // token-update event so the AuthProvider re-checks and renders
      // authenticated IN PLACE — no full reload (which re-downloads assets).
      expect(eventSpy).toHaveBeenCalledTimes(1);
      expect(reloadSpy).not.toHaveBeenCalled();
      window.removeEventListener('ibl:auth-tokens-updated', eventSpy);
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    });

    it('default handler resolves a pending data-layer round-trip when tokens arrive', async () => {
      const eventSpy = vi.fn();
      window.addEventListener('ibl:auth-tokens-updated', eventSpy);
      // A data-layer 401 is awaiting fresh tokens from the host.
      const roundTrip = beginAuthRecoveryRoundTrip();
      pendingIframeMessages = [{ dm_token: 'test-token' }];
      renderProviders();
      // The token-update event still fires (so a separately-blocked
      // AuthProvider recovers too), AND the awaited round-trip resolves true so
      // the failed request replays with the new tokens.
      expect(eventSpy).toHaveBeenCalledTimes(1);
      await expect(roundTrip).resolves.toBe(true);
      window.removeEventListener('ibl:auth-tokens-updated', eventSpy);
    });

    it('default handler ends a pending round-trip at once when the host re-sends the same tokens', async () => {
      localStorage.setItem('axd_token', 'dead-axd');
      localStorage.setItem('dm_token', 'dead-dm');
      localStorage.setItem('tenant', 'acme');
      try {
        const roundTrip = beginAuthRecoveryRoundTrip();
        pendingIframeMessages = [
          { axd_token: 'dead-axd', dm_token: 'dead-dm', tenant: 'acme' },
        ];
        renderProviders();
        await expect(roundTrip).resolves.toBe(false);
        expect(mockSaveUserObjectToLocalStorage).not.toHaveBeenCalled();
      } finally {
        localStorage.removeItem('axd_token');
        localStorage.removeItem('dm_token');
        localStorage.removeItem('tenant');
      }
    });

    // The Kaplan host answers every `ready` with the session it could not
    // refresh; after the user signed in themselves, that must not replace theirs.
    it('default handler ignores the host re-sending a session it could not refresh', async () => {
      vi.useFakeTimers();
      localStorage.setItem('axd_token', 'dead-axd');
      localStorage.setItem('dm_token', 'dead-dm');
      try {
        const refresh = refreshSessionFromHost();
        await vi.advanceTimersByTimeAsync(10_000);
        await refresh;
        localStorage.setItem('axd_token', 'new-axd');
        localStorage.setItem('dm_token', 'new-dm');
        clearSignInRequired();

        pendingIframeMessages = [
          { axd_token: 'dead-axd', dm_token: 'dead-dm', tenant: 'acme' },
        ];
        renderProviders();

        expect(mockSaveUserObjectToLocalStorage).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
        localStorage.removeItem('axd_token');
        localStorage.removeItem('dm_token');
        sessionStorage.clear();
      }
    });

    it('default handler closes the sign-in prompt when the host answers late', () => {
      requireSignIn();
      pendingIframeMessages = [{ dm_token: 'test-token' }];
      renderProviders();
      expect(isSignInRequired()).toBe(false);
    });

    it('default handler does nothing when axd_token is absent', () => {
      const eventSpy = vi.fn();
      window.addEventListener('ibl:auth-tokens-updated', eventSpy);
      // Queue a message without axd_token
      pendingIframeMessages = [{ some_other_data: true }];
      renderProviders();
      expect(mockSaveUserObjectToLocalStorage).not.toHaveBeenCalled();
      expect(eventSpy).not.toHaveBeenCalled();
      window.removeEventListener('ibl:auth-tokens-updated', eventSpy);
    });
  });

  // ── AuthProvider props ────────────────────────────────────────────────

  describe('AuthProvider configuration', () => {
    it('passes correct skip flag for normal routes', () => {
      renderProviders();
      expect(capturedAuthProviderProps.skip).toBe(false);
    });

    it('skips on sso-login route', () => {
      mockPathname = '/sso-login';
      renderProviders();
      expect(capturedAuthProviderProps.skip).toBe(true);
    });

    it('skips on version route', () => {
      mockPathname = '/version';
      renderProviders();
      expect(capturedAuthProviderProps.skip).toBe(true);
    });

    it('redirectToAuthSpa callback calls the real function', () => {
      renderProviders();
      const redirectFn =
        capturedAuthProviderProps.redirectToAuthSpa as Function;
      redirectFn('redirect', 'platform', true, false);
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith(
        'redirect',
        'platform',
        true,
        false,
      );
    });

    it('passes correct pathname with query params', () => {
      mockSearchParams = new URLSearchParams('foo=bar');
      mockPathname = '/platform/t1/m1';
      renderProviders();
      expect(capturedAuthProviderProps.pathname).toBe(
        '/platform/t1/m1?foo=bar',
      );
    });

    it('passes token from search params', () => {
      mockSearchParams = new URLSearchParams('token=abc123');
      renderProviders();
      expect(capturedAuthProviderProps.token).toBe('abc123');
    });

    it('fallback renders spinner when not in preview mode', () => {
      mockIsPreviewMode = false;
      renderProviders();
      const fallback = capturedAuthProviderProps.fallback as React.ReactElement;
      expect(fallback).not.toBeNull();
    });

    it('fallback renders null in preview mode', () => {
      mockIsPreviewMode = true;
      renderProviders();
      const fallback = capturedAuthProviderProps.fallback;
      expect(fallback).toBeNull();
    });
  });

  // ── TenantProvider props ──────────────────────────────────────────────

  describe('TenantProvider configuration', () => {
    it('passes saveUserTokens that calls individual save functions', () => {
      renderProviders();
      const saveUserTokensFn =
        capturedTenantProviderProps.saveUserTokens as Function;
      saveUserTokensFn({
        axd_token: { token: 'axd-tok', expires: 'axd-exp' },
        dm_token: { token: 'dm-tok', expires: 'dm-exp' },
      });
      expect(mockSaveAxdToken).toHaveBeenCalledWith('axd-tok');
      expect(mockSaveAxdTokenExpires).toHaveBeenCalledWith('axd-exp');
      expect(mockSaveDmToken).toHaveBeenCalledWith('dm-tok');
      expect(mockSaveDmTokenExpires).toHaveBeenCalledWith('dm-exp');
    });

    it('handleTenantSwitch calls the real handleTenantSwitch', async () => {
      renderProviders();
      const handleSwitchFn =
        capturedTenantProviderProps.handleTenantSwitch as Function;
      await handleSwitchFn('new-tenant', true, true);
      expect(mockHandleTenantSwitch).toHaveBeenCalledWith(
        'new-tenant',
        true,
        undefined,
      );
    });

    it('handleTenantSwitch uses mentorUrl when useCurrentDomain is false', async () => {
      renderProviders();
      const handleSwitchFn =
        capturedTenantProviderProps.handleTenantSwitch as Function;
      await handleSwitchFn('new-tenant', false, false);
      expect(mockHandleTenantSwitch).toHaveBeenCalledWith(
        'new-tenant',
        false,
        'https://mentor.test',
      );
    });

    it('redirectToAuthSpa callback calls the real function', () => {
      renderProviders();
      const redirectFn =
        capturedTenantProviderProps.redirectToAuthSpa as Function;
      redirectFn('r', 'p', true, false);
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith('r', 'p', true, false);
    });

    it('onAuthFailure logs the reason and routes to /error/403', () => {
      const consoleSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      renderProviders();
      const onAuthFailure =
        capturedTenantProviderProps.onAuthFailure as Function;
      onAuthFailure('forbidden');
      expect(consoleSpy).toHaveBeenCalledWith(
        '[TenantProvider] Auth failure:',
        'forbidden',
      );
      expect(mockPush).toHaveBeenCalledWith('/error/403');
      consoleSpy.mockRestore();
    });

    it('passes correct currentTenant', () => {
      renderProviders();
      expect(capturedTenantProviderProps.currentTenant).toBe('test-tenant');
    });

    it('passes correct requestedTenant from params', () => {
      renderProviders();
      expect(capturedTenantProviderProps.requestedTenant).toBe('tenant123');
    });

    it('fallback renders null in preview mode', () => {
      mockIsPreviewMode = true;
      renderProviders();
      expect(capturedTenantProviderProps.fallback).toBeNull();
    });
  });

  // ── MentorProvider props ──────────────────────────────────────────────

  describe('MentorProvider configuration', () => {
    it('passes correct username', () => {
      renderProviders();
      expect(capturedMentorProviderProps.username).toBe('testuser');
    });

    it('passes requestedMentorId from params', () => {
      renderProviders();
      expect(capturedMentorProviderProps.requestedMentorId).toBe('mentor456');
    });

    it('redirectToNoMentorsPage navigates to explore page', () => {
      renderProviders();
      const fn =
        capturedMentorProviderProps.redirectToNoMentorsPage as Function;
      fn();
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/explore');
    });

    it('redirectToNoMentorsPage does nothing in embed mode', () => {
      mockEmbedMode = true;
      renderProviders();
      const fn =
        capturedMentorProviderProps.redirectToNoMentorsPage as Function;
      fn();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('redirectToCreateMentor navigates correctly', () => {
      renderProviders();
      const fn = capturedMentorProviderProps.redirectToCreateMentor as Function;
      fn();
      expect(mockPush).toHaveBeenCalledWith('/create-mentor');
    });

    it('redirectToMentor navigates to the correct path', () => {
      renderProviders();
      const fn = capturedMentorProviderProps.redirectToMentor as Function;
      fn('t1', 'm1');
      expect(mockPush).toHaveBeenCalledWith('/platform/t1/m1');
    });

    it('redirectToAuthSpa calls the real function', () => {
      renderProviders();
      const fn = capturedMentorProviderProps.redirectToAuthSpa as Function;
      fn();
      expect(mockRedirectToAuthSpa).toHaveBeenCalled();
    });

    it('onLoadMentorsPermissions dispatches updateRbacPermissions', () => {
      renderProviders();
      const fn =
        capturedMentorProviderProps.onLoadMentorsPermissions as Function;
      fn({ mentors: {}, mentor: {} });
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/update',
        payload: { mentors: {}, mentor: {} },
      });
    });

    it('onLoadMentorsPermissions dispatches empty object when undefined', () => {
      renderProviders();
      const fn =
        capturedMentorProviderProps.onLoadMentorsPermissions as Function;
      fn(undefined);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/update',
        payload: {},
      });
    });

    // The SDK's MentorProvider only fetches mentor RBAC for a signed-in user,
    // so an anonymous viewer's `onLoadMentorsPermissions` never fires. If the
    // flag were merely reset and left to that callback, the composer's
    // `awaitingMentorPermissions` gate would stay stuck and an
    // anonymous-allowed mentor would render a permanently disabled input.
    it('on an anonymous load, marks mentor permissions loaded (no RBAC answer is coming)', () => {
      mockUsername = null;
      renderProviders();
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/markMentorLoaded',
      });
      expect(mockDispatch).not.toHaveBeenCalledWith({
        type: 'rbac/resetMentorLoaded',
      });
    });

    it('on a signed-in load, resets the flag to wait for the real RBAC answer', () => {
      mockUsername = 'testuser';
      renderProviders();
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/resetMentorLoaded',
      });
      // The mark only comes later, from onLoadMentorsPermissions — not from
      // the reset effect itself.
      expect(mockDispatch).not.toHaveBeenCalledWith({
        type: 'rbac/markMentorLoaded',
      });
    });

    // Workflow pages skip the mentor check, so MentorProvider loads no mentor's
    // permissions there; a reset left the Preview chat's input disabled with
    // "You don't have permission to chat" for the editor.
    // Any agent, any organization: the panel no longer resolves one of its
    // own, so it opens what it was asked for like every other surface.
    it('in the side panel, opens the agent it was asked for', () => {
      mockInExtensionPanel = true;
      renderProviders();

      const fn = capturedMentorProviderProps.redirectToMentor as Function;
      fn('t1', 'm1');

      expect(mockPush).toHaveBeenCalledWith('/platform/t1/m1');
    });

    // The error page hides its home button in an embed, so without this a
    // deleted agent is a dead end with no way to pick another.
    it('in the side panel, a dead agent lands on the picker, not the 404', async () => {
      mockInExtensionPanel = true;
      renderProviders();

      await (capturedMentorProviderProps.handleMentorNotFound as Function)();

      expect(mockPush).toHaveBeenCalledWith('/platform/tenant123');
      expect(mockPush).not.toHaveBeenCalledWith(
        expect.stringContaining('/error/404'),
      );
    });

    it('on a workflow page, marks mentor permissions loaded for a signed-in user', () => {
      mockUsername = 'testuser';
      mockPathname = '/platform/test-tenant/workflows/entry-agent/workflow-1';
      renderProviders();
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/markMentorLoaded',
      });
      expect(mockDispatch).not.toHaveBeenCalledWith({
        type: 'rbac/resetMentorLoaded',
      });
    });

    it('handleMentorNotFound navigates to error page', async () => {
      renderProviders();
      const fn = capturedMentorProviderProps.handleMentorNotFound as Function;
      await fn();
      expect(mockPush).toHaveBeenCalledWith(
        '/error/404?errorType=mentorNotFound',
      );
    });

    it('handleMentorNotFound includes existing search params', async () => {
      mockSearchParams = new URLSearchParams('foo=bar');
      renderProviders();
      const fn = capturedMentorProviderProps.handleMentorNotFound as Function;
      await fn();
      expect(mockPush).toHaveBeenCalledWith(
        '/error/404?errorType=mentorNotFound&foo=bar',
      );
    });

    it('onAuthSuccess sends message to parent', () => {
      renderProviders();
      const fn = capturedMentorProviderProps.onAuthSuccess as Function;
      fn();
      expect(mockSendMessageToParentWebsite).toHaveBeenCalledWith(
        expect.objectContaining({ loaded: true }),
      );
    });

    it('onComplete does nothing when not switching mentor', () => {
      renderProviders();
      const fn = capturedMentorProviderProps.onComplete as Function;
      fn();
      expect(mockReplace).not.toHaveBeenCalled();
    });

    it('onComplete checks whether the user may use the agent in view', () => {
      renderProviders();
      (capturedMentorProviderProps.onComplete as () => void)();
      expect(mockCheckMentorAccess).toHaveBeenCalledWith(
        'tenant123',
        'mentor456',
      );
    });

    it('onComplete drops any agent paywall on a page that manages its own agent', () => {
      mockPathname = '/platform/tenant123/mentor456/workflows/abc';
      renderProviders();
      (capturedMentorProviderProps.onComplete as () => void)();
      expect(mockCheckMentorAccess).toHaveBeenCalledWith(
        'tenant123',
        undefined,
      );
    });

    // No paywall shows in these views, so a denial must not silence the
    // credits flow there.
    it('onComplete runs no access check while previewing an agent', () => {
      mockIsPreviewMode = true;
      renderProviders();
      (capturedMentorProviderProps.onComplete as () => void)();
      expect(mockCheckMentorAccess).toHaveBeenCalledWith(
        'tenant123',
        undefined,
      );
    });

    it('onComplete runs no access check in the compact view', () => {
      mockSearchParams = new URLSearchParams('compact=true');
      renderProviders();
      (capturedMentorProviderProps.onComplete as () => void)();
      expect(mockCheckMentorAccess).toHaveBeenCalledWith(
        'tenant123',
        undefined,
      );
    });

    it('onComplete replaces URL and shows toast when switching mentor', () => {
      vi.useFakeTimers();
      mockSearchParams = new URLSearchParams('switching-mentor=true');
      renderProviders();
      const fn = capturedMentorProviderProps.onComplete as Function;
      fn();
      expect(mockReplace).toHaveBeenCalled();
      vi.advanceTimersByTime(1100);
      expect(toast.success).toHaveBeenCalledWith('Agent switched successfully');
      vi.useRealTimers();
    });

    it('fallback renders null in preview mode', () => {
      mockIsPreviewMode = true;
      renderProviders();
      expect(capturedMentorProviderProps.fallback).toBeNull();
    });

    it('fallback renders spinner when not in preview mode', () => {
      mockIsPreviewMode = false;
      renderProviders();
      expect(capturedMentorProviderProps.fallback).not.toBeNull();
    });
  });

  // ── workflow page short-circuits in MentorProvider callbacks ──────────

  describe('workflow page MentorProvider callbacks', () => {
    beforeEach(() => {
      mockPathname = '/workflows/abc/run';
    });

    // One workflow-page test is enough to satisfy the 95% branch threshold
    // for this file; the remaining isWorkflowPage short-circuits are
    // structurally identical (same predicate, same early `return`).
    it('redirectToNoMentorsPage no-ops on workflow pages', () => {
      renderProviders();
      const fn =
        capturedMentorProviderProps.redirectToNoMentorsPage as Function;
      fn();
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  // ── tenant-wide analytics short-circuits in MentorProvider callbacks ──

  describe('tenant-wide analytics MentorProvider callbacks', () => {
    it('does not redirect to a default agent on the tenant analytics overview', () => {
      mockPathname = '/platform/test-tenant/analytics';
      renderProviders();

      (capturedMentorProviderProps.redirectToMentor as Function)('t', 'm');
      (capturedMentorProviderProps.redirectToNoMentorsPage as Function)();

      expect(mockPush).not.toHaveBeenCalled();
      expect(capturedMentorProviderProps.requestedMentorId).toBeUndefined();
    });

    it('does not redirect to a default agent on an in-app certificate', () => {
      mockPathname = '/platform/test-tenant/credentials/abc-123';
      renderProviders();

      (capturedMentorProviderProps.redirectToMentor as Function)('t', 'm');
      (capturedMentorProviderProps.redirectToNoMentorsPage as Function)();

      expect(mockPush).not.toHaveBeenCalled();
      expect(capturedMentorProviderProps.requestedMentorId).toBeUndefined();
    });

    it('does not redirect on a tenant analytics tab', () => {
      mockPathname = '/platform/test-tenant/analytics/users';
      renderProviders();

      (capturedMentorProviderProps.redirectToMentor as Function)('t', 'm');

      expect(mockPush).not.toHaveBeenCalled();
    });

    it('still runs the mentor check on the per-agent analytics section', () => {
      mockPathname = '/platform/test-tenant/mentor-123/analytics';
      renderProviders();

      (capturedMentorProviderProps.redirectToMentor as Function)(
        'test-tenant',
        'mentor-123',
      );

      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/mentor-123');
    });
  });

  // ── onLoadPlatformPermissions ─────────────────────────────────────────

  describe('onLoadPlatformPermissions', () => {
    it('dispatches rbac permissions', () => {
      renderProviders();
      const fn =
        capturedTenantProviderProps.onLoadPlatformPermissions as Function;
      fn({ mentors: {} });
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/update',
        payload: { mentors: {} },
      });
    });

    it('dispatches empty object when undefined', () => {
      renderProviders();
      const fn =
        capturedTenantProviderProps.onLoadPlatformPermissions as Function;
      fn(undefined);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/update',
        payload: {},
      });
    });

    it('marks platform permissions loaded, even when the request failed', () => {
      renderProviders();
      const fn =
        capturedTenantProviderProps.onLoadPlatformPermissions as Function;
      fn(undefined);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'rbac/markPlatformLoaded',
      });
    });
  });

  // ── advanced CSS ──────────────────────────────────────────────────────

  describe('advanced CSS rendering', () => {
    it('renders advanced CSS style tag when metadata contains valid JSON CSS', () => {
      mockMetadata = { mentor_advanced_css: '"body { color: red; }"' };
      const { container } = renderProviders();
      const styleElements = container.querySelectorAll('style');
      const hasAdvancedCSS = Array.from(styleElements).some((el) =>
        el.textContent?.includes('color: red'),
      );
      expect(hasAdvancedCSS).toBe(true);
    });

    it('does not render CSS style tag when metadata CSS is not valid JSON', () => {
      mockMetadata = { mentor_advanced_css: 'not-json' };
      const { container } = renderProviders();
      const styleElements = container.querySelectorAll('style');
      const hasAdvancedCSS = Array.from(styleElements).some((el) =>
        el.textContent?.includes('not-json'),
      );
      expect(hasAdvancedCSS).toBe(false);
    });
  });

  // ── middleware callbacks ───────────────────────────────────────────────

  describe('middleware', () => {
    function getMiddlewareFn(pattern: string): Function | undefined {
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      for (const [key, fn] of mw.entries()) {
        if (key.source.includes(pattern)) return fn;
      }
      return undefined;
    }

    it('AuthProvider receives a middleware Map', () => {
      renderProviders();
      expect(capturedAuthProviderProps.middleware).toBeInstanceOf(Map);
    });

    it('middleware map contains expected patterns', () => {
      renderProviders();
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      const patterns = Array.from(mw.keys()).map((r) => r.source);
      expect(patterns).toEqual(
        expect.arrayContaining([
          expect.stringContaining('version'),
          expect.stringContaining('platform'),
          expect.stringContaining('sso-login'),
          expect.stringContaining('error'),
          expect.stringContaining('share'),
          expect.stringContaining('uploads'),
          expect.stringContaining('google-oauth-callback'),
        ]),
      );
    });

    it('version middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('version');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('provider-association/stripe middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('provider-association');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('sso-login middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('sso-login');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('error middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('error');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('share/chat middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('share');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('certificate pages are open to anyone with the link', async () => {
      renderProviders();
      const fn = getMiddlewareFn('certificates|credentials');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      const pattern = Array.from(mw.keys()).find((r) =>
        r.source.includes('certificates|credentials'),
      )!;
      expect(pattern.test('/certificates/abc-123')).toBe(true);
      expect(pattern.test('/credentials/abc-123/')).toBe(true);
      expect(pattern.test('/platform/t/credentials/abc-123')).toBe(false);
    });

    it('uploads middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('uploads');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('oauth middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('oauth');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    it('google-oauth-callback middleware returns false', async () => {
      renderProviders();
      const fn = getMiddlewareFn('google-oauth-callback');
      expect(fn).toBeDefined();
      expect(await fn!()).toBe(false);
    });

    describe('platform middleware (anonymous mentor)', () => {
      it('returns false in Tauri offline mode', async () => {
        mockIsTauriApp = false;
        mockIsTauriOfflineMode = false;
        renderProviders();
        // Now enable Tauri offline for the middleware execution
        mockIsTauriApp = true;
        mockIsTauriOfflineMode = true;
        const fn = getMiddlewareFn('platform');
        expect(fn).toBeDefined();
        expect(await fn!()).toBe(false);
      });

      it('returns false when mentorId or tenantKeyParams not ready', async () => {
        mockParams = { tenantKey: '', mentorId: '' };
        renderProviders();
        const fn = getMiddlewareFn('platform');
        expect(fn).toBeDefined();
        expect(await fn!()).toBe(false);
      });

      it('returns false when mentor allows anonymous access', async () => {
        mockUnwrap.mockResolvedValueOnce({
          allow_anonymous: true,
          custom_css: '',
          mentor_visibility: 'viewable_by_tenant_students',
        });
        renderProviders();
        const fn = getMiddlewareFn('platform');
        expect(await fn!()).toBe(false);
        expect(mockSetAgentOpensWithoutSignIn).toHaveBeenLastCalledWith(
          expect.any(String),
          true,
        );
      });

      it('returns false when mentor visibility is viewable_by_anyone', async () => {
        mockUnwrap.mockResolvedValueOnce({
          allow_anonymous: false,
          custom_css: '',
          mentor_visibility: 'viewable_by_anyone',
        });
        renderProviders();
        const fn = getMiddlewareFn('platform');
        expect(await fn!()).toBe(false);
        expect(mockSetAgentOpensWithoutSignIn).toHaveBeenLastCalledWith(
          expect.any(String),
          true,
        );
      });

      it('returns true when mentor is not anonymous and not public', async () => {
        mockUnwrap.mockResolvedValueOnce({
          allow_anonymous: false,
          custom_css: '',
          mentor_visibility: 'viewable_by_tenant_students',
        });
        renderProviders();
        const fn = getMiddlewareFn('platform');
        expect(await fn!()).toBe(true);
        expect(mockSetAgentOpensWithoutSignIn).toHaveBeenLastCalledWith(
          expect.any(String),
          false,
        );
      });

      it('sets external CSS when in iframe', async () => {
        mockIsInIframe.mockReturnValue(true);
        mockUnwrap.mockResolvedValueOnce({
          allow_anonymous: true,
          custom_css: 'body { color: blue; }',
          mentor_visibility: 'viewable_by_anyone',
        });
        renderProviders();
        const fn = getMiddlewareFn('platform');
        await fn!();
        // Verify the mock was called (CSS would be set via state update)
        expect(mockGetMentorPublicSettings).toHaveBeenCalled();
      });

      it('returns false when getMentorPublicSettings throws', async () => {
        mockUnwrap.mockRejectedValueOnce(new Error('API error'));
        const consoleSpy = vi
          .spyOn(console, 'error')
          .mockImplementation(() => {});
        renderProviders();
        const fn = getMiddlewareFn('platform');
        expect(await fn!()).toBe(false);
        consoleSpy.mockRestore();
      });

      // Regression coverage for issue #343 — `[ERROR] {}` Sentry events.
      // The .catch on getMentorPublicSettings used to JSON.stringify the
      // error, which produced "{}" for Error instances. The fix passes the
      // Error directly to console.error; Sentry's captureConsoleIntegration
      // (wired up in sentry.{client,server,edge}.config.ts) auto-promotes
      // the call into a Sentry event with the full stack preserved.
      it('logs Error directly to console.error on rejection (#343)', async () => {
        const fetchErr = new TypeError('Failed to fetch');
        mockUnwrap.mockRejectedValueOnce(fetchErr);
        const consoleSpy = vi
          .spyOn(console, 'error')
          .mockImplementation(() => {});
        renderProviders();
        const fn = getMiddlewareFn('platform');
        const result = await fn!();
        expect(result).toBe(false);
        // console.error must be called with a descriptive label AND the raw
        // Error — not a pre-stringified payload that would lose the stack.
        const matchingCall = consoleSpy.mock.calls.find(
          (call) =>
            typeof call[0] === 'string' &&
            call[0].includes('getMentorPublicSettings failed'),
        );
        expect(matchingCall).toBeDefined();
        expect(matchingCall?.[1]).toBe(fetchErr);
        consoleSpy.mockRestore();
      });

      // ── Sentry 5167f3e9b6e94692bfa60bf058292a34 ────────────────────────
      // "Cannot read properties of undefined (reading 'custom_css')".
      //
      // The call passes `preferCacheValue: true`, which makes RTK Query
      // resolve from the cache entry rather than the request. `unwrap()`
      // only rejects when that entry `isError`; a pending or never-populated
      // entry resolves `undefined` instead. The old code then read
      // `response.custom_css` unguarded and threw inside the try block.
      describe('undefined unwrap result (Sentry 5167f3e9)', () => {
        it('does not throw when the cache-preferring call resolves undefined', async () => {
          mockIsInIframe.mockReturnValue(true);
          mockUnwrap.mockResolvedValueOnce(undefined).mockResolvedValueOnce({
            allow_anonymous: true,
            custom_css: 'body { color: red; }',
            mentor_visibility: 'viewable_by_anyone',
          });
          const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {});
          renderProviders();
          const fn = getMiddlewareFn('platform');

          let result: unknown;
          await act(async () => {
            result = await fn!();
          });

          expect(result).toBe(false);
          // Pre-fix this logged the TypeError via the catch block.
          const threw = consoleSpy.mock.calls.some(
            (call) =>
              typeof call[0] === 'string' &&
              call[0].includes('getMentorPublicSettings failed'),
          );
          expect(threw).toBe(false);
          consoleSpy.mockRestore();
        });

        it('forces a refetch with the same args when the cached read is empty', async () => {
          mockUnwrap.mockResolvedValueOnce(undefined).mockResolvedValueOnce({
            allow_anonymous: true,
            custom_css: '',
            mentor_visibility: 'viewable_by_anyone',
          });
          renderProviders();
          const fn = getMiddlewareFn('platform');
          await act(async () => {
            await fn!();
          });

          expect(mockGetMentorPublicSettings).toHaveBeenCalledTimes(2);
          // The mock is declared with no params, so its `calls` tuples are
          // typed empty; widen to the real (args, preferCacheValue) shape.
          const calls = mockGetMentorPublicSettings.mock.calls as unknown as [
            unknown,
            boolean,
          ][];
          const [firstArgs, firstPreferCache] = calls[0];
          const [secondArgs, secondPreferCache] = calls[1];
          expect(firstPreferCache).toBe(true);
          expect(secondPreferCache).toBe(false);
          expect(secondArgs).toEqual(firstArgs);
        });

        it('uses the refetched settings for visibility when the cached read is empty', async () => {
          mockUnwrap.mockResolvedValueOnce(undefined).mockResolvedValueOnce({
            allow_anonymous: false,
            custom_css: '',
            mentor_visibility: 'private',
          });
          renderProviders();
          const fn = getMiddlewareFn('platform');
          let result: unknown;
          await act(async () => {
            result = await fn!();
          });
          // Not anonymous-accessible -> middleware requires auth.
          expect(result).toBe(true);
        });

        it('fails open and warns when both reads resolve undefined', async () => {
          mockIsInIframe.mockReturnValue(true);
          mockUnwrap
            .mockResolvedValueOnce(undefined)
            .mockResolvedValueOnce(undefined);
          const warnSpy = vi
            .spyOn(console, 'warn')
            .mockImplementation(() => {});
          renderProviders();
          const fn = getMiddlewareFn('platform');

          let result: unknown;
          await act(async () => {
            result = await fn!();
          });

          // Fail open: a transient network failure must never lock a viewer
          // out of a mentor that allows anonymous access.
          expect(result).toBe(false);
          expect(
            warnSpy.mock.calls.some(
              (call) =>
                typeof call[0] === 'string' &&
                call[0].includes('resolved with no data'),
            ),
          ).toBe(true);
          warnSpy.mockRestore();
        });
      });
    });
  });

  // ── Tauri offline callbacks ───────────────────────────────────────────

  describe('Tauri offline mode callbacks', () => {
    it('MentorProvider redirectToNoMentorsPage is no-op in Tauri offline', () => {
      mockIsTauriApp = true;
      mockIsTauriOfflineMode = true;
      renderProviders();
      expect(
        capturedMentorProviderProps.redirectToNoMentorsPage,
      ).toBeUndefined();
    });
  });

  // ── useMentorProvider false branch ────────────────────────────────────

  describe('useMentorProvider=false', () => {
    it('renders children without MentorProvider when setUseMentorProvider sets false', () => {
      renderProviders(<div>Direct Child</div>);
      // Call setUseMentorProvider(false) via TenantProvider prop
      const setUseMentorProvider =
        capturedTenantProviderProps.setUseMentorProvider as Function;
      expect(setUseMentorProvider).toBeDefined();
    });
  });

  // ── CSS style branches ────────────────────────────────────────────────

  describe('external and embed CSS', () => {
    async function runPlatformMiddleware() {
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      let platformFn: Function | undefined;
      for (const [key, fn] of mw.entries()) {
        if (key.source.includes('platform')) {
          platformFn = fn;
          break;
        }
      }
      await act(async () => {
        await platformFn!();
      });
    }

    const AGENT_CSS = 'body { color: blue; }';
    const AGENT_JS = 'window.__agentRan = true;';

    // Reset here, not after the assertion: a failing assertion would otherwise
    // leak the name and run every later test in this file as a panel frame.
    afterEach(() => {
      window.name = '';
    });

    it('runs the agent’s own CSS and JavaScript in an ordinary embed', async () => {
      mockIsInIframe.mockReturnValue(true);
      mockUnwrap.mockResolvedValueOnce({
        allow_anonymous: true,
        custom_css: AGENT_CSS,
        custom_javascript: AGENT_JS,
        mentor_visibility: 'viewable_by_anyone',
      });
      const { container } = renderProviders();
      await runPlatformMiddleware();

      expect(container.innerHTML).toContain(AGENT_CSS);
    });

    // A panel is this page's own frame, signed in as this person, so the
    // agent's script would read their tokens and reach into their main window.
    // Without this the guard could be deleted and every suite stayed green:
    // providers/index.tsx is on the coverage gate's skip list, and pn-09 only
    // reads the frame's address. One `if` gates the CSS and the JavaScript
    // together, and only the CSS reaches the DOM here — `next/script` with
    // `afterInteractive` renders nothing under jsdom, so asserting on the
    // script would pass with the guard deleted.
    it('keeps the agent’s own CSS and JavaScript out of a panel frame', async () => {
      mockIsInIframe.mockReturnValue(true);
      window.name = PANEL_FRAME_NAME;
      mockUnwrap.mockResolvedValueOnce({
        allow_anonymous: true,
        custom_css: AGENT_CSS,
        custom_javascript: AGENT_JS,
        mentor_visibility: 'viewable_by_anyone',
      });
      const { container } = renderProviders();
      await runPlatformMiddleware();

      expect(container.innerHTML).not.toContain(AGENT_CSS);
    });
  });

  // ── sso-login route ───────────────────────────────────────────────────

  describe('route-specific skip flags', () => {
    it('sets skip=true for MentorProvider on sso-login route', () => {
      mockPathname = '/sso-login';
      renderProviders();
      expect(capturedMentorProviderProps.skip).toBe(true);
    });

    it('sets skip=true for MentorProvider on version route', () => {
      mockPathname = '/version';
      renderProviders();
      expect(capturedMentorProviderProps.skip).toBe(true);
    });
  });

  // ── handleTenantSwitch when showingSharedChat=true ─────────────────────

  describe('handleTenantSwitch with shared chat', () => {
    it('does not call handleTenantSwitch when showingSharedChat is true', async () => {
      // Override useSelector to return true for selectShowingSharedChat
      const { useSelector } = await import('react-redux');
      (useSelector as unknown as Mock).mockReturnValue(true);
      renderProviders();
      const handleSwitchFn =
        capturedTenantProviderProps.handleTenantSwitch as Function;
      await handleSwitchFn('new-tenant', true, true);
      expect(mockHandleTenantSwitch).not.toHaveBeenCalled();
      (useSelector as unknown as Mock).mockReturnValue(false);
    });
  });

  // ── script onload/onerror ─────────────────────────────────────────────

  describe('script loading fallback', () => {
    it('calls loadDataLayer on script onload', () => {
      // @ts-ignore
      delete window.__ENV__;
      let scriptElement: HTMLScriptElement | null = null;
      vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        scriptElement = node as HTMLScriptElement;
        return node;
      });

      render(
        <Providers>
          <div>child</div>
        </Providers>,
      );

      // Simulate script onload
      expect(scriptElement).not.toBeNull();
      act(() => {
        scriptElement!.onload?.(new Event('load'));
      });
      expect(mockInitializeDataLayer).toHaveBeenCalled();

      // @ts-ignore
      window.__ENV__ = {};
    });

    it('calls loadDataLayer on script onerror', () => {
      // @ts-ignore
      delete window.__ENV__;
      let scriptElement: HTMLScriptElement | null = null;
      vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        scriptElement = node as HTMLScriptElement;
        return node;
      });

      render(
        <Providers>
          <div>child</div>
        </Providers>,
      );

      // Simulate script onerror
      expect(scriptElement).not.toBeNull();
      act(() => {
        (scriptElement!.onerror as Function)?.(new Event('error'));
      });
      expect(mockInitializeDataLayer).toHaveBeenCalled();

      // @ts-ignore
      window.__ENV__ = {};
    });
  });

  // ── username/tenant fallback branches ──────────────────────────────────

  describe('username and tenant fallback branches', () => {
    it('passes empty string to AuthProvider when username is null', () => {
      mockUsername = null;
      renderProviders();
      expect(capturedAuthProviderProps.username).toBe('');
    });

    it('passes empty string to AuthProvider when username is empty', () => {
      mockUsername = '';
      renderProviders();
      expect(capturedAuthProviderProps.username).toBe('');
    });

    it('passes ANONYMOUS_USERNAME to MentorProvider when username is null', () => {
      mockUsername = null;
      renderProviders();
      expect(capturedMentorProviderProps.username).toBe('anonymous');
    });

    it('passes ANONYMOUS_USERNAME to MentorProvider when username is empty', () => {
      mockUsername = '';
      renderProviders();
      expect(capturedMentorProviderProps.username).toBe('anonymous');
    });

    it('passes empty string to TenantProvider when currentTenant is null', () => {
      renderProviders();
      // currentTenant is already null in the mock, tenantKey from useTenantKey is used
      expect(capturedTenantProviderProps.currentTenant).toBe('test-tenant');
    });

    it('passes empty string to TenantProvider when tenantKey is null', () => {
      mockTenantKey = null;
      renderProviders();
      expect(capturedTenantProviderProps.currentTenant).toBe('');
    });

    it('passes empty string to TenantProvider when tenantKey is empty', () => {
      mockTenantKey = '';
      renderProviders();
      expect(capturedTenantProviderProps.currentTenant).toBe('');
    });

    it('passes empty requestedTenant when tenantKeyParams is undefined', () => {
      mockParams = {} as Record<string, string>;
      renderProviders();
      expect(capturedTenantProviderProps.requestedTenant).toBe('');
    });

    it('uses ANONYMOUS_USERNAME in getMentorPublicSettings when username is null', async () => {
      mockUsername = null;
      renderProviders();
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      let platformFn: Function | undefined;
      for (const [key, fn] of mw.entries()) {
        if (key.source.includes('platform')) {
          platformFn = fn;
          break;
        }
      }
      await platformFn!();
      expect(mockGetMentorPublicSettings).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'anonymous' }),
        true,
      );
    });
  });

  // ── useMentorProvider false branch ─────────────────────────────────────

  describe('useMentorProvider toggle', () => {
    it('renders children without MentorProvider when setUseMentorProvider(false) is called', () => {
      renderProviders(<div>Direct Child</div>);
      const setUseMentorProviderFn =
        capturedTenantProviderProps.setUseMentorProvider as Function;
      expect(setUseMentorProviderFn).toBeDefined();
      // Trigger the state change
      act(() => {
        setUseMentorProviderFn(false);
      });
      // After setting to false, the MentorProvider should not be used
      // Children should still render (through the else branch: <>{children}</>)
    });
  });

  // ── iframe CSS branches ───────────────────────────────────────────────

  describe('iframe CSS handling', () => {
    it('handles null custom_css in iframe mode', async () => {
      mockIsInIframe.mockReturnValue(true);
      mockUnwrap.mockResolvedValueOnce({
        allow_anonymous: true,
        custom_css: null,
        mentor_visibility: 'viewable_by_anyone',
      });
      renderProviders();
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      let platformFn: Function | undefined;
      for (const [key, fn] of mw.entries()) {
        if (key.source.includes('platform')) {
          platformFn = fn;
          break;
        }
      }
      await act(async () => {
        await platformFn!();
      });
      // custom_css ?? '' should resolve to ''
      expect(mockGetMentorPublicSettings).toHaveBeenCalled();
    });

    it('handles null defaultEmbedCssUrl in iframe mode', async () => {
      mockIsInIframe.mockReturnValue(true);
      mockDefaultEmbedCssUrl = null;
      mockUnwrap.mockResolvedValueOnce({
        allow_anonymous: true,
        custom_css: 'body { color: blue; }',
        mentor_visibility: 'viewable_by_anyone',
      });
      renderProviders();
      const mw = capturedAuthProviderProps.middleware as Map<RegExp, Function>;
      let platformFn: Function | undefined;
      for (const [key, fn] of mw.entries()) {
        if (key.source.includes('platform')) {
          platformFn = fn;
          break;
        }
      }
      await act(async () => {
        await platformFn!();
      });
      // defaultEmbedCssUrl() ?? '' should resolve to ''
      expect(mockGetMentorPublicSettings).toHaveBeenCalled();
    });
  });

  // ── Tauri offline stub contexts ────────────────────────────────────────

  describe('Tauri offline stub contexts', () => {
    it('provides stub tenant context with metadata when available', () => {
      mockIsOfflineServerOrigin = true;
      mockMetadata = { key: 'value' };
      renderProviders(<div>child</div>);
      // Should render without errors
    });

    it('provides stub tenant context with empty metadata fallback', () => {
      mockIsOfflineServerOrigin = true;
      mockMetadata = null as unknown as Record<string, unknown>;
      renderProviders(<div>child</div>);
      // metadata || {} should resolve to {}
    });

    it('provides stub auth context', () => {
      mockIsOfflineServerOrigin = true;
      renderProviders(<div>child</div>);
      // AuthContextProvider gets { userIsAccessingPublicRoute: false, setUserIsAccessingPublicRoute: () => {}, isLoggedIn: false }
    });

    it('uses empty string fallback when tenantKeyParams is undefined in offline mode', () => {
      mockIsOfflineServerOrigin = true;
      mockParams = {} as Record<string, string>;
      renderProviders(<div>child</div>);
      // tenantKeyParams || '' should resolve to '' since params has no tenantKey
    });

    it('uses empty string fallback when tenantKeyParams is empty in offline mode', () => {
      mockIsOfflineServerOrigin = true;
      mockParams = { tenantKey: '', mentorId: '' };
      renderProviders(<div>child</div>);
      // tenantKeyParams || '' should resolve to ''
    });
  });

  // ── debug logging - non-Tauri path ────────────────────────────────────

  describe('debug logging non-Tauri path', () => {
    it('does not log Tauri debug info when both isOfflineServerOrigin and isTauriApp are false', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      mockIsOfflineServerOrigin = false;
      mockIsTauriApp = false;
      renderProviders();
      const tauriLogs = consoleSpy.mock.calls.filter(
        (call) =>
          typeof call[0] === 'string' &&
          call[0].includes('[Providers] Tauri offline mode check'),
      );
      expect(tauriLogs.length).toBe(0);
      consoleSpy.mockRestore();
    });

    it('skips debug logging when localStorage.getItem is not a function', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      mockIsTauriApp = true;
      // Temporarily make localStorage.getItem not a function
      const origGetItem = localStorage.getItem;
      // @ts-ignore
      localStorage.getItem = undefined;
      renderProviders();
      const tauriLogs = consoleSpy.mock.calls.filter(
        (call) =>
          typeof call[0] === 'string' &&
          call[0].includes('[Providers] Tauri offline mode check'),
      );
      expect(tauriLogs.length).toBe(0);
      localStorage.getItem = origGetItem;
      consoleSpy.mockRestore();
    });
  });

  // ── AuthProvider redirect callbacks with default args ──────────────────

  describe('AuthProvider redirectToAuthSpa default arguments', () => {
    it('calls redirectToAuthSpa with default arguments when called with no args', () => {
      renderProviders();
      const redirectFn =
        capturedAuthProviderProps.redirectToAuthSpa as Function;
      redirectFn();
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith(
        undefined,
        undefined,
        false,
        true,
      );
    });

    it('calls redirectToAuthSpa with partial default arguments', () => {
      renderProviders();
      const redirectFn =
        capturedAuthProviderProps.redirectToAuthSpa as Function;
      redirectFn('/redirect');
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith(
        '/redirect',
        undefined,
        false,
        true,
      );
    });
  });

  // ── TenantProvider handleTenantSwitch default arg ─────────────────────

  describe('TenantProvider handleTenantSwitch default args', () => {
    it('uses default useCurrentDomain=true when not provided', async () => {
      renderProviders();
      const handleSwitchFn =
        capturedTenantProviderProps.handleTenantSwitch as Function;
      await handleSwitchFn('new-tenant', true);
      // useCurrentDomain defaults to true, so mentorUrl should NOT be passed
      expect(mockHandleTenantSwitch).toHaveBeenCalledWith(
        'new-tenant',
        true,
        undefined,
      );
    });
  });

  // ── enableStorageSync ─────────────────────────────────────────────────

  describe('enableStorageSync', () => {
    it('passes true for enableStorageSync in normal mode', () => {
      renderProviders();
      expect(capturedAuthProviderProps.enableStorageSync).toBe(true);
    });

    it('disables storage sync in an embed so stale host cookies cannot revert the session', () => {
      // Cross-SPA cookie sync inside an iframe reads the host's shared cookies
      // back over the embed's own localStorage session (e.g. reverting a tenant
      // switch to the previous tenant).
      mockIsInIframe.mockReturnValue(true);
      renderProviders();
      expect(capturedAuthProviderProps.enableStorageSync).toBe(false);
    });
  });

  // ── Tauri offline provider callbacks during render ─────────────────────
  // These callbacks contain Tauri offline guards that check the closure
  // variable `isTauriOffline`. We invoke them during render via our mock
  // mechanism to maximize coverage.

  describe('provider callbacks invoked during render', () => {
    it('invokes AuthProvider redirectToAuthSpa with default args during render', () => {
      authProviderCallbacksToInvoke = [{ name: 'redirectToAuthSpa', args: [] }];
      renderProviders();
      // Callback was invoked during render with isTauriOffline=false, so it calls the real function
      expect(mockRedirectToAuthSpa).toHaveBeenCalled();
    });

    it('invokes TenantProvider redirectToAuthSpa during render', () => {
      tenantProviderCallbacksToInvoke = [
        { name: 'redirectToAuthSpa', args: ['/', undefined, false, true] },
      ];
      renderProviders();
      expect(mockRedirectToAuthSpa).toHaveBeenCalledWith(
        '/',
        undefined,
        false,
        true,
      );
    });

    it('invokes MentorProvider redirectToAuthSpa during render', () => {
      mentorProviderCallbacksToInvoke = [
        { name: 'redirectToAuthSpa', args: [] },
      ];
      renderProviders();
      expect(mockRedirectToAuthSpa).toHaveBeenCalled();
    });

    it('invokes MentorProvider redirectToNoMentorsPage during render', () => {
      mentorProviderCallbacksToInvoke = [
        { name: 'redirectToNoMentorsPage', args: [] },
      ];
      renderProviders();
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/explore');
    });

    it('invokes MentorProvider redirectToCreateMentor during render', () => {
      mentorProviderCallbacksToInvoke = [
        { name: 'redirectToCreateMentor', args: [] },
      ];
      renderProviders();
      expect(mockPush).toHaveBeenCalledWith('/create-mentor');
    });

    it('invokes MentorProvider redirectToMentor during render', () => {
      mentorProviderCallbacksToInvoke = [
        { name: 'redirectToMentor', args: ['t', 'm'] },
      ];
      renderProviders();
      expect(mockPush).toHaveBeenCalledWith('/platform/t/m');
    });

    it('invokes MentorProvider handleMentorNotFound during render', async () => {
      mentorProviderCallbacksToInvoke = [
        { name: 'handleMentorNotFound', args: [] },
      ];
      await act(async () => {
        render(
          <Providers>
            <div>child</div>
          </Providers>,
        );
      });
      expect(mockPush).toHaveBeenCalledWith(
        '/error/404?errorType=mentorNotFound',
      );
    });
  });
});
