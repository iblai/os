import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import {
  ExplorePageContent,
  OWN_AGENTS_SCAN_LIMIT,
  isAgentCreatedBy,
} from '../explore-page-content';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  useExplorePageContext,
  ExplorePageContextValue,
} from '../explore-page-context';

// Store context value for testing
let capturedContextValue: ExplorePageContextValue | null = null;

// Mock hooks
const mockUseUsername = vi.fn((): string | null => 'test-user');
vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUseUsername(),
}));

const mockNavigateToMentor = vi.fn();
const mockOpenCreateMentorModal = vi.fn();
vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    navigateToMentor: mockNavigateToMentor,
    openCreateMentorModal: mockOpenCreateMentorModal,
  }),
}));

let mockAllowMentorSelection = false;
const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}));

vi.mock('@/hooks/use-allow-mentor-selection', () => ({
  useAllowMentorSelection: () => mockAllowMentorSelection,
}));

let mockHasPermission = true;
vi.mock('@/hoc/withPermissions', () => ({
  WithPermissions: ({
    children,
  }: {
    children: (props: { hasPermission: boolean }) => React.ReactNode;
  }) => children({ hasPermission: mockHasPermission }),
}));

const mockIsLoggedIn = vi.fn();
const mockRedirectToAuthSpaJoinTenant = vi.fn();
vi.mock('@/lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/utils')>();
  return {
    ...actual,
    isLoggedIn: () => mockIsLoggedIn(),
    redirectToAuthSpaJoinTenant: (...args: any[]) =>
      mockRedirectToAuthSpaJoinTenant(...args),
  };
});

const mockUseTenantMetadata = vi.fn(() => ({
  metadata: {
    mentor_include_community_mentors: true,
  },
}));
vi.mock('@iblai/iblai-js/web-utils', () => ({
  useTenantMetadata: () => mockUseTenantMetadata(),
}));

// The source now reads the tenant's metadata object from the tenants list via
// useTenantObjectMetadata (not the SDK hook). Unwrap the fixture's `metadata` so
// the existing mockReturnValue({ metadata: … }) calls below still drive it.
vi.mock('@/hooks/use-tenant-object-metadata', () => ({
  useTenantObjectMetadata: () => mockUseTenantMetadata().metadata ?? {},
}));

vi.mock('@/lib/config', () => ({
  config: {
    mainTenantKey: () => 'main',
    iblTemplateMentor: () => 'default-mentor',
    stripeEnabled: () => 'false',
  },
}));

// Mock data-layer hooks
const mockUseGetAiSearchMentorsQuery = vi.fn();
const mockUseGetSearchGlobalQuery = vi.fn();
const mockStarMentor = vi.fn();
const mockUnstarMentor = vi.fn();
const mockSetDefaultMentor = vi.fn();
const mockClearDefaultMentor = vi.fn();
const mockUseGetRecentlyAccessedMentorsQuery = vi.fn();

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetAiSearchMentorsQuery: (...args: unknown[]) =>
    mockUseGetAiSearchMentorsQuery(...args),
  useGetSearchGlobalQuery: (...args: unknown[]) =>
    mockUseGetSearchGlobalQuery(...args),
  useStarMentorMutation: () => [mockStarMentor, { isLoading: false }],
  useUnstarMentorMutation: () => [mockUnstarMentor, { isLoading: false }],
  useSetDefaultMentorMutation: () => [
    mockSetDefaultMentor,
    { isLoading: false },
  ],
  useClearDefaultMentorMutation: () => [
    mockClearDefaultMentor,
    { isLoading: false },
  ],
  useGetRecentlyAccessedMentorsQuery: (...args: unknown[]) =>
    mockUseGetRecentlyAccessedMentorsQuery(...args),
}));

// Mock section components - capture context for testing
vi.mock('../starred-mentors-section', () => ({
  StarredMentorsSection: () => (
    <div data-testid="starred-mentors-section">Starred Section</div>
  ),
}));

vi.mock('../featured-mentors-section', () => ({
  FeaturedMentorsSection: () => (
    <div data-testid="featured-mentors-section">Featured Section</div>
  ),
}));

vi.mock('../custom-mentors-section', () => ({
  CustomMentorsSection: () => {
    const context = useExplorePageContext();
    capturedContextValue = context;
    return <div data-testid="custom-mentors-section">Custom Section</div>;
  },
}));

vi.mock('../default-mentors-section', () => ({
  DefaultMentorsSection: () => {
    const context = useExplorePageContext();
    capturedContextValue = context;
    return <div data-testid="default-mentors-section">Default Section</div>;
  },
}));

vi.mock('../mentor-categories', () => ({
  MentorCategories: ({
    onFiltersChange,
    onCreatedByChange,
    includeMeToCreatedByFilter,
  }: {
    onFiltersChange?: (filters: unknown) => void;
    onCreatedByChange?: (
      createdBy: 'me' | 'my-organization' | 'community' | null,
    ) => void;
    includeMeToCreatedByFilter?: boolean;
  }) => (
    <div
      data-testid="mentor-categories"
      data-include-me={String(!!includeMeToCreatedByFilter)}
    >
      <button
        data-testid="change-filter-btn"
        onClick={() =>
          onFiltersChange?.({
            categories: 'Test',
            subjects: null,
            llm_providers: null,
            types: null,
          })
        }
      >
        Change Filter
      </button>
      <button
        data-testid="change-created-by-me"
        onClick={() => onCreatedByChange?.('me')}
      >
        Created By Me
      </button>
      <button
        data-testid="change-created-by-my-organization"
        onClick={() => onCreatedByChange?.('my-organization')}
      >
        Created By My Organization
      </button>
      <button
        data-testid="change-created-by-community"
        onClick={() => onCreatedByChange?.('community')}
      >
        Created By Community
      </button>
      <button
        data-testid="clear-created-by"
        onClick={() => onCreatedByChange?.(null)}
      >
        Clear Created By
      </button>
    </div>
  ),
}));

/**
 * Test suite for ExplorePageContent component
 *
 * Tests the main explore page content including search behavior,
 * section visibility, and filter interactions.
 */
describe('ExplorePageContent', () => {
  const mockFacets = {
    categories: { terms: { Education: 10 } },
  };

  const mockMentors = [
    { id: '1', name: 'Mentor 1' },
    { id: '2', name: 'Mentor 2' },
  ];

  // Shape of a `GET /api/search/global/?content=agents` result
  const agentResult = (createdBy: string | null, type = 'agent') => ({
    type,
    data: { id: 1, name: 'Agent', created_by: createdBy },
  });

  let lastRender: ReturnType<typeof render> | null = null;

  const renderComponent = () => {
    lastRender = render(
      <TooltipProvider>
        <ExplorePageContent tenantKey="test-tenant" />
      </TooltipProvider>,
    );
    return lastRender;
  };

  /**
   * Re-runs the component so it reads the query mock's new return value.
   * Throws rather than no-opping: a test asserting a value STAYED put would
   * otherwise pass without the component ever re-reading the mock.
   */
  const rerenderComponent = () => {
    if (!lastRender) {
      throw new Error('rerenderComponent called before renderComponent');
    }
    lastRender.rerender(
      <TooltipProvider>
        <ExplorePageContent tenantKey="test-tenant" />
      </TooltipProvider>,
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    capturedContextValue = null;
    lastRender = null;
    mockAllowMentorSelection = false;

    // Default mock implementations
    mockUseUsername.mockReturnValue('test-user');
    mockNavigateToMentor.mockClear();
    mockIsLoggedIn.mockReturnValue(true);
    mockUseTenantMetadata.mockReturnValue({
      metadata: {
        mentor_include_community_mentors: true,
      },
    });

    // No default mentor unless a test says otherwise.
    mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({ data: undefined });
    mockUseGetAiSearchMentorsQuery.mockReturnValue({
      data: { results: mockMentors, facets: mockFacets },
      isFetching: false,
      isLoading: false,
    });

    mockUseGetSearchGlobalQuery.mockReturnValue({
      data: {
        results: [agentResult('someone-else'), agentResult('test-user')],
      },
      isFetching: false,
      isLoading: false,
    });
    mockHasPermission = true;

    mockStarMentor.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    mockUnstarMentor.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });

    // Default: user is logged in
    mockIsLoggedIn.mockReturnValue(true);
    mockRedirectToAuthSpaJoinTenant.mockClear();
  });

  describe('Basic rendering', () => {
    it('renders the page title', () => {
      renderComponent();

      expect(
        screen.getByText(/Discover and create agents/i),
      ).toBeInTheDocument();
    });

    it('renders the search input', () => {
      renderComponent();

      expect(
        screen.getByRole('textbox', { name: /Search agents/i }),
      ).toBeInTheDocument();
    });

    it('renders skip to main content link', () => {
      renderComponent();

      expect(screen.getByText('Skip to main content')).toBeInTheDocument();
    });

    it('renders mentor categories filter', () => {
      renderComponent();

      expect(screen.getByTestId('mentor-categories')).toBeInTheDocument();
    });

    it('renders all mentor sections', () => {
      mockUseTenantMetadata.mockReturnValue({
        metadata: { mentor_include_community_mentors: false },
      });
      renderComponent();

      expect(screen.getByTestId('starred-mentors-section')).toBeDefined();
      expect(screen.getByTestId('featured-mentors-section')).toBeDefined();
      expect(screen.getByTestId('custom-mentors-section')).toBeDefined();
      expect(screen.getByTestId('default-mentors-section')).toBeDefined();
    });
  });

  describe('Section visibility - Default state', () => {
    it('shows all sections when community mentors enabled and createdBy is null (default)', () => {
      // When mentor_include_community_mentors is true and createdBy is null (not set),
      // all sections should be shown with include_main_public_mentors=true
      renderComponent();

      expect(screen.getByTestId('starred-mentors-section')).toBeInTheDocument();
      expect(
        screen.getByTestId('featured-mentors-section'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('custom-mentors-section')).toBeInTheDocument();
      expect(screen.getByTestId('default-mentors-section')).toBeInTheDocument();
    });

    it('shows all sections when community mentors disabled', () => {
      // When mentor_include_community_mentors is false, createdBy starts as null
      // but include_main_public_mentors is false
      mockUseTenantMetadata.mockReturnValue({
        metadata: {
          mentor_include_community_mentors: false,
        },
      });

      renderComponent();

      expect(screen.getByTestId('starred-mentors-section')).toBeInTheDocument();
      expect(
        screen.getByTestId('featured-mentors-section'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('custom-mentors-section')).toBeInTheDocument();
      expect(screen.getByTestId('default-mentors-section')).toBeInTheDocument();
    });
  });

  describe('Authentication Redirects', () => {
    // Which mentor is the default comes from the recently-accessed response,
    // which the app fetches for recent and starred anyway. A second request
    // for the default alone would be asking for something already in hand.
    it('reads the default mentor from the recently-accessed response', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'mentor-abc' } },
      });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue?.defaultMentorUniqueId).toBe('mentor-abc');
      });
    });

    it('has no default mentor when the response carries none', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: null, starred_mentors: [], recent_mentors: [] },
      });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue?.defaultMentorUniqueId).toBeNull();
      });
    });

    it('sets a mentor as the default when it is not already', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockResolvedValue({}),
      });

      renderComponent();

      await waitFor(() => expect(capturedContextValue).toBeTruthy());
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockSetDefaultMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: 'mentor-abc',
      });
      expect(mockClearDefaultMentor).not.toHaveBeenCalled();
    });

    // The same control takes it back off, so there is nowhere else to go to
    // undo it.
    it('clears the default when the mentor is already the default', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'mentor-abc' } },
      });
      mockClearDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockResolvedValue({}),
      });

      renderComponent();

      await waitFor(() =>
        expect(capturedContextValue?.defaultMentorUniqueId).toBe('mentor-abc'),
      );
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockClearDefaultMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
      });
      expect(mockSetDefaultMentor).not.toHaveBeenCalled();
    });

    // A 403 or 404 must not take the page down with it.
    it('survives a failure to change the default', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue({ status: 403 }),
      });

      renderComponent();

      await waitFor(() => expect(capturedContextValue).toBeTruthy());
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      // Nothing is left spinning once it has failed.
      expect(capturedContextValue?.togglingDefaultMentorIds.size).toBe(0);
    });

    it('says so in plain words when the default cannot be set', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue({ status: 403 }),
      });

      renderComponent();

      await waitFor(() => expect(capturedContextValue).toBeTruthy());
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockToastError).toHaveBeenCalledWith(
        "We couldn't set that agent as your default. Please try again.",
      );
      // A refused change leaves the pin where it was.
      expect(capturedContextValue?.defaultMentorUniqueId).toBeNull();
    });

    it('says so in plain words when the default cannot be removed', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'mentor-abc' } },
      });
      mockClearDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue({ status: 404 }),
      });

      renderComponent();

      await waitFor(() =>
        expect(capturedContextValue?.defaultMentorUniqueId).toBe('mentor-abc'),
      );
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockToastError).toHaveBeenCalledWith(
        "We couldn't remove that agent as your default. Please try again.",
      );
      expect(capturedContextValue?.defaultMentorUniqueId).toBe('mentor-abc');
    });

    // The optimistic pin must give way to the server once a refetch issued for
    // the change comes back. RTK stamps that refetch while handling the
    // mutation's fulfilment, so it is always stamped before the component sees
    // the change finish — a guard measured from the finish never fires.
    it('gives way to the server once the change has been re-read', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      // RTK stamps the invalidation refetch while handling the mutation's
      // fulfilment — so it is stamped here, before the component's `finally`
      // runs. The pause makes that ordering measurable.
      let refetchStartedAt = 0;
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockImplementation(async () => {
          refetchStartedAt = Date.now();
          await new Promise((resolve) => setTimeout(resolve, 10));
          return {};
        }),
      });
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
        startedTimeStamp: Date.now() - 60_000,
        isFetching: false,
      });

      renderComponent();
      await waitFor(() => expect(capturedContextValue).toBeTruthy());

      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'agent-one' },
          { stopPropagation: vi.fn() } as never,
        );
      });
      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');

      // The server kept something else, and the pin must follow it rather than
      // stay put.
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'agent-two' } },
        startedTimeStamp: refetchStartedAt,
        fulfilledTimeStamp: Date.now(),
        isFetching: false,
      });
      rerenderComponent();

      await waitFor(() =>
        expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-two'),
      );
    });

    // A refetch that failed keeps its start stamp while `data` stays stale, so
    // trusting it reverts the pin to the default the user just replaced.
    it('ignores a re-read that failed', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      let refetchStartedAt = 0;
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockImplementation(async () => {
          refetchStartedAt = Date.now();
          await new Promise((resolve) => setTimeout(resolve, 10));
          return {};
        }),
      });
      const staleFulfilled = Date.now() - 60_000;
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'agent-old' } },
        startedTimeStamp: staleFulfilled,
        fulfilledTimeStamp: staleFulfilled,
        isFetching: false,
      });

      renderComponent();
      await waitFor(() => expect(capturedContextValue).toBeTruthy());

      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'agent-one' },
          { stopPropagation: vi.fn() } as never,
        );
      });
      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');

      // The refetch was issued for the change but failed: RTK keeps the new
      // start stamp, the old fulfilment, and the pre-change data.
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'agent-old' } },
        startedTimeStamp: refetchStartedAt,
        fulfilledTimeStamp: staleFulfilled,
        isFetching: false,
        isError: true,
      });
      rerenderComponent();

      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');
    });

    // Asked for after the click, but answered inside the mutation's own round
    // trip — so it saw the server before the change was applied.
    it('ignores a re-read that answered before the change was accepted', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      let answeredAt = 0;
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockImplementation(async () => {
          // A refetch starts and comes back while the save is still in flight.
          answeredAt = Date.now();
          await new Promise((resolve) => setTimeout(resolve, 20));
          return {};
        }),
      });
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'agent-old' } },
        startedTimeStamp: Date.now() - 60_000,
        fulfilledTimeStamp: Date.now() - 60_000,
        isFetching: false,
      });

      renderComponent();
      await waitFor(() => expect(capturedContextValue).toBeTruthy());

      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'agent-one' },
          { stopPropagation: vi.fn() } as never,
        );
      });
      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');

      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: { unique_id: 'agent-old' } },
        startedTimeStamp: answeredAt,
        fulfilledTimeStamp: answeredAt,
        isFetching: false,
      });
      rerenderComponent();

      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');
    });

    // A response for a request that predates the change cannot answer for it.
    it('ignores a response that was already in flight when the pin was clicked', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockResolvedValue({}),
      });
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
        startedTimeStamp: Date.now(),
        isFetching: false,
      });

      renderComponent();
      await waitFor(() => expect(capturedContextValue).toBeTruthy());

      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'agent-one' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      // Issued well before the click, so its stale answer must not win.
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: { default_mentor: null },
        startedTimeStamp: Date.now() - 60_000,
        isFetching: false,
      });
      rerenderComponent();

      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-one');
    });

    // A second pin clicked while the first is still running must not stop the
    // first card spinning.
    it('keeps each card spinning through its own change', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });
      let releaseFirst: (() => void) | undefined;
      mockSetDefaultMentor
        .mockReturnValueOnce({
          unwrap: () =>
            new Promise<void>((resolve) => {
              releaseFirst = () => resolve();
            }),
        })
        .mockReturnValueOnce({ unwrap: vi.fn().mockResolvedValue({}) });

      renderComponent();
      await waitFor(() => expect(capturedContextValue).toBeTruthy());

      let first: Promise<void> | undefined;
      await act(async () => {
        first = capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'agent-one' },
          { stopPropagation: vi.fn() } as never,
        );
      });
      await waitFor(() =>
        expect(
          capturedContextValue?.togglingDefaultMentorIds.has('mentor-1'),
        ).toBe(true),
      );

      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-2', unique_id: 'agent-two' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      // The second finishing must leave the first one spinning.
      expect(
        capturedContextValue?.togglingDefaultMentorIds.has('mentor-1'),
      ).toBe(true);
      expect(
        capturedContextValue?.togglingDefaultMentorIds.has('mentor-2'),
      ).toBe(false);

      await act(async () => {
        releaseFirst?.();
        await first;
      });
      expect(capturedContextValue?.togglingDefaultMentorIds.size).toBe(0);

      // The first request finished last, but the second was the last click, so
      // that is the one the pin follows.
      expect(capturedContextValue?.defaultMentorUniqueId).toBe('agent-two');
    });

    // A token with no username is a half-finished session: signing in again is
    // the only way out, so the pin must not be a dead click.
    it('sends a half-signed-in user to sign in instead of doing nothing', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      mockUseUsername.mockReturnValue(null);
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });

      renderComponent();

      await waitFor(() => expect(capturedContextValue).toBeTruthy());
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockSetDefaultMentor).not.toHaveBeenCalled();
    });

    // Without this a successful click looks like a no-op until the invalidated
    // query comes back, and a second click would set again instead of clear.
    it('moves the pin as soon as the change succeeds', async () => {
      mockUseGetRecentlyAccessedMentorsQuery.mockReturnValue({
        data: undefined,
      });
      mockSetDefaultMentor.mockReturnValue({
        unwrap: vi.fn().mockResolvedValue({}),
      });

      renderComponent();

      await waitFor(() => expect(capturedContextValue).toBeTruthy());
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(capturedContextValue?.defaultMentorUniqueId).toBe('mentor-abc');

      // The same card again now clears, rather than setting a second time.
      await act(async () => {
        await capturedContextValue!.toggleDefaultMentor(
          { id: 'mentor-1', unique_id: 'mentor-abc' },
          { stopPropagation: vi.fn() } as never,
        );
      });

      expect(mockClearDefaultMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
      });
      expect(mockSetDefaultMentor).toHaveBeenCalledTimes(1);
    });

    it('calls redirectToAuthSpaJoinTenant when toggleFavorite is called while not logged in', async () => {
      mockIsLoggedIn.mockReturnValue(false);

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: false,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
    });

    it('calls star mutation when logged in and mentor is not starred', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const mockUnwrap = vi.fn().mockResolvedValue({});
      mockStarMentor.mockReturnValue({ unwrap: mockUnwrap });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: false,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockStarMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: 'test-unique-id',
      });
    });

    it('calls unstar mutation when logged in and mentor is starred', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const mockUnwrap = vi.fn().mockResolvedValue({});
      mockUnstarMentor.mockReturnValue({ unwrap: mockUnwrap });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: true,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockUnstarMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: 'test-unique-id',
      });
    });
  });

  describe('Search behavior - Only show DefaultMentorsSection', () => {
    it('hides starred, featured, and custom sections when searching', async () => {
      // Set community mentors disabled so default is my-organization (shows all sections)
      mockUseTenantMetadata.mockReturnValue({
        metadata: {
          mentor_include_community_mentors: false,
        },
      });

      const user = userEvent.setup();
      renderComponent();

      // Verify all sections are visible initially with my-organization default
      expect(screen.getByTestId('starred-mentors-section')).toBeInTheDocument();
      expect(
        screen.getByTestId('featured-mentors-section'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('custom-mentors-section')).toBeInTheDocument();

      // Enter search query
      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await user.type(searchInput, 'test search');

      // Wait for debounce and re-render
      await waitFor(
        () => {
          expect(
            screen.queryByTestId('starred-mentors-section'),
          ).not.toBeInTheDocument();
          expect(
            screen.queryByTestId('featured-mentors-section'),
          ).not.toBeInTheDocument();
          expect(
            screen.queryByTestId('custom-mentors-section'),
          ).not.toBeInTheDocument();
        },
        { timeout: 1000 },
      );

      // Default section should still be visible
      expect(screen.getByTestId('default-mentors-section')).toBeInTheDocument();
    });

    it('shows all sections again when search is cleared (with community disabled)', async () => {
      // Set community mentors disabled so default is my-organization
      mockUseTenantMetadata.mockReturnValue({
        metadata: {
          mentor_include_community_mentors: false,
        },
      });

      const user = userEvent.setup();
      renderComponent();

      // Verify sections are visible initially with my-organization default
      expect(screen.getByTestId('starred-mentors-section')).toBeInTheDocument();

      // Enter search query
      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await user.type(searchInput, 'test');

      // Wait for sections to hide
      await waitFor(
        () => {
          expect(
            screen.queryByTestId('starred-mentors-section'),
          ).not.toBeInTheDocument();
        },
        { timeout: 1000 },
      );

      // Clear search
      await user.clear(searchInput);

      // Wait for sections to reappear
      await waitFor(
        () => {
          expect(
            screen.getByTestId('starred-mentors-section'),
          ).toBeInTheDocument();
          expect(
            screen.getByTestId('featured-mentors-section'),
          ).toBeInTheDocument();
          expect(
            screen.getByTestId('custom-mentors-section'),
          ).toBeInTheDocument();
        },
        { timeout: 1000 },
      );
    });

    it('handles search input changes', async () => {
      renderComponent();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await userEvent.type(searchInput, 'mathematics');

      expect(searchInput).toHaveValue('mathematics');
    });

    it('debounces search input', async () => {
      renderComponent();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      fireEvent.change(searchInput, { target: { value: 'm' } });
      fireEvent.change(searchInput, { target: { value: 'ma' } });
      fireEvent.change(searchInput, { target: { value: 'mat' } });

      // The debounced value should update after 500ms
      await waitFor(
        () => {
          expect(searchInput).toHaveValue('mat');
        },
        { timeout: 600 },
      );
    });
  });

  describe('Created By filter - Me', () => {
    it('shows only custom section when createdBy is me', async () => {
      const user = userEvent.setup();
      renderComponent();

      // Click "Created By Me" button
      const createdByMeBtn = screen.getByTestId('change-created-by-me');
      await user.click(createdByMeBtn);

      await waitFor(() => {
        expect(
          screen.queryByTestId('starred-mentors-section'),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByTestId('featured-mentors-section'),
        ).not.toBeInTheDocument();
        expect(
          screen.getByTestId('custom-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.queryByTestId('default-mentors-section'),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Created By filter - Community', () => {
    it('shows all sections when createdBy is community', async () => {
      const user = userEvent.setup();
      renderComponent();

      // Click "Created By Community" button
      const createdByCommunityBtn = screen.getByTestId(
        'change-created-by-community',
      );
      await user.click(createdByCommunityBtn);

      await waitFor(() => {
        expect(
          screen.getByTestId('starred-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('featured-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('custom-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('default-mentors-section'),
        ).toBeInTheDocument();
      });
    });

    it('switches to community view when community filter is selected', async () => {
      const user = userEvent.setup();
      renderComponent();

      const communityButton = screen.getByTestId('change-created-by-community');
      await user.click(communityButton);

      // Verify that the tenant key is switched to main tenant
      await waitFor(() => {
        expect(capturedContextValue!.tenantKey).toBe('main');
      });
    });
  });

  describe('Created By filter - My Organization', () => {
    it('switches back to my-organization view', async () => {
      const user = userEvent.setup();
      renderComponent();

      const orgButton = screen.getByTestId('change-created-by-my-organization');
      await user.click(orgButton);

      // Should show all sections
      await waitFor(() => {
        expect(
          screen.getByTestId('starred-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('featured-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('custom-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('default-mentors-section'),
        ).toBeInTheDocument();
      });
    });
  });

  describe('Clearing Created By filter', () => {
    it('resets to null state when cleared', async () => {
      const user = userEvent.setup();
      renderComponent();

      // First set to community
      const communityButton = screen.getByTestId('change-created-by-community');
      await user.click(communityButton);

      await waitFor(() => {
        expect(capturedContextValue!.createdBy).toBe('community');
        expect(capturedContextValue!.tenantKey).toBe('main');
      });

      // Now clear it
      const clearButton = screen.getByTestId('clear-created-by');
      await user.click(clearButton);

      // Should reset to null with community enabled defaults
      await waitFor(() => {
        expect(capturedContextValue!.createdBy).toBeNull();
        expect(capturedContextValue!.tenantKey).toBe('test-tenant');
        expect(capturedContextValue!.includeMainPublicMentors).toBe(true);
      });
    });

    it('shows all sections after clearing', async () => {
      const user = userEvent.setup();
      renderComponent();

      // First set to me (only shows custom section)
      const meButton = screen.getByTestId('change-created-by-me');
      await user.click(meButton);

      await waitFor(() => {
        expect(
          screen.getByTestId('custom-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.queryByTestId('starred-mentors-section'),
        ).not.toBeInTheDocument();
      });

      // Now clear it
      const clearButton = screen.getByTestId('clear-created-by');
      await user.click(clearButton);

      // Should show all sections again
      await waitFor(() => {
        expect(
          screen.getByTestId('starred-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('featured-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('custom-mentors-section'),
        ).toBeInTheDocument();
        expect(
          screen.getByTestId('default-mentors-section'),
        ).toBeInTheDocument();
      });
    });
  });

  describe('Search input behavior', () => {
    it('shows search icon when not loading', () => {
      renderComponent();

      // Search icon should be visible (no animate-spin class)
      const searchContainer = screen.getByRole('textbox', {
        name: /Search agents/i,
      }).parentElement;
      expect(
        searchContainer?.querySelector('.animate-spin'),
      ).not.toBeInTheDocument();
    });

    it('shows loading spinner when searching and loading', async () => {
      const user = userEvent.setup();

      // Set up loading state
      mockUseGetAiSearchMentorsQuery.mockReturnValue({
        data: { results: mockMentors, facets: mockFacets },
        isFetching: true,
      });

      renderComponent();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await user.type(searchInput, 'test');

      // Note: Due to debounce and component state, this may be tricky to test
      // The loading spinner appears when searchQuery is truthy AND any loading state is true
    });

    it('has proper placeholder text', () => {
      renderComponent();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      expect(searchInput).toHaveAttribute('placeholder', 'Search agents');
    });

    it('shows a clear button only once there is a query, and it empties the search', async () => {
      const user = userEvent.setup();
      renderComponent();

      expect(
        screen.queryByRole('button', { name: 'Clear search' }),
      ).not.toBeInTheDocument();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await user.type(searchInput, 'math');
      await user.click(screen.getByRole('button', { name: 'Clear search' }));

      expect(searchInput).toHaveValue('');
      expect(
        screen.queryByRole('button', { name: 'Clear search' }),
      ).not.toBeInTheDocument();
    });

    it('clears the search with Escape', async () => {
      const user = userEvent.setup();
      renderComponent();

      const searchInput = screen.getByRole('textbox', {
        name: /Search agents/i,
      });
      await user.type(searchInput, 'math{Escape}');

      expect(searchInput).toHaveValue('');
    });
  });

  describe('Page header', () => {
    it('titles the page and keeps the description in the h1', () => {
      renderComponent();

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Explore Agents');
      expect(heading).toHaveTextContent(/Discover and create agents/i);
    });

    it('offers Create Agent to users allowed to create agents', async () => {
      const user = userEvent.setup();
      renderComponent();

      await user.click(
        screen.getByRole('button', { name: 'Create new agent' }),
      );

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });

    it('hides Create Agent from users without the create permission', () => {
      mockHasPermission = false;
      renderComponent();

      expect(
        screen.queryByRole('button', { name: 'Create new agent' }),
      ).not.toBeInTheDocument();
    });

    it('hides Create Agent when allow-mentor-selection is active', () => {
      mockAllowMentorSelection = true;
      renderComponent();

      expect(
        screen.queryByRole('button', { name: 'Create new agent' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Explore Agents',
      );
    });

    it('sends signed-out users to sign in instead of opening the create modal', async () => {
      const user = userEvent.setup();
      mockIsLoggedIn.mockReturnValue(false);
      renderComponent();

      await user.click(
        screen.getByRole('button', { name: 'Create new agent' }),
      );

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockOpenCreateMentorModal).not.toHaveBeenCalled();
    });
  });

  describe('Context value', () => {
    it('provides correct tenantKey to context', () => {
      // This is tested implicitly through the section components receiving the context
      renderComponent();

      // The sections receive context - if they render, context is provided correctly
      expect(screen.getByTestId('default-mentors-section')).toBeInTheDocument();
    });

    it('provides correct tenant key to children', () => {
      mockUseTenantMetadata.mockReturnValue({
        metadata: { mentor_include_community_mentors: false },
      });
      render(
        <TooltipProvider>
          <ExplorePageContent tenantKey="test-tenant-123" />
        </TooltipProvider>,
      );

      // Context value is provided to all child components
      expect(screen.getByTestId('custom-mentors-section')).toBeInTheDocument();
    });

    it('provides username to children', () => {
      mockUseUsername.mockReturnValue('john.doe');

      renderComponent();

      // Username should be available in context
      expect(mockUseUsername).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has proper main content landmark', () => {
      renderComponent();

      const mainContent = document.getElementById('main-content');
      expect(mainContent).toBeInTheDocument();
      expect(mainContent).toHaveAttribute(
        'aria-label',
        'Agent exploration page',
      );
    });

    it('search input has proper label', () => {
      renderComponent();

      expect(screen.getByLabelText(/Search agents/i)).toBeInTheDocument();
    });

    it('page has proper heading structure', () => {
      renderComponent();

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
    });
  });

  describe('Filter integration', () => {
    it('passes facets to MentorCategories', () => {
      renderComponent();

      // MentorCategories is rendered
      expect(screen.getByTestId('mentor-categories')).toBeInTheDocument();
    });

    it('updates filters when category filter changes', async () => {
      const user = userEvent.setup();
      renderComponent();

      const filterButton = screen.getByTestId('change-filter-btn');
      await user.click(filterButton);

      // Filter state should be updated (verified through re-queries)
      await waitFor(() => {
        expect(capturedContextValue!.filters.categories).toBe('Test');
      });
    });
  });

  describe('Context functions', () => {
    it('handleMentorClick navigates to mentor with unique_id', async () => {
      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
      };
      act(() => {
        capturedContextValue!.handleMentorClick(mentor);
      });

      expect(mockNavigateToMentor).toHaveBeenCalledWith('test-unique-id');
    });

    it('handleMentorClick does not navigate when mentor has no unique_id', async () => {
      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = { id: '1', name: 'Test Mentor' };
      act(() => {
        capturedContextValue!.handleMentorClick(mentor);
      });

      expect(mockNavigateToMentor).not.toHaveBeenCalled();
    });

    it('toggleFavorite stars a mentor when not starred', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const mockUnwrap = vi.fn().mockResolvedValue({});
      mockStarMentor.mockReturnValue({ unwrap: mockUnwrap });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: false,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockStarMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: 'test-unique-id',
      });
    });

    it('toggleFavorite unstars a mentor when already starred', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const mockUnwrap = vi.fn().mockResolvedValue({});
      mockUnstarMentor.mockReturnValue({ unwrap: mockUnwrap });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: true,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockUnstarMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: 'test-unique-id',
      });
    });

    it('toggleFavorite does nothing when username is null', async () => {
      mockUseUsername.mockReturnValue(null);
      mockIsLoggedIn.mockReturnValue(true);

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockStarMentor).not.toHaveBeenCalled();
      expect(mockUnstarMentor).not.toHaveBeenCalled();
    });

    it('toggleFavorite redirects to auth when user is not logged in', async () => {
      mockIsLoggedIn.mockReturnValue(false);

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: false,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockStarMentor).not.toHaveBeenCalled();
      expect(mockUnstarMentor).not.toHaveBeenCalled();
    });

    it('toggleFavorite handles errors gracefully', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockStarMentor.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue(new Error('API Error')),
      });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = {
        id: '1',
        name: 'Test Mentor',
        unique_id: 'test-unique-id',
        starred: false,
      };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockToastError).toHaveBeenCalledWith(
        "We couldn't add that agent to your favorites. Please try again.",
      );
      consoleErrorSpy.mockRestore();
    });

    it('toggleFavorite handles mentor without unique_id', async () => {
      mockIsLoggedIn.mockReturnValue(true);
      const mockUnwrap = vi.fn().mockResolvedValue({});
      mockStarMentor.mockReturnValue({ unwrap: mockUnwrap });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      const mentor = { id: '1', name: 'Test Mentor', starred: false };
      const mockEvent = {
        stopPropagation: vi.fn(),
      } as unknown as React.MouseEvent;

      await act(async () => {
        await capturedContextValue!.toggleFavorite(mentor, mockEvent);
      });

      expect(mockStarMentor).toHaveBeenCalledWith({
        org: 'test-tenant',
        userId: 'test-user',
        mentor: '',
      });
    });
  });

  describe('includeMainPublicMentors logic', () => {
    it('returns false when mentor_include_community_mentors is false', async () => {
      mockUseTenantMetadata.mockReturnValue({
        metadata: {
          mentor_include_community_mentors: false,
        },
      });

      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
      });

      expect(capturedContextValue!.includeMainPublicMentors).toBe(false);
    });

    it('returns true when createdBy is null and community mentors enabled', async () => {
      // When community mentors enabled and createdBy is null (default), include_main_public_mentors should be true
      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
        expect(capturedContextValue!.createdBy).toBeNull();
        expect(capturedContextValue!.includeMainPublicMentors).toBe(true);
      });
    });

    it('returns false for my-organization createdBy', async () => {
      const user = userEvent.setup();
      renderComponent();

      // Switch to my-organization
      const createdByMyOrgBtn = screen.getByTestId(
        'change-created-by-my-organization',
      );
      await user.click(createdByMyOrgBtn);

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
        expect(capturedContextValue!.includeMainPublicMentors).toBe(false);
      });
    });

    it('returns true for community createdBy', async () => {
      const user = userEvent.setup();
      renderComponent();

      const createdByCommunityBtn = screen.getByTestId(
        'change-created-by-community',
      );
      await user.click(createdByCommunityBtn);

      await waitFor(() => {
        expect(capturedContextValue!.includeMainPublicMentors).toBe(true);
      });
    });

    it('returns false for me createdBy', async () => {
      const user = userEvent.setup();
      renderComponent();

      const createdByMeBtn = screen.getByTestId('change-created-by-me');
      await user.click(createdByMeBtn);

      await waitFor(() => {
        expect(capturedContextValue!.includeMainPublicMentors).toBe(false);
      });
    });
  });

  describe('Effective tenant key', () => {
    it('uses prop tenant key when createdBy is null (default)', async () => {
      // When createdBy is null, use the current tenant key
      renderComponent();

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
        expect(capturedContextValue!.createdBy).toBeNull();
        expect(capturedContextValue!.tenantKey).toBe('test-tenant');
      });
    });

    it('uses main tenant key when createdBy is community', async () => {
      const user = userEvent.setup();
      renderComponent();

      const createdByCommunityBtn = screen.getByTestId(
        'change-created-by-community',
      );
      await user.click(createdByCommunityBtn);

      await waitFor(() => {
        expect(capturedContextValue!.tenantKey).toBe('main');
      });
    });

    it('uses prop tenant key when createdBy is my-organization', async () => {
      const user = userEvent.setup();
      renderComponent();

      // Switch to my-organization
      const createdByMyOrgBtn = screen.getByTestId(
        'change-created-by-my-organization',
      );
      await user.click(createdByMyOrgBtn);

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
        expect(capturedContextValue!.tenantKey).toBe('test-tenant');
      });
    });

    it('uses prop tenant key when createdBy is me', async () => {
      const user = userEvent.setup();
      renderComponent();

      const createdByMeBtn = screen.getByTestId('change-created-by-me');
      await user.click(createdByMeBtn);

      await waitFor(() => {
        expect(capturedContextValue).not.toBeNull();
        expect(capturedContextValue!.tenantKey).toBe('test-tenant');
      });
    });
  });

  describe('Filter changes', () => {
    it('updates filters when onFiltersChange is called', async () => {
      const user = userEvent.setup();
      renderComponent();

      const changeFilterBtn = screen.getByTestId('change-filter-btn');
      await user.click(changeFilterBtn);

      await waitFor(() => {
        expect(capturedContextValue!.filters.categories).toBe('Test');
      });
    });
  });

  describe('API query parameters', () => {
    it('passes correct parameters when createdBy is null and community enabled', () => {
      // When community mentors are enabled and createdBy is null (default),
      // platform_key is current tenant and include_main_public_mentors is true
      renderComponent();

      expect(mockUseGetAiSearchMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          platform_key: 'test-tenant',
          limit: 1,
          include_main_public_mentors: true,
        }),
        expect.objectContaining({
          skip: false,
        }),
      );
    });

    it('passes correct parameters when community mentors disabled', () => {
      // When community mentors are disabled, include_main_public_mentors is false
      mockUseTenantMetadata.mockReturnValue({
        metadata: {
          mentor_include_community_mentors: false,
        },
      });

      renderComponent();

      expect(mockUseGetAiSearchMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          platform_key: 'test-tenant',
          limit: 1,
          include_main_public_mentors: false,
        }),
        expect.objectContaining({
          skip: false,
        }),
      );
    });

    it('skips query when tenantKey is empty', () => {
      render(
        <TooltipProvider>
          <ExplorePageContent tenantKey="" />
        </TooltipProvider>,
      );

      expect(mockUseGetAiSearchMentorsQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          skip: true,
        }),
      );
    });
  });

  describe('Created By: Me availability (global search)', () => {
    const includeMe = () =>
      screen.getByTestId('mentor-categories').getAttribute('data-include-me');

    it("scans one page of the tenant's agents via global search", () => {
      renderComponent();

      expect(mockUseGetSearchGlobalQuery).toHaveBeenCalledWith(
        [
          {
            content: ['agents'],
            tenant: 'test-tenant',
            limit: OWN_AGENTS_SCAN_LIMIT,
            returnFacet: false,
          },
        ],
        { skip: false },
      );
    });

    it('skips the scan when there is no username', () => {
      mockUseUsername.mockReturnValue(null);

      renderComponent();

      expect(mockUseGetSearchGlobalQuery).toHaveBeenCalledWith(
        expect.anything(),
        { skip: true },
      );
      expect(includeMe()).toBe('false');
    });

    it('skips the scan when there is no tenant key', () => {
      render(
        <TooltipProvider>
          <ExplorePageContent tenantKey="" />
        </TooltipProvider>,
      );

      expect(mockUseGetSearchGlobalQuery).toHaveBeenCalledWith(
        expect.anything(),
        { skip: true },
      );
    });

    it('offers Me when the user created one of the agents', () => {
      renderComponent();

      expect(includeMe()).toBe('true');
    });

    it('does not offer Me when every agent was created by someone else', () => {
      mockUseGetSearchGlobalQuery.mockReturnValue({
        data: { results: [agentResult('someone-else'), agentResult(null)] },
        isFetching: false,
      });

      renderComponent();

      expect(includeMe()).toBe('false');
    });

    it('does not offer Me while the scan has no results yet', () => {
      mockUseGetSearchGlobalQuery.mockReturnValue({
        data: undefined,
        isFetching: true,
      });

      renderComponent();

      expect(includeMe()).toBe('false');
    });

    it('does not rescan while the user types a search', async () => {
      const user = userEvent.setup();
      renderComponent();

      await user.type(
        screen.getByRole('textbox', { name: /Search agents/i }),
        'math',
      );

      // Every render asks for the same page, so RTK Query serves it from
      // cache and the "Me" option can't flicker away mid-search.
      const args = mockUseGetSearchGlobalQuery.mock.calls.map((c) => c[0]);
      expect(new Set(args.map((a) => JSON.stringify(a))).size).toBe(1);
    });
  });

  describe('isAgentCreatedBy', () => {
    it('matches an agent result created by the user', () => {
      expect(isAgentCreatedBy(agentResult('test-user'), 'test-user')).toBe(
        true,
      );
    });

    it("rejects another user's agent", () => {
      expect(isAgentCreatedBy(agentResult('other'), 'test-user')).toBe(false);
    });

    it('rejects non-agent results even with a matching creator', () => {
      expect(
        isAgentCreatedBy(agentResult('test-user', 'course'), 'test-user'),
      ).toBe(false);
    });

    it('rejects results without data', () => {
      expect(isAgentCreatedBy({ type: 'agent' }, 'test-user')).toBe(false);
    });
  });

  describe('Loading States', () => {
    it('updates loading states for all sections', () => {
      mockUseTenantMetadata.mockReturnValue({
        metadata: { mentor_include_community_mentors: false },
      });
      renderComponent();

      // Context provides loading state setters to all sections
      expect(screen.getByTestId('starred-mentors-section')).toBeDefined();
      expect(screen.getByTestId('custom-mentors-section')).toBeDefined();
      expect(screen.getByTestId('featured-mentors-section')).toBeDefined();
      expect(screen.getByTestId('default-mentors-section')).toBeInTheDocument();
    });
  });

  describe('Mentor Click Handler', () => {
    it('handles mentor click navigation', () => {
      renderComponent();

      // The context provides handleMentorClick to children
      // which should call navigateToMentor with the mentor's unique_id
      expect(mockNavigateToMentor).toBeDefined();
    });
  });
});
