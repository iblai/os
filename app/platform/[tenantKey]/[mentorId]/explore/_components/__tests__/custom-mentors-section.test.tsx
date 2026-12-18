import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { CustomMentorsSection } from '../custom-mentors-section';
import {
  ExplorePageContext,
  ExplorePageContextValue,
} from '../explore-page-context';
import { TooltipProvider } from '@/components/ui/tooltip';

// Mock the data-layer hooks
const mockUseGetPersonnalizedMentorsQuery = vi.fn();

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetPersonnalizedMentorsQuery: (...args: unknown[]) =>
    mockUseGetPersonnalizedMentorsQuery(...args),
}));

// Mock useNavigate hook
const mockOpenCreateMentorModal = vi.fn();
vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    openCreateMentorModal: mockOpenCreateMentorModal,
  }),
}));

// Mock isLoggedIn from @/lib/utils
const mockIsLoggedIn = vi.fn(() => true);
const mockRedirectToAuthSpaJoinTenant = vi.fn();
vi.mock('@/lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/utils')>();
  return {
    ...actual,
    isLoggedIn: () => mockIsLoggedIn(),
    redirectToAuthSpaJoinTenant: (...args: unknown[]) =>
      mockRedirectToAuthSpaJoinTenant(...args),
  };
});

// Mock WithPermissions HOC with the real render-prop contract: children get
// `{ hasPermission }`, not a bare boolean (reading the object as a boolean is
// what used to show the create card to everyone).
let mockHasPermission = true;
vi.mock('@/hoc/withPermissions', () => ({
  WithPermissions: ({
    children,
  }: {
    children: (props: { hasPermission: boolean }) => React.ReactNode;
  }) => children({ hasPermission: mockHasPermission }),
}));

let mockAllowMentorSelection = false;
vi.mock('@/hooks/use-allow-mentor-selection', () => ({
  useAllowMentorSelection: () => mockAllowMentorSelection,
}));

// Mock UI components
vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));

vi.mock('@/components/ui/card', () => ({
  Card: ({ children, onClick, className, ...props }: any) => (
    <div data-testid="card" className={className} onClick={onClick} {...props}>
      {children}
    </div>
  ),
  CardContent: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
}));

vi.mock('@/components/spinner', () => ({
  Spinner: ({ className }: any) => (
    <div data-testid="spinner" className={className}>
      Loading...
    </div>
  ),
}));

// Mock child component
vi.mock('../mentor-card-with-star', () => ({
  MentorCardWithStar: ({ mentor }: any) => (
    <div data-testid="mentor-card">{mentor.name}</div>
  ),
}));

/**
 * Test suite for CustomMentorsSection component
 *
 * Tests the custom/personalized mentors section display and functionality.
 */
describe('CustomMentorsSection', () => {
  const mockSetCustomMentorsLoading = vi.fn();
  const mockToggleFavorite = vi.fn();
  const mockHandleMentorClick = vi.fn();

  const mockContextValue: ExplorePageContextValue = {
    tenantKey: 'test-tenant',
    username: 'test-user',
    debouncedSearch: '',
    isSearching: false,
    filters: {
      categories: null,
      subjects: null,
      llm_providers: null,
      types: null,
      is_featured: null,
    },
    createdBy: 'my-organization',
    includeMainPublicMentors: false,
    togglingMentorId: null,
    toggleFavorite: mockToggleFavorite,
    defaultMentorUniqueId: null,
    togglingDefaultMentorIds: new Set<string>(),
    toggleDefaultMentor: vi.fn(),
    handleMentorClick: mockHandleMentorClick,
    starredMentorsLoading: false,
    setStarredMentorsLoading: vi.fn(),
    customMentorsLoading: false,
    setCustomMentorsLoading: mockSetCustomMentorsLoading,
    featuredMentorsLoading: false,
    setFeaturedMentorsLoading: vi.fn(),
    defaultMentorsLoading: false,
    setDefaultMentorsLoading: vi.fn(),
  };

  const mockCustomMentors = [
    {
      id: '1',
      name: 'Custom Mentor 1',
      unique_id: 'custom-1',
      description: 'A custom mentor',
    },
    {
      id: '2',
      name: 'Custom Mentor 2',
      unique_id: 'custom-2',
      description: 'Another custom mentor',
    },
  ];

  const renderWithContext = (
    contextOverrides: Partial<ExplorePageContextValue> = {},
  ) => {
    return render(
      <TooltipProvider>
        <ExplorePageContext.Provider
          value={{ ...mockContextValue, ...contextOverrides }}
        >
          <CustomMentorsSection />
        </ExplorePageContext.Provider>
      </TooltipProvider>,
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoggedIn.mockReturnValue(true);
    mockRedirectToAuthSpaJoinTenant.mockClear();
    mockHasPermission = true;
    mockAllowMentorSelection = false;
    mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
      data: { results: mockCustomMentors, next: null },
      isFetching: false,
    });
    mockIsLoggedIn.mockReturnValue(true);
  });

  describe('Basic rendering', () => {
    it('renders the My agents heading', () => {
      renderWithContext();

      expect(
        screen.getByRole('heading', { name: /^My agents$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    it('handles null data gracefully', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: null,
        isFetching: false,
      });

      renderWithContext();

      expect(
        screen.getByRole('heading', { name: /^My agents$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    it('handles undefined results gracefully', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(
        screen.getByRole('heading', { name: /^My agents$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    it('renders mentor cards when custom mentors exist', () => {
      renderWithContext();

      expect(screen.getByText('Custom Mentor 1')).toBeInTheDocument();
      expect(screen.getByText('Custom Mentor 2')).toBeInTheDocument();
    });

    it('renders create mentor card when no custom mentors and user has permission', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(screen.getByText('Create Custom Agent')).toBeInTheDocument();
      // The marketing copy wraps across JSX nodes in the source, so an exact
      // string match fails — use a regex that tolerates the line break.
      expect(
        screen.getByText(/Build your own custom agent tailored/i),
      ).toBeInTheDocument();
    });

    it('does not render create mentor card when user does not have permission', () => {
      mockHasPermission = false;
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(screen.queryByText('Create Custom Agent')).not.toBeInTheDocument();
    });

    it('hides the whole section when there are no custom mentors and no permission to create one', () => {
      mockHasPermission = false;
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      const { container } = renderWithContext();

      expect(
        screen.queryByRole('heading', { name: /^My agents$/i }),
      ).not.toBeInTheDocument();
      expect(container).toBeEmptyDOMElement();
    });

    it('shows skeleton cards instead of the create card while the first page loads', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: undefined,
        isFetching: true,
      });

      renderWithContext();

      expect(screen.getByTestId('mentor-grid-skeleton')).toBeInTheDocument();
      expect(screen.queryByText('Create Custom Agent')).not.toBeInTheDocument();
    });

    it('does not render create mentor card below mentors when user does not have permission', () => {
      mockHasPermission = false;

      renderWithContext();

      expect(screen.getByText('Custom Mentor 1')).toBeInTheDocument();
      expect(screen.queryByText('Create Custom Agent')).not.toBeInTheDocument();
    });

    it('renders mentors list with proper roles', () => {
      renderWithContext();

      expect(
        screen.getByRole('list', { name: /My agents/i }),
      ).toBeInTheDocument();
      // Two mentors plus the create tile at the end of the grid
      expect(screen.getAllByRole('listitem')).toHaveLength(3);
    });

    it('shows create mentor card below mentors when there are mentors', () => {
      renderWithContext();

      expect(screen.getByText('Custom Mentor 1')).toBeInTheDocument();
      expect(screen.getByText('Create Custom Agent')).toBeInTheDocument();
    });
  });

  describe('allow-mentor-selection embed flag', () => {
    beforeEach(() => {
      mockAllowMentorSelection = true;
    });

    it('omits the create tile below existing agents, even with permission', () => {
      renderWithContext();

      expect(screen.getByText('Custom Mentor 1')).toBeInTheDocument();
      expect(screen.queryByText('Create Custom Agent')).not.toBeInTheDocument();
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('renders nothing when there are no agents, even with permission', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      const { container } = renderWithContext();

      expect(screen.queryByText('Create Custom Agent')).not.toBeInTheDocument();
      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('API query parameters', () => {
    it('calls useGetPersonnalizedMentorsQuery with correct parameters', () => {
      renderWithContext();

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          platform_key: 'test-tenant',
          username: 'test-user',
          limit: 6,
          include_main_public_mentors: false,
        }),
        expect.objectContaining({
          skip: false,
        }),
      );
    });

    it('passes search query when searching', () => {
      renderWithContext({ debouncedSearch: 'coding' });

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'coding',
        }),
        expect.anything(),
      );
    });

    it('passes filter parameters when filters are active', () => {
      renderWithContext({
        filters: {
          categories: 'Technology',
          subjects: 'Programming',
          llm_providers: 'OpenAI',
          types: 'Assistant',
          is_featured: null,
        },
      });

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'Technology',
          llm: 'OpenAI',
          types: 'Assistant',
          subjects: 'Programming',
        }),
        expect.anything(),
      );
    });

    it('passes featured when the Featured filter is on', () => {
      renderWithContext({
        filters: {
          categories: null,
          subjects: null,
          llm_providers: null,
          types: null,
          is_featured: 'true',
        },
      });

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.objectContaining({ featured: true }),
        expect.anything(),
      );
    });

    it('does not pass featured when the Featured filter is off', () => {
      renderWithContext();

      expect(
        mockUseGetPersonnalizedMentorsQuery.mock.calls.at(-1)?.[0]?.featured,
      ).toBeUndefined();
    });

    it('skips query when username is not available', () => {
      renderWithContext({ username: null });

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          skip: true,
        }),
      );
    });

    it('skips query when tenantKey is not available', () => {
      renderWithContext({ tenantKey: '' });

      expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          skip: true,
        }),
      );
    });
  });

  describe('Loading state', () => {
    it('calls setCustomMentorsLoading when fetching state changes', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: true,
      });

      renderWithContext();

      expect(mockSetCustomMentorsLoading).toHaveBeenCalledWith(true);
    });

    it('calls setCustomMentorsLoading with false when not fetching', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(mockSetCustomMentorsLoading).toHaveBeenCalledWith(false);
    });

    it('shows loading state in See more button while fetching', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: 'http://api/next-page' },
        isFetching: true,
      });

      renderWithContext();

      expect(screen.getByText('Loading more')).toBeInTheDocument();
    });

    it('disables See more button while fetching', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: 'http://api/next-page' },
        isFetching: true,
      });

      renderWithContext();

      const seeMoreButton = screen.getByRole('button', {
        name: /Load more of my agents/i,
      });
      expect(seeMoreButton).toBeDisabled();
    });
  });

  describe('Create Mentor functionality', () => {
    it('calls openCreateMentorModal when create mentor card is clicked', async () => {
      const user = userEvent.setup();
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      await user.click(createCard);

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });

    it('can trigger create modal with Enter key', async () => {
      const user = userEvent.setup();
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      createCard.focus();
      await user.keyboard('{Enter}');

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });

    it('can trigger create modal with Space key', async () => {
      const user = userEvent.setup();
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      createCard.focus();
      await user.keyboard(' ');

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });

    it('redirects to auth when not logged in and create card is clicked', async () => {
      const user = userEvent.setup();
      mockIsLoggedIn.mockReturnValue(false);
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      await user.click(createCard);

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockOpenCreateMentorModal).not.toHaveBeenCalled();
    });

    it('redirects to auth when not logged in and Enter key is pressed on create card', async () => {
      const user = userEvent.setup();
      mockIsLoggedIn.mockReturnValue(false);
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      createCard.focus();
      await user.keyboard('{Enter}');

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockOpenCreateMentorModal).not.toHaveBeenCalled();
    });

    it('can trigger create modal with keyboard when mentors exist', async () => {
      const user = userEvent.setup();
      renderWithContext();

      // When mentors exist, the create card is shown below the mentor list
      const createCards = screen.getAllByRole('button', {
        name: /Create Custom Agent/i,
      });
      const createCard = createCards[0];
      createCard.focus();
      await user.keyboard('{Enter}');

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });

    it('can trigger create modal with Space key when mentors exist', async () => {
      const user = userEvent.setup();
      renderWithContext();

      const createCards = screen.getAllByRole('button', {
        name: /Create Custom Agent/i,
      });
      const createCard = createCards[0];
      createCard.focus();
      await user.keyboard(' ');

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
    });
  });

  describe('Authentication Redirects', () => {
    it('redirects to signup when not logged in and create button is clicked', () => {
      mockIsLoggedIn.mockReturnValue(false);
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createButton = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      fireEvent.click(createButton);

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockOpenCreateMentorModal).not.toHaveBeenCalled();
    });

    it('opens create mentor modal when logged in and create button is clicked', () => {
      mockIsLoggedIn.mockReturnValue(true);
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createButton = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      fireEvent.click(createButton);

      expect(mockOpenCreateMentorModal).toHaveBeenCalled();
      expect(mockRedirectToAuthSpaJoinTenant).not.toHaveBeenCalled();
    });

    it('redirects when clicking create button below mentor list while not logged in', () => {
      mockIsLoggedIn.mockReturnValue(false);
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: null },
        isFetching: false,
      });

      renderWithContext();

      const createButtons = screen.getAllByRole('button', {
        name: /Create Custom Agent/i,
      });
      fireEvent.click(createButtons[0]);

      expect(mockRedirectToAuthSpaJoinTenant).toHaveBeenCalledWith(
        'test-tenant',
      );
      expect(mockOpenCreateMentorModal).not.toHaveBeenCalled();
    });
  });

  describe('Pagination', () => {
    it('shows See more button when there is a next page', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: 'http://api/next-page' },
        isFetching: false,
      });

      renderWithContext();

      expect(
        screen.getByRole('button', { name: /Load more of my agents/i }),
      ).toBeInTheDocument();
    });

    it('does not show See more button when there is no next page', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(
        screen.queryByRole('button', { name: /Load more of my agents/i }),
      ).not.toBeInTheDocument();
    });

    it('loads more mentors when See more is clicked', async () => {
      const user = userEvent.setup();
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: mockCustomMentors, next: 'http://api/next-page' },
        isFetching: false,
      });

      renderWithContext();

      const seeMoreButton = screen.getByRole('button', {
        name: /Load more of my agents/i,
      });
      await user.click(seeMoreButton);

      await waitFor(() => {
        expect(mockUseGetPersonnalizedMentorsQuery).toHaveBeenLastCalledWith(
          expect.objectContaining({
            limit: 12,
          }),
          expect.anything(),
        );
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper heading structure', () => {
      renderWithContext();

      const heading = screen.getByRole('heading', {
        name: /^My agents$/i,
        level: 2,
      });
      expect(heading.tagName).toBe('H2');
    });

    it('create mentor card has proper role and aria-label', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      expect(
        screen.getByRole('button', { name: /Create Custom Agent/i }),
      ).toBeInTheDocument();
    });

    it('create mentor card is keyboard accessible', () => {
      mockUseGetPersonnalizedMentorsQuery.mockReturnValue({
        data: { results: [], next: null },
        isFetching: false,
      });

      renderWithContext();

      const createCard = screen.getByRole('button', {
        name: /Create Custom Agent/i,
      });
      // A native button: focusable and Enter/Space-activated without tabindex
      expect(createCard.tagName).toBe('BUTTON');
    });
  });
});
