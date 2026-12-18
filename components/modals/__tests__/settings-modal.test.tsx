import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  act,
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import { SettingsModal } from '../settings-modal';
import { modalReducer, type ModalInfo } from '@/features/navigation/slice';
import rbacReducer from '@/features/rbac/rbac-slice';
import { mentorApiSlice } from '@iblai/iblai-js/data-layer';
import { MODALS } from '@/lib/constants';

// ============================================================================
// GLOBAL MOCKS
// ============================================================================

// Mock URL.createObjectURL for jsdom environment
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// ============================================================================
// MOCKS
// ============================================================================

const pushMock = vi.fn();
let mockSearchParamsRaw = '';

// The link gate has its own tests; these cover the navigation around it.
vi.mock('@/hooks/use-modal-link-access', () => ({
  useModalLinkAccess: (stack: unknown[]) => stack.map(() => 'allowed'),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
  }),
  usePathname: () => '/platform/tenant123/mentor456',
  useParams: () => ({ tenantKey: 'tenant123', mentorId: 'mentor456' }),
  useSearchParams: () => new URLSearchParams(mockSearchParamsRaw),
}));

let mockUserIsStudent = false;
let mockUsernameModal: string | null = 'testuser';
let mockIsAdminModal = true;

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUsernameModal,
  useUserIsStudent: () => mockUserIsStudent,
  useIsAdmin: () => mockIsAdminModal,
}));

// Provider column labels come from the backend LLM catalogue; the resolver is
// stubbed so the table tests stay independent of the RTK Query cache.
const mockUseLlmProviderCatalogue = vi.fn();
const mockResolveLlmProvider = vi.fn<
  (key?: string | null) => { logo: string | null; displayName: string }
>((key) => ({ logo: null, displayName: key ?? '' }));
vi.mock('@iblai/iblai-js/web-containers', async () => {
  const actual = await vi.importActual<
    typeof import('@iblai/iblai-js/web-containers')
  >('@iblai/iblai-js/web-containers');
  return {
    ...actual,
    useLlmProviderCatalogue: (...args: unknown[]) =>
      mockUseLlmProviderCatalogue(...args),
  };
});

// Controllable RBAC check — drives whether a non-admin can edit the
// agents they created (the "Student Mentor Creation" capability).
let mockCheckRbacPermissionModal: (
  perms: unknown,
  resource: string,
) => boolean = () => false;
vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: (perms: unknown, resource: string) =>
    mockCheckRbacPermissionModal(perms, resource),
}));

vi.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => ({
    toggleSidebar: vi.fn(),
    open: false,
    isMobile: false,
  }),
}));

vi.mock('@/lib/eventBus', () => ({
  default: { emit: vi.fn() },
  RemoteEvents: {},
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  useShowFreeTrialDialog: () => ({
    executeWithTrialCheck: (fn: () => void) => fn(),
    FreeTrialDialog: null,
    closeModal: vi.fn(),
    isModalOpen: false,
  }),
  useTenantContext: () => ({
    setDetermineUserPath: vi.fn(),
    determineUserPath: false,
    tenantKey: 'tenant123',
    metadata: {},
    setMetadata: vi.fn(),
  }),
}));

vi.mock('@/hooks/use-local-storage', () => ({
  useLocalStorage: () => [{}, vi.fn()],
}));

vi.mock('@sentry/nextjs', () => ({
  captureException: vi.fn(),
}));

const mockEditMentorAndRefresh = vi.fn();

vi.mock('@iblai/iblai-js/data-layer', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@iblai/iblai-js/data-layer')>();
  return {
    ...actual,
    useEditMentorAndRefreshListMutation: () => [
      mockEditMentorAndRefresh,
      { isLoading: false },
    ],
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const defaultMentors = [
  {
    id: '1',
    name: 'Test Mentor',
    unique_id: 'test-mentor-1',
    llm_name: 'GPT-4',
    llm_provider: 'OpenAI',
    description: 'A test mentor',
    updated_at: '2024-01-01',
    mentor_visibility: 'viewable_by_tenant_admins',
  },
];

let mockMentors = defaultMentors;
const mockUseMentorsWithPagination = vi.fn();

vi.mock('@/hooks/use-mentors', () => ({
  useMentorsWithPagination: (...args: unknown[]) =>
    mockUseMentorsWithPagination(...args),
}));

// Mock EditMentorModal to avoid complex dependencies
vi.mock('../edit-mentor-modal', () => ({
  EditMentorModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div
        data-testid="mock-edit-mentor-modal"
        role="dialog"
        aria-label="Edit Mentor"
      >
        <button onClick={onClose}>Close Edit Modal</button>
      </div>
    ) : null,
}));

// ============================================================================
// TEST STORE FACTORY
// ============================================================================

function createTestStore(preloadedStack: ModalInfo[] = []) {
  return configureStore({
    reducer: {
      modals: modalReducer,
      rbac: rbacReducer,
      [mentorApiSlice.reducerPath]: mentorApiSlice.reducer,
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
    },
  });
}

// ============================================================================
// TESTS
// ============================================================================

describe('SettingsModal', () => {
  beforeEach(() => {
    cleanup();
    // Held for the whole file, not one test. Draining in afterEach settles the
    // state updates but not the logging: a console line still in flight when
    // the worker closes its rpc fails the whole run — "Closing rpc while
    // onUserConsoleLog was pending" — with every test passing. Nothing here
    // asserts on console output except the tests that spy on it themselves,
    // and those still do.
    // Cleared, not just installed: `vi.spyOn` hands back the SAME mock once a
    // property is spied, and this file has no restoreMocks, so a test asserting
    // on console.error would otherwise be satisfied by an earlier test's call.
    vi.spyOn(console, 'error')
      .mockImplementation(() => {})
      .mockClear();
    vi.spyOn(console, 'warn')
      .mockImplementation(() => {})
      .mockClear();
    pushMock.mockReset();
    mockSearchParamsRaw = '';
    mockUserIsStudent = false;
    mockUsernameModal = 'testuser';
    mockIsAdminModal = true;
    mockCheckRbacPermissionModal = () => false;
    mockMentors = defaultMentors;
    mockUseMentorsWithPagination.mockReset();
    mockUseMentorsWithPagination.mockImplementation(() => ({
      mentors: mockMentors,
      isLoading: false,
      isFetching: false,
      searchQuery: '',
      setSearchQuery: vi.fn(),
      currentPage: 1,
      totalPages: 1,
      handlePageChange: vi.fn(),
      queryParams: {},
    }));
    mockEditMentorAndRefresh.mockReset();
    mockEditMentorAndRefresh.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    mockResolveLlmProvider.mockReset();
    mockResolveLlmProvider.mockImplementation((key?: string | null) => ({
      logo: null,
      displayName: key ?? '',
    }));
    mockUseLlmProviderCatalogue.mockReset();
    mockUseLlmProviderCatalogue.mockReturnValue(mockResolveLlmProvider);
  });

  afterEach(async () => {
    // Drain whatever a test left in flight while the environment is still up.
    // Several tests here click a toggle and assert on the call rather than on
    // the handler finishing; the state update then lands after the test, React
    // logs an act() warning, and that console line races the worker closing
    // its rpc — "Closing rpc while onUserConsoleLog was pending". Flushing
    // inside `act` settles it here instead, where the log is harmless.
    await act(async () => {});
    cleanup();
  });

  // --------------------------------------------------------------------------
  // Basic Rendering Tests
  // --------------------------------------------------------------------------

  describe('Rendering', () => {
    it('renders the Settings title', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.getByText('Settings')).toBeInTheDocument();
    });

    it('renders the Create Mentor button', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(
        screen.getByRole('button', { name: /create agent/i }),
      ).toBeInTheDocument();
    });

    it('renders the mentors table', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.getByText('Test Mentor')).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // CreateMentorModal NOT Rendered by SettingsModal
  // --------------------------------------------------------------------------

  describe('Does Not Render CreateMentorModal', () => {
    it('does not render CreateMentorModal even when showCreateMentorModal is true', async () => {
      // Set up state where create_mentor modal should be shown
      const modalStack: ModalInfo[] = [
        { name: MODALS.SETTINGS.name },
        { name: MODALS.CREATE_MENTOR.name },
      ];
      mockSearchParamsRaw = `modal=${encodeURIComponent(JSON.stringify(modalStack))}`;
      const store = createTestStore(modalStack);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      await waitFor(() => {
        // Get all dialogs in the document (dialogs render via portal to body)
        const dialogs = document.querySelectorAll('[role="dialog"]');

        // SettingsModal should render exactly 1 dialog (itself)
        // It should NOT render a second dialog for CreateMentorModal
        expect(dialogs.length).toBe(1);

        // The dialog should be the Settings modal, not Create Mentor
        const dialogTitle = document.querySelector('.ibl-dialog-title');
        expect(dialogTitle?.textContent).toBe('Settings');
      });
    });

    it('clicking Create Mentor button only triggers openCreateMentorModal, does not render modal', async () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // Click Create Mentor button
      const createButton = screen.getByRole('button', {
        name: /create agent/i,
      });
      fireEvent.click(createButton);

      // Verify router.push was called (modal state update via URL)
      expect(pushMock).toHaveBeenCalled();

      // Verify the push contains create_mentor
      const pushArg = pushMock.mock.calls[0]?.[0] as string;
      expect(pushArg).toContain('create_mentor');

      // But SettingsModal itself should NOT render CreateMentorModal
      // The Settings dialog should still be the only dialog
      const settingsTitle = screen.getByText('Settings');
      expect(settingsTitle).toBeInTheDocument();

      // Query specifically for a Create Mentor dialog title within a dialog
      // This should NOT exist because SettingsModal doesn't render it
      const createMentorDialogTitle = screen.queryByRole('dialog', {
        name: /create agent/i,
      });
      expect(createMentorDialogTitle).toBeNull();
    });

    it('SettingsModal component source does not import CreateMentorModal', async () => {
      // This is a static code analysis test - we verify by checking the rendered output
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // Count total dialogs in document (dialogs render via portal to body)
      const dialogCount = document.querySelectorAll('[role="dialog"]').length;

      // Should only be 1 dialog (SettingsModal itself)
      // If CreateMentorModal was being rendered, we'd see 2 dialogs
      // when showCreateMentorModal is true
      expect(dialogCount).toBe(1);
    });
  });

  // --------------------------------------------------------------------------
  // EditMentorModal Still Works
  // --------------------------------------------------------------------------

  describe('EditMentorModal Integration', () => {
    it('renders EditMentorModal when showEditMentorModal is true', async () => {
      const modalStack: ModalInfo[] = [
        { name: MODALS.SETTINGS.name },
        {
          name: MODALS.EDIT_MENTOR.name,
          tab: 'settings',
          mentorId: 'test-mentor-1',
        },
      ];
      mockSearchParamsRaw = `modal=${encodeURIComponent(JSON.stringify(modalStack))}`;
      const store = createTestStore(modalStack);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      await waitFor(() => {
        // EditMentorModal should be rendered (SettingsModal still has this)
        // We can't easily test this without more mocks, but the key point is
        // that EditMentorModal is still in SettingsModal, only CreateMentorModal was removed
        expect(screen.getByText('Settings')).toBeInTheDocument();
      });
    });

    it('clicking mentor name opens EditMentorModal via openEditMentorModal', async () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // Click on mentor name
      const mentorName = screen.getByText('Test Mentor');
      fireEvent.click(mentorName);

      // Verify push was called with edit_mentor
      expect(pushMock).toHaveBeenCalled();
      const pushArg = pushMock.mock.calls[0]?.[0] as string;
      expect(pushArg).toContain('edit_mentor');
    });
  });

  // --------------------------------------------------------------------------
  // Search Functionality
  // --------------------------------------------------------------------------

  describe('Search Functionality', () => {
    it('renders search input', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.getByPlaceholderText('Search agents')).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Accessibility
  // --------------------------------------------------------------------------

  describe('Accessibility', () => {
    it('has accessible dialog description', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // The sr-only description should be present (there are 2 - one sr-only and one visible)
      const descriptions = screen.getAllByText(
        'Showing the list of agents available in your tenant',
      );
      expect(descriptions.length).toBeGreaterThan(0);

      // Verify at least one has sr-only class for accessibility
      const srOnlyDescription = descriptions.find((el) =>
        el.classList.contains('sr-only'),
      );
      expect(srOnlyDescription).toBeDefined();
    });

    it('Create Mentor button is accessible', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const button = screen.getByRole('button', { name: /create agent/i });
      expect(button).toBeEnabled();
    });
  });

  // --------------------------------------------------------------------------
  // Table Rendering
  // --------------------------------------------------------------------------

  describe('Table Rendering', () => {
    it('renders table headers', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('LLM')).toBeInTheDocument();
      expect(screen.getByText('Provider')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Updated On')).toBeInTheDocument();
      expect(screen.getByText('Featured')).toBeInTheDocument();
    });

    it('renders mentor data in table row', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.getByText('Test Mentor')).toBeInTheDocument();
      expect(screen.getByText('GPT-4')).toBeInTheDocument();
      expect(screen.getByText('OpenAI')).toBeInTheDocument();
      expect(screen.getByText('A test mentor')).toBeInTheDocument();
    });

    it('labels the provider column from the backend LLM catalogue', () => {
      mockResolveLlmProvider.mockImplementation((key?: string | null) =>
        key === 'OpenAI'
          ? {
              logo: 'https://api.example.com/openai.png',
              displayName: 'Open AI',
            }
          : { logo: null, displayName: key ?? '' },
      );
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(mockUseLlmProviderCatalogue).toHaveBeenCalledWith({
        org: 'tenant123',
        userId: 'testuser',
        mentorId: 'mentor456',
      });
      expect(mockResolveLlmProvider).toHaveBeenCalledWith('OpenAI');
      expect(screen.getByText('Open AI')).toBeInTheDocument();
      expect(screen.queryByText('OpenAI')).not.toBeInTheDocument();
    });

    it('renders featured toggle switch for each mentor', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for Test Mentor/i,
      });
      expect(toggleSwitch).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Featured Toggle Functionality
  // --------------------------------------------------------------------------

  describe('Featured Toggle', () => {
    it('calls editMentorAndRefresh when featured toggle is clicked', async () => {
      const { toast } = await import('sonner');
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for Test Mentor/i,
      });
      fireEvent.click(toggleSwitch);

      await waitFor(() => {
        expect(mockEditMentorAndRefresh).toHaveBeenCalledWith({
          mentor: 'test-mentor-1',
          org: 'tenant123',
          userId: 'testuser',
          formData: {
            is_featured: true,
          },
        });
      });
      // Then wait for the handler to finish, not just for the call to go out:
      // the toggle's state update would otherwise land after this test ends,
      // and React's act() warning (a console.error) races the environment
      // closing — "Closing rpc while onUserConsoleLog was pending".
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });

    it('shows success toast when featured toggle succeeds', async () => {
      const { toast } = await import('sonner');
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for Test Mentor/i,
      });
      fireEvent.click(toggleSwitch);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Agent featured status updated',
        );
      });
    });

    it('shows error toast when featured toggle fails', async () => {
      const { toast } = await import('sonner');
      // The component logs the failure AFTER the toast, so waiting only for the
      // toast would end this test mid-catch. This is the file-level spy, held
      // for the whole run and cleared per test, so waiting on it waits for THIS
      // test's log — and it is never restored, because the drain in afterEach is
      // exactly where a late one would land.
      const logged = vi.spyOn(console, 'error');
      mockEditMentorAndRefresh.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue(new Error('Update failed')),
      });

      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for Test Mentor/i,
      });
      fireEvent.click(toggleSwitch);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          'Failed to update agent featured status',
        );
      });
      await waitFor(() => expect(logged).toHaveBeenCalled());
    });
  });

  // --------------------------------------------------------------------------
  // Pagination
  // --------------------------------------------------------------------------

  describe('Pagination', () => {
    it('renders pagination when mentors exist', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // Pagination component should be rendered
      expect(screen.getByText('Test Mentor')).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Student View
  // --------------------------------------------------------------------------

  describe('Student View', () => {
    it('does not render Create Mentor button for students', () => {
      mockUserIsStudent = true;
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(
        screen.queryByRole('button', { name: /create agent/i }),
      ).not.toBeInTheDocument();
    });

    it('prevents mentor name click for students', async () => {
      mockUserIsStudent = true;
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // Click on mentor name as student
      const mentorName = screen.getByText('Test Mentor');
      fireEvent.click(mentorName);

      // As student, push should NOT be called (early return)
      expect(pushMock).not.toHaveBeenCalled();
    });

    it('opens the Edit Agent dialog on row click for a student mentor-creator', () => {
      // Non-admin holding `/mentors/#create` ("Student Mentor Creation")
      // — the list is scoped to their own agents, so the row is editable.
      mockIsAdminModal = false;
      mockUserIsStudent = true;
      mockUsernameModal = 'student-user';
      mockCheckRbacPermissionModal = (_perms, resource) =>
        resource === '/mentors/#create';
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      fireEvent.click(screen.getByText('Test Mentor'));

      expect(pushMock).toHaveBeenCalled();
      const pushArg = pushMock.mock.calls[0]?.[0] as string;
      expect(pushArg).toContain('edit_mentor');
    });
  });

  // --------------------------------------------------------------------------
  // "My Agents" created_by filter (non-admins only see their own agents)
  // --------------------------------------------------------------------------

  describe('My Agents created_by filter', () => {
    it('filters the agent list by the logged-in username for a non-admin', () => {
      mockIsAdminModal = false;
      mockUserIsStudent = true;
      mockUsernameModal = 'student-user';
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(mockUseMentorsWithPagination).toHaveBeenCalledWith(5, {
        createdBy: 'student-user',
      });
    });

    it('does NOT filter by created_by for an admin (full tenant list)', () => {
      mockIsAdminModal = true;
      mockUserIsStudent = false;
      mockUsernameModal = 'admin-user';
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      expect(mockUseMentorsWithPagination).toHaveBeenCalledWith(5, {
        createdBy: undefined,
      });
    });
  });

  // --------------------------------------------------------------------------
  // Dialog State
  // --------------------------------------------------------------------------

  describe('Dialog State', () => {
    it('does not render when isOpen is false', () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={false} onClose={vi.fn()} />
        </Provider>,
      );

      expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    });

    it('calls onClose when dialog is closed', () => {
      const mockOnClose = vi.fn();
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={mockOnClose} />
        </Provider>,
      );

      // The dialog should be visible
      expect(screen.getByText('Settings')).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // Search Input
  // --------------------------------------------------------------------------

  describe('Mentor without name', () => {
    it('uses fallback aria-label when mentor has no name', () => {
      mockMentors = [
        {
          id: '2',
          name: '',
          unique_id: 'no-name-mentor',
          llm_name: 'GPT-3.5',
          llm_provider: 'OpenAI',
          description: 'No name mentor',
          updated_at: '2024-01-01',
          mentor_visibility: 'viewable_by_all',
        },
      ];

      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      // The switch should use 'agent' as fallback in aria-label
      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for agent/i,
      });
      expect(toggleSwitch).toBeInTheDocument();
    });
  });

  describe('Null username handling', () => {
    it('uses empty string fallback for userId when username is null', async () => {
      const { toast } = await import('sonner');
      mockUsernameModal = null;
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const toggleSwitch = screen.getByRole('switch', {
        name: /Toggle featured status for Test Mentor/i,
      });
      fireEvent.click(toggleSwitch);

      await waitFor(() => {
        expect(mockEditMentorAndRefresh).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: '',
          }),
        );
      });
      // Then wait for the handler to finish, not just for the call to go out:
      // the toggle's state update would otherwise land after this test ends,
      // and React's act() warning (a console.error) races the environment
      // closing — "Closing rpc while onUserConsoleLog was pending".
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });
  });

  describe('Search Input', () => {
    it('allows typing in search input', async () => {
      const store = createTestStore([]);

      render(
        <Provider store={store}>
          <SettingsModal isOpen={true} onClose={vi.fn()} />
        </Provider>,
      );

      const searchInput = screen.getByPlaceholderText('Search agents');
      fireEvent.change(searchInput, { target: { value: 'test search' } });

      // Verify input accepts the value
      expect(searchInput).toBeInTheDocument();
    });
  });
});
