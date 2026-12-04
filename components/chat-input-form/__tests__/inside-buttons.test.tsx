import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
  within,
} from '@testing-library/react';
import {
  COWORK_SETUP_RESUME_WINDOW_MS,
  coworkSetupPending,
  writeCoworkSetupPending,
} from '@/lib/cowork-approvals';
import userEvent from '@testing-library/user-event';
import { InsideButtons } from '../inside-buttons';

vi.mock('@/components/icons/svg-icons', () => ({
  DeepSearchIcon: ({ className }: { className?: string }) => (
    <svg data-testid="deep-search-icon" className={className} />
  ),
  CanvasIcon: ({ className }: { className?: string }) => (
    <svg data-testid="canvas-icon" className={className} />
  ),
}));

vi.mock('../memory-button', () => ({
  MemoryButton: () => <button data-testid="memory-button">Memory</button>,
}));

// MemoryMenu pulls mentor context from next/navigation; stub it so the hidden
// Memory popover can open without a router. The merged inside-buttons opens
// this menu instead of calling onOptionClick for the Memory item.
vi.mock('../memory-menu', () => ({
  MemoryMenu: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="memory-menu">
      Memory Menu
      <button data-testid="memory-menu-close" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));

// Mock hooks that require Redux Provider
vi.mock('@/hooks/use-user', () => ({
  useIsAdmin: vi.fn(() => true),
  useLearnerMode: vi.fn(() => ({ isInstructorMode: true })),
}));

// Mock config
vi.mock('@/lib/config', () => ({
  config: {
    iblTemplateMentor: vi.fn(() => 'default-mentor'),
    iblAiUrl: vi.fn(() => 'http://localhost'),
    platformPublicKey: vi.fn(() => 'test-key'),
    useGoogleOnetap: vi.fn(() => false),
    enableAdminDebugTools: vi.fn(() => false),
  },
}));

// ---------------------------------------------------------------------------
// Desktop assistants: Code (opencode) + Cowork (Cua Driver)
// ---------------------------------------------------------------------------

// The real Code button needs Redux and the mentor route; only the Tauri gate
// around it belongs to this component.
vi.mock('../coding-mode-button', () => ({
  CodingModeButton: ({
    sessionId,
    skillSync,
    approvalsSlot,
  }: {
    sessionId?: string;
    skillSync?: { state: string };
    approvalsSlot?: HTMLElement | null;
  }) => (
    <button
      data-testid="coding-mode-button"
      data-session-id={sessionId}
      data-skill-sync={skillSync?.state}
      data-approvals-slot={approvalsSlot?.id}
    >
      Code
    </button>
  ),
}));

let mockIsTauri = false;
const mockIsTauriApp = vi.fn(() => mockIsTauri);
let mockTauriPlatform = 'linux';
vi.mock('@/types/tauri', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/types/tauri')>()),
  isTauriApp: () => mockIsTauriApp(),
  // Mirrors the real probe (Tauri + iOS/Android OS) against THIS file's
  // mocks — the original closes over its own unmocked `isTauriApp`. Reads
  // the flag directly so the Code gate's `isTauriApp` call count stays exact.
  isTauriMobile: async () =>
    mockIsTauri &&
    (mockTauriPlatform === 'ios' || mockTauriPlatform === 'android'),
  isTauriPhone: () =>
    mockIsTauri &&
    (mockTauriPlatform === 'ios' || mockTauriPlatform === 'android'),
}));

vi.mock('@tauri-apps/plugin-os', () => ({
  platform: () => mockTauriPlatform,
}));

let mockCoworkBlocker: 'flag_off' | 'no_tool_support' | 'signed_out' | null =
  null;
vi.mock('@/hooks/use-cowork-availability', () => ({
  useCoworkAvailability: () => ({
    blocker: mockCoworkBlocker,
    isLoading: false,
  }),
}));

let mockDriverAvailable = false;
let mockDriverSupported = true;
let mockUnsupportedReason: string | undefined;
let mockDriverStatus: { installed: boolean; supported: boolean } | null = null;
let mockCoworkOn = false;
let mockLocalLLMEnabled = false;
let mockModelSupportsCowork = false;
const mockGhostInstall = vi.fn();
const mockGhostStop = vi.fn();
const mockSetCoworkEnabled = vi.fn();
// Only the driver's install/stop/status come from the SDK hook: the app reads
// and asks for the macOS grants through the host itself (see mockInvoke).
vi.mock('@iblai/iblai-js/web-containers', () => ({
  useCuaDriver: () => ({
    isAvailable: mockDriverAvailable,
    isSupported: mockDriverSupported,
    unsupportedReason: mockUnsupportedReason,
    status: mockDriverStatus,
    install: () => mockGhostInstall(),
    stop: () => mockGhostStop(),
  }),
  isCoworkEnabled: () => mockCoworkOn,
  // Mirrors the real helper, which persists to localStorage.
  setCoworkEnabled: (value: boolean) => {
    localStorage.setItem('ibl_cowork_enabled', String(value));
    mockSetCoworkEnabled(value);
  },
  isLocalLLMEnabled: () => mockLocalLLMEnabled,
  getLocalLLMModel: () => 'llama3.2',
  modelSupportsCowork: () => mockModelSupportsCowork,
}));

let mockHasRemoteAi = false;
let mockInExtensionPanel = false;
vi.mock('@/hooks/use-in-extension-panel', () => ({
  useInExtensionPanel: () => mockInExtensionPanel,
}));
vi.mock('@iblai/iblai-js/web-utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@iblai/iblai-js/web-utils')>()),
  hasRemoteAiConfig: () => mockHasRemoteAi,
}));

const mockToastWarning = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastInfo = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    warning: (...args: unknown[]) => mockToastWarning(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
    info: (...args: unknown[]) => mockToastInfo(...args),
  },
}));

const CHECK_ACCESSIBILITY =
  'plugin:macos-permissions|check_accessibility_permission';
const CHECK_SCREEN_RECORDING =
  'plugin:macos-permissions|check_screen_recording_permission';
// The macOS grants as the host reports them. `null` is the default because it
// is what every non-macOS host gives — the plugin is absent there, so the check
// rejects, which means "does not apply". Only an explicit `false` is denied.
let mockAccessibilityGrant: boolean | null = null;
let mockScreenRecordingGrant: boolean | null = null;
// Commands an older desktop build does not have yet; they reject.
let mockMissingCommands: string[] = [];
// When set, `request_cowork_permission` waits for it, like macOS waiting on
// the user.
let mockPermissionRequestHeld: Promise<void> | null = null;
const mockInvoke = vi.fn(
  async (cmd: string, _args?: Record<string, unknown>): Promise<unknown> => {
    if (mockMissingCommands.includes(cmd)) {
      throw new Error(`unknown command ${cmd}`);
    }
    if (cmd === CHECK_ACCESSIBILITY || cmd === CHECK_SCREEN_RECORDING) {
      const grant =
        cmd === CHECK_ACCESSIBILITY
          ? mockAccessibilityGrant
          : mockScreenRecordingGrant;
      if (grant === null) throw new Error('not macOS');
      return grant;
    }
    if (cmd === 'request_cowork_permission' && mockPermissionRequestHeld) {
      await mockPermissionRequestHeld;
    }
    return undefined;
  },
);
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (cmd: string, args?: Record<string, unknown>) =>
    mockInvoke(cmd, args),
}));

const invoked = (cmd: string) =>
  mockInvoke.mock.calls.filter(([called]) => called === cmd);
/** Every call that could put a macOS alert or System Settings in front of the user. */
const macOSAsks = () =>
  mockInvoke.mock.calls.filter(([cmd]) =>
    /request|open_privacy_settings/.test(cmd),
  );

// Import mocked modules for testing
import { useIsAdmin, useLearnerMode } from '@/hooks/use-user';

describe('InsideButtons', () => {
  const mockOnOptionClick = vi.fn();

  const defaultProps = {
    activeOptions: [],
    onOptionClick: mockOnOptionClick,
    deepResearch: true,
    studyMode: false,
    artifactsEnabled: false,
    containerWidth: 1000,
    codeApprovalsSlot: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mocks to default values
    (useIsAdmin as ReturnType<typeof vi.fn>).mockReturnValue(true);
    (useLearnerMode as ReturnType<typeof vi.fn>).mockReturnValue({
      isInstructorMode: true,
    });
    // Browser defaults: neither desktop assistant is offered, so the tool-list
    // tests below see only the responsive buttons.
    mockIsTauri = false;
    mockDriverAvailable = false;
    mockTauriPlatform = 'linux';
    mockDriverSupported = true;
    mockUnsupportedReason = undefined;
    mockDriverStatus = null;
    mockCoworkBlocker = null;
    mockCoworkOn = false;
    mockLocalLLMEnabled = false;
    mockModelSupportsCowork = false;
    mockAccessibilityGrant = null;
    mockScreenRecordingGrant = null;
    mockMissingCommands = [];
    mockPermissionRequestHeld = null;
    mockHasRemoteAi = false;
    mockInExtensionPanel = false;
    localStorage.clear();
  });

  describe('rendering', () => {
    it('should render Canvas button when artifactsEnabled is true', () => {
      render(<InsideButtons {...defaultProps} artifactsEnabled={true} />);
      expect(screen.getByText('Canvas')).toBeInTheDocument();
    });

    it('should render Deep Research button when deepResearch is true', () => {
      render(<InsideButtons {...defaultProps} deepResearch={true} />);
      expect(screen.getByText('Deep Research')).toBeInTheDocument();
    });

    it('should not render Deep Research button when deepResearch is false', () => {
      render(<InsideButtons {...defaultProps} deepResearch={false} />);
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
    });

    it('should render Study Mode button when studyMode is true', () => {
      render(
        <InsideButtons
          {...defaultProps}
          studyMode={true}
          containerWidth={1000}
        />,
      );
      expect(screen.getByText('Study Mode')).toBeInTheDocument();
    });

    it('should not render Study Mode button when studyMode is false', () => {
      render(
        <InsideButtons
          {...defaultProps}
          studyMode={false}
          containerWidth={1000}
        />,
      );
      expect(screen.queryByText('Study Mode')).not.toBeInTheDocument();
    });

    it('should render all enabled buttons when container is wide', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={1000}
        />,
      );

      expect(screen.getByText('Canvas')).toBeInTheDocument();
      expect(screen.getByText('Deep Research')).toBeInTheDocument();
    });

    it('should render MemoryButton when memoryEnabled is true and user is authenticated', () => {
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username="testuser"
          containerWidth={1000}
        />,
      );

      expect(screen.getByTestId('memory-button')).toBeInTheDocument();
    });

    it('should not render MemoryButton when user is not authenticated', () => {
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username=""
          containerWidth={1000}
        />,
      );

      expect(screen.queryByTestId('memory-button')).not.toBeInTheDocument();
    });

    it('should not render MemoryButton in embed mode', () => {
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          embedMode={true}
          containerWidth={1000}
        />,
      );

      expect(screen.queryByTestId('memory-button')).not.toBeInTheDocument();
    });
  });

  describe('Memory button private-mode gating', () => {
    it('renders MemoryButton inline when isPrivate is false (incognito off)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username="testuser"
          isPrivate={false}
          containerWidth={1000}
        />,
      );

      expect(screen.getByTestId('memory-button')).toBeInTheDocument();
    });

    it('hides MemoryButton inline when isPrivate is true (incognito active)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username="testuser"
          isPrivate={true}
          containerWidth={1000}
        />,
      );

      expect(screen.queryByTestId('memory-button')).not.toBeInTheDocument();
    });

    it('hides Memory from the overflow dropdown when isPrivate is true', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username="testuser"
          isPrivate={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      await user.click(screen.getByText('•••').closest('button')!);
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      const memoryItem = screen
        .getAllByRole('menuitem')
        .find((item) => item.textContent?.includes('Memory'));
      expect(memoryItem).toBeUndefined();
    });
  });

  describe('button interactions', () => {
    it('should call onOptionClick with CANVAS when Canvas button is clicked', async () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      expect(canvasButton).toBeInTheDocument();
      fireEvent.click(canvasButton!);

      expect(mockOnOptionClick).toHaveBeenCalledWith('canvas');
    });

    it('should call onOptionClick with DEEP_RESEARCH when Deep Research button is clicked', async () => {
      render(<InsideButtons {...defaultProps} containerWidth={1000} />);

      const deepResearchButton = screen
        .getByText('Deep Research')
        .closest('button');
      expect(deepResearchButton).toBeInTheDocument();
      fireEvent.click(deepResearchButton!);

      expect(mockOnOptionClick).toHaveBeenCalledWith('deep-research');
    });

    it('should call onOptionClick with STUDY_MODE when Study Mode button is clicked', async () => {
      render(
        <InsideButtons
          {...defaultProps}
          studyMode={true}
          containerWidth={1000}
        />,
      );

      const studyModeButton = screen.getByText('Study Mode').closest('button');
      expect(studyModeButton).toBeInTheDocument();
      fireEvent.click(studyModeButton!);

      expect(mockOnOptionClick).toHaveBeenCalledWith('study-mode');
    });

    it('should prevent default and stop propagation on button click', async () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      const preventDefaultSpy = vi.spyOn(clickEvent, 'preventDefault');
      const stopPropagationSpy = vi.spyOn(clickEvent, 'stopPropagation');

      canvasButton!.dispatchEvent(clickEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
      expect(stopPropagationSpy).toHaveBeenCalled();
    });
  });

  describe('active state styling', () => {
    it('should apply active styling when Canvas is active', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      // When artifactsEnabled is true, button should have active styling
      expect(canvasButton).toHaveClass('text-[#38A1E5]');
    });

    // Regression: e2e (ChatPage.isCanvasToolActive) reads aria-pressed. The
    // inactive pill's `hover:bg-[#F5F8FF]` contains the active `bg-[#F5F8FF]`
    // token as a substring, so a class-based check reported "on" while the
    // tool was off and journey 71 never enabled Canvas.
    it('exposes the Canvas on/off state as aria-pressed', () => {
      const { rerender } = render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={false}
          containerWidth={1000}
        />,
      );
      const inactive = screen.getByText('Canvas').closest('button');
      expect(inactive).toHaveAttribute('aria-pressed', 'false');
      expect(inactive?.className).toContain('hover:bg-[#F5F8FF]');

      rerender(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );
      expect(screen.getByText('Canvas').closest('button')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('should apply active styling when Deep Research is in activeOptions', () => {
      render(
        <InsideButtons
          {...defaultProps}
          activeOptions={['deep-research']}
          containerWidth={1000}
        />,
      );

      const deepResearchButton = screen
        .getByText('Deep Research')
        .closest('button');
      expect(deepResearchButton).toHaveClass('text-[#38A1E5]');
    });

    it('should apply active styling when Study Mode is in activeOptions', () => {
      render(
        <InsideButtons
          {...defaultProps}
          studyMode={true}
          activeOptions={['study-mode']}
          containerWidth={1000}
        />,
      );

      const studyModeButton = screen.getByText('Study Mode').closest('button');
      expect(studyModeButton).toHaveClass('text-[#38A1E5]');
    });

    it('should not apply active styling when Study Mode is not in activeOptions', () => {
      render(
        <InsideButtons
          {...defaultProps}
          studyMode={true}
          activeOptions={[]}
          containerWidth={1000}
        />,
      );

      const studyModeButton = screen.getByText('Study Mode').closest('button');
      expect(studyModeButton).not.toHaveClass('text-[#38A1E5]');
    });

    it('should show X icon when button is active', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      // Check for X icon in active button
      const xIcon = canvasButton?.querySelector('.ml-1');
      expect(xIcon).toBeInTheDocument();
    });

    it('should prevent default and stop propagation when X icon is clicked', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      const xIcon = canvasButton?.querySelector('.ml-1') as SVGElement | null;
      expect(xIcon).toBeInTheDocument();

      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      const preventDefaultSpy = vi.spyOn(clickEvent, 'preventDefault');
      const stopPropagationSpy = vi.spyOn(clickEvent, 'stopPropagation');

      xIcon?.dispatchEvent(clickEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
      expect(stopPropagationSpy).toHaveBeenCalled();
    });
  });

  describe('responsive behavior', () => {
    it('should show inactive buttons in dropdown when containerWidth is less than 600', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={false}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      // Inactive buttons should be in dropdown
      expect(screen.queryByText('Canvas')).not.toBeInTheDocument();
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
      // Should show more options button
      expect(screen.getByText('•••')).toBeInTheDocument();
    });

    it('should collapse active buttons into the dropdown on mobile (<600)', () => {
      // Regression for #1533: active pills used to render inline at <600
      // and overflow the row when multiple tools were active.
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      // Neither active Canvas nor inactive Deep Research is inline.
      expect(screen.queryByText('Canvas')).not.toBeInTheDocument();
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
      // Only the ••• overflow trigger is rendered inline.
      expect(screen.getByText('•••')).toBeInTheDocument();
    });

    it('should collapse all tool buttons into the dropdown on tablet (600-800)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={700}
        />,
      );

      // No inline pills, just the overflow trigger.
      expect(screen.queryByText('Canvas')).not.toBeInTheDocument();
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
      expect(screen.getByText('•••')).toBeInTheDocument();
    });

    it('should show all buttons when containerWidth is 800 or more', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={1000}
        />,
      );

      expect(screen.getByText('Canvas')).toBeInTheDocument();
      expect(screen.getByText('Deep Research')).toBeInTheDocument();
      // No dropdown menu
      expect(screen.queryByText('•••')).not.toBeInTheDocument();
    });
  });

  describe('dropdown menu', () => {
    it('should render dropdown trigger when hidden buttons exist', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      expect(moreButton).toBeInTheDocument();
      expect(moreButton).toHaveAttribute('aria-haspopup', 'menu');
    });
  });

  describe('button type attribute', () => {
    it('should have type="button" to prevent form submission', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      expect(canvasButton).toHaveAttribute('type', 'button');
    });
  });

  describe('empty state', () => {
    it('should render empty when no buttons are enabled', () => {
      const { container } = render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={false}
          deepResearch={false}
          containerWidth={1000}
        />,
      );

      // Only Canvas is rendered since it always shows (isEnabled: true)
      // But with artifactsEnabled false, no buttons should show
      // Container should be empty or only have the relative wrapper
      expect(container.querySelector('.flex.items-center')).toBeInTheDocument();
    });
  });

  describe('icons', () => {
    it('should render CanvasIcon for Canvas button', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          containerWidth={1000}
        />,
      );
      expect(screen.getByTestId('canvas-icon')).toBeInTheDocument();
    });

    it('should render DeepSearchIcon for Deep Research button', () => {
      render(
        <InsideButtons
          {...defaultProps}
          deepResearch={true}
          containerWidth={1000}
        />,
      );
      expect(screen.getByTestId('deep-search-icon')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should have accessible more options button with sr-only text', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      expect(screen.getByText('More options')).toHaveClass('sr-only');
    });
  });

  describe('tablet responsive behavior (600-800px)', () => {
    it('should hide all enabled tool buttons in the dropdown on tablet (multiple inactives)', () => {
      // Both Canvas and Deep Research enabled, both inactive.
      // Pre-#1533 the first inactive used to sneak inline; now everything
      // below 800px lives in the dropdown.
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={false} // Canvas isActive = false, isEnabled = true
          deepResearch={true} // Deep Research isEnabled = true
          activeOptions={[]} // Neither is active
          containerWidth={700} // Tablet width
        />,
      );

      // Nothing inline.
      expect(screen.queryByText('Canvas')).not.toBeInTheDocument();
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
      expect(screen.getByText('•••')).toBeInTheDocument();
    });

    it('should hide active tool buttons in the dropdown on tablet', () => {
      // Canvas: artifactsEnabled=true means isActive=true.
      // Deep Research: not in activeOptions, so isActive=false.
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          activeOptions={[]}
          containerWidth={700}
        />,
      );

      // Active Canvas is NOT rendered as an inline pill (this is the bug fix).
      expect(screen.queryByText('Canvas')).not.toBeInTheDocument();
      expect(screen.queryByText('Deep Research')).not.toBeInTheDocument();
      expect(screen.getByText('•••')).toBeInTheDocument();
    });
  });

  describe('dropdown menu interactions', () => {
    it('should have dropdown trigger when hidden buttons exist', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      expect(moreButton).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('should show hidden buttons in dropdown menu when opened', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      await user.click(moreButton!);

      // Dropdown should be open with Deep Research inside
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });
    });

    it('should call onOptionClick when dropdown item is clicked', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      await user.click(moreButton!);

      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      // Find and click the menu item
      const menuItems = screen.getAllByRole('menuitem');
      await user.click(menuItems[0]);

      expect(mockOnOptionClick).toHaveBeenCalled();
    });

    it('should show icon in dropdown menu items', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      await user.click(moreButton!);

      await waitFor(() => {
        expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(0);
        // Deep Research icon should be in the menu item
        expect(screen.getByTestId('deep-search-icon')).toBeInTheDocument();
      });
    });
  });

  describe('single button edge case', () => {
    it('should render single button without dropdown when only one button exists and width > minButtonWidth', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={false}
          deepResearch={false}
          containerWidth={200}
        />,
      );

      // With only Canvas enabled (deepResearch=false) and width > 120, should show button without dropdown
      expect(screen.getByText('Canvas')).toBeInTheDocument();
      expect(screen.queryByText('•••')).not.toBeInTheDocument();
    });
  });

  describe('disabled state', () => {
    it('should disable all buttons when disabled prop is true', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={1000}
          disabled={true}
        />,
      );

      const canvasButton = screen.getByText('Canvas').closest('button');
      const deepResearchButton = screen
        .getByText('Deep Research')
        .closest('button');

      expect(canvasButton).toBeDisabled();
      expect(deepResearchButton).toBeDisabled();
    });

    it('should disable more options button when disabled prop is true', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          containerWidth={500}
          disabled={true}
        />,
      );

      const moreButton = screen.getByText('•••').closest('button');
      expect(moreButton).toBeDisabled();
    });
  });

  describe('Prompts button', () => {
    const mockOnOpenPromptGallery = vi.fn();

    it('should render Prompts button when promptsIsEnabled is true and not in embed mode', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      expect(screen.getByText('Prompts')).toBeInTheDocument();
    });

    it('should NOT render Prompts button when in embed mode', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={true}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      expect(screen.queryByText('Prompts')).not.toBeInTheDocument();
    });

    it('should NOT render Prompts button when promptsIsEnabled is false', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={false}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      expect(screen.queryByText('Prompts')).not.toBeInTheDocument();
    });

    it('should call onOpenPromptGallery when Prompts button is clicked', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      const button = screen.getByText('Prompts').closest('button');
      fireEvent.click(button!);
      expect(mockOnOpenPromptGallery).toHaveBeenCalled();
    });

    it('should render Terminal icon for Prompts button', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      const button = screen.getByText('Prompts').closest('button');
      const icon = button?.querySelector('.lucide-terminal');
      expect(icon).toBeInTheDocument();
    });

    it('should never show X icon for Prompts (isActive is always false)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      const button = screen.getByText('Prompts').closest('button');
      const xIcon = button?.querySelector('.ml-1');
      expect(xIcon).not.toBeInTheDocument();
    });

    it('should render Prompts as the second button (after Canvas)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          onOpenPromptGallery={mockOnOpenPromptGallery}
          containerWidth={1000}
        />,
      );
      const buttons = screen.getAllByRole('button');
      const buttonTexts = buttons.map((btn) =>
        btn.textContent?.replace(/[×✕]/g, '').trim(),
      );
      const canvasIndex = buttonTexts.indexOf('Canvas');
      const promptsIndex = buttonTexts.indexOf('Prompts');
      expect(promptsIndex).toBe(canvasIndex + 1);
    });

    it('should handle missing onOpenPromptGallery gracefully', () => {
      render(
        <InsideButtons
          {...defaultProps}
          promptsIsEnabled={true}
          embedMode={false}
          containerWidth={1000}
        />,
      );
      const button = screen.getByText('Prompts').closest('button');
      // Should not throw when clicked without onOpenPromptGallery
      expect(() => fireEvent.click(button!)).not.toThrow();
    });
  });

  describe('dropdown active-state styling (#1533)', () => {
    it('renders active styling on an active Canvas item inside the dropdown at width 500', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          activeOptions={['canvas']}
          containerWidth={500}
        />,
      );

      await user.click(screen.getByText('•••').closest('button')!);
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      const canvasItem = screen
        .getAllByRole('menuitem')
        .find((item) => item.textContent?.includes('Canvas'))!;
      expect(canvasItem).toBeTruthy();
      // DropdownMenuItem active className branch.
      expect(canvasItem.className).toContain('bg-[#F5F8FF]');
      expect(canvasItem.className).toContain('text-[#38A1E5]');
      // Icon active span branch.
      const iconSpan = canvasItem.querySelector('span.text-\\[\\#38A1E5\\]');
      expect(iconSpan).not.toBeNull();
      // The icon takes that span's blue: the menu item's own grey for
      // uncoloured icons is replaced, not left to win over it.
      expect(canvasItem.className).toContain(
        "[&_svg:not([class*='text-'])]:text-current",
      );
      expect(canvasItem.className).not.toContain(':text-muted-foreground');
      // Trailing Check icon.
      expect(canvasItem.querySelector('svg.lucide-check')).not.toBeNull();
    });

    it('row-overflow repro: Canvas + Deep Research both active at width 500 stay out of the inline row', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          activeOptions={['canvas', 'deep-research']}
          containerWidth={500}
        />,
      );

      // The inline row contains only the ••• overflow trigger.
      const inlineRow = container.querySelector(
        'div.relative.flex.items-center.gap-1\\.5',
      )!;
      expect(inlineRow).not.toBeNull();
      const inlineButtons = inlineRow.querySelectorAll('button');
      expect(inlineButtons).toHaveLength(1);
      expect(inlineButtons[0].textContent).toContain('•••');
      // Both tools live in the dropdown with active markers.
      await user.click(screen.getByText('•••').closest('button')!);
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });
      const items = screen.getAllByRole('menuitem');
      const canvasItem = items.find((i) => i.textContent?.includes('Canvas'))!;
      const deepResearchItem = items.find((i) =>
        i.textContent?.includes('Deep Research'),
      )!;
      expect(canvasItem.querySelector('svg.lucide-check')).not.toBeNull();
      expect(deepResearchItem.querySelector('svg.lucide-check')).not.toBeNull();
    });

    it('regression guard: at desktop width 1000 both active tools render inline (no overflow trigger)', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          deepResearch={true}
          activeOptions={['canvas', 'deep-research']}
          containerWidth={1000}
        />,
      );
      expect(screen.getByText('Canvas')).toBeInTheDocument();
      expect(screen.getByText('Deep Research')).toBeInTheDocument();
      expect(screen.queryByText('•••')).not.toBeInTheDocument();
    });

    it('opens the Memory popover menu when its dropdown item is clicked', async () => {
      // Memory is enabled, so it lands in the dropdown at width 500.
      // Clicking it should NOT call onOptionClick — it opens the MemoryMenu
      // popover instead (setHiddenMemoryPopoverOpen(true)).
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          memoryEnabled={true}
          username="alice"
          containerWidth={500}
        />,
      );

      await user.click(screen.getByText('•••').closest('button')!);
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      const memoryItem = screen
        .getAllByRole('menuitem')
        .find((item) => item.textContent?.includes('Memory'))!;
      expect(memoryItem).toBeTruthy();
      await user.click(memoryItem);

      // The popover-backed MemoryMenu opens; the tool-toggle handler is not used.
      await waitFor(() => {
        expect(screen.getByTestId('memory-menu')).toBeInTheDocument();
      });
      expect(mockOnOptionClick).not.toHaveBeenCalledWith('memory');

      // Closing the menu fires onClose → setHiddenMemoryPopoverOpen(false).
      await user.click(screen.getByTestId('memory-menu-close'));
    });
  });

  // ==========================================================================
  // Desktop assistants
  // ==========================================================================

  describe('Code button (Tauri gate)', () => {
    it('is absent in a plain browser', () => {
      render(<InsideButtons {...defaultProps} />);
      expect(
        screen.queryByTestId('coding-mode-button'),
      ).not.toBeInTheDocument();
    });

    it('renders immediately inside the desktop app and gets the chat id', () => {
      mockIsTauri = true;
      render(<InsideButtons {...defaultProps} sessionId="chat-77" />);

      expect(screen.getByTestId('coding-mode-button')).toHaveAttribute(
        'data-session-id',
        'chat-77',
      );
    });

    it('threads the skill-sync state through to the Code button', () => {
      mockIsTauri = true;
      render(
        <InsideButtons
          {...defaultProps}
          sessionId="chat-77"
          skillSync={{ state: 'error' }}
        />,
      );

      expect(screen.getByTestId('coding-mode-button')).toHaveAttribute(
        'data-skill-sync',
        'error',
      );
    });

    it('hands the Code button the composer’s spot for its approvals button', () => {
      mockIsTauri = true;
      const slot = document.createElement('div');
      slot.id = 'code-approvals-slot';
      render(<InsideButtons {...defaultProps} codeApprovalsSlot={slot} />);

      expect(screen.getByTestId('coding-mode-button')).toHaveAttribute(
        'data-approvals-slot',
        'code-approvals-slot',
      );
    });

    it('hides Code on phones for now, and stops a paired phone routing its turns there', () => {
      mockIsTauri = true;
      mockTauriPlatform = 'ios';
      localStorage.setItem('ibl_remote_code_ready', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(
        screen.queryByTestId('coding-mode-button'),
      ).not.toBeInTheDocument();
      expect(localStorage.getItem('ibl_remote_code_ready')).toBe('false');
    });

    it('appears once Tauri injects its globals after mount', () => {
      // Tauri populates window.__TAURI_INTERNALS__ some time after the remote
      // origin loads, so a mount-time read can latch false forever.
      vi.useFakeTimers();
      try {
        render(<InsideButtons {...defaultProps} />);
        expect(
          screen.queryByTestId('coding-mode-button'),
        ).not.toBeInTheDocument();

        mockIsTauri = true;
        act(() => {
          vi.advanceTimersByTime(500);
        });

        expect(screen.getByTestId('coding-mode-button')).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    it('stops polling after ten attempts in a browser', () => {
      vi.useFakeTimers();
      try {
        render(<InsideButtons {...defaultProps} />);
        // One read at mount, then one per tick.
        expect(mockIsTauriApp).toHaveBeenCalledTimes(1);

        act(() => {
          vi.advanceTimersByTime(500 * 11);
        });
        const afterGivingUp = mockIsTauriApp.mock.calls.length;
        expect(afterGivingUp).toBe(12);

        // The interval is cleared, so further time changes nothing.
        act(() => {
          vi.advanceTimersByTime(500 * 10);
        });
        expect(mockIsTauriApp).toHaveBeenCalledTimes(afterGivingUp);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  // In the Chrome extension's side panel the SAME pill is the browser driver.
  // The Cua Driver is desktop-only, so nothing here may touch it — that is the
  // regression these cover.
  describe('Cowork in the extension panel (no Cua Driver)', () => {
    beforeEach(() => {
      mockInExtensionPanel = true;
      mockHasRemoteAi = true;
    });

    it('offers Cowork even though no desktop driver is available', () => {
      render(<InsideButtons {...defaultProps} />);

      expect(screen.getByText('Cowork')).toBeInTheDocument();
    });

    // The agent's refusal is not about this machine, so it lands in the panel
    // too, where every desktop driver check is skipped.
    it.each([
      ['flag_off', 'Cowork is turned off for this agent'],
      ['no_tool_support', 'not set up to use tools'],
      ['signed_out', 'Sign in to use Cowork'],
    ] as const)(
      'disables the pill with its reason when the agent says %s',
      (blocker, reason) => {
        mockCoworkBlocker = blocker;
        render(<InsideButtons {...defaultProps} />);

        const pill = screen.getByText('Cowork').closest('button')!;
        expect(pill).toBeDisabled();
        expect(pill.getAttribute('title')).toContain(reason);
      },
    );

    // Disabled, never hidden: the pill is the only place that can say why.
    it('keeps the blocked pill on screen', () => {
      mockCoworkBlocker = 'flag_off';
      render(<InsideButtons {...defaultProps} />);

      expect(screen.getByText('Cowork')).toBeInTheDocument();
    });

    it('is absent in a plain browser', () => {
      mockInExtensionPanel = false;
      render(<InsideButtons {...defaultProps} />);

      expect(screen.queryByText('Cowork')).not.toBeInTheDocument();
    });

    it('enables from the switch with no dialog and no Cua Driver', async () => {
      const user = userEvent.setup();
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      // The pill opens the panel; the switch inside it is what enables Cowork.
      await user.click(screen.getByTestId('cowork-pill'));
      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      await user.click(
        within(screen.getByTestId('cowork-panel')).getByRole('switch'),
      );

      expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
      expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true);
      expect(localStorage.getItem('ibl_cowork_enabled')).toBe('true');
      // No OS grants and no driver fetch: the extension's permissions come from
      // its manifest, and the grant requests are Tauri commands.
      expect(macOSAsks()).toEqual([]);
      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    // What the dialog used to say, in the one place it can still be read once
    // Cowork switches itself on.
    it('states what Cowork does to the tab inside the panel', async () => {
      const user = userEvent.setup();
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));

      expect(screen.getByTestId('cowork-tab-note')).toHaveTextContent(
        /never password or payment fields/i,
      );
    });

    it('needs a session before it can be switched on', async () => {
      const user = userEvent.setup();
      mockHasRemoteAi = false;
      // An explicit off, so the click below is a real off → on.
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));
      await user.click(
        within(screen.getByTestId('cowork-panel')).getByRole('switch'),
      );

      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      expect(mockToastWarning).toHaveBeenCalled();
    });

    it('switches off without stopping a driver that was never started', async () => {
      const user = userEvent.setup();
      mockCoworkOn = true;
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));
      await user.click(
        within(screen.getByTestId('cowork-panel')).getByRole('switch'),
      );

      expect(mockSetCoworkEnabled).toHaveBeenCalledWith(false);
      expect(mockGhostStop).not.toHaveBeenCalled();
    });

    // The confirm gate in the extension fires on ANY form submission, so a plain
    // search prompted. Automatic is the default because of that; Ask Me puts the
    // card back.
    it('defaults Approvals to Automatic and says what that means', async () => {
      const user = userEvent.setup();
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));
      const panel = within(screen.getByTestId('cowork-panel'));

      expect(panel.getByRole('radio', { name: 'Automatic' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(panel.getByRole('radio', { name: 'Ask Me' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
      expect(screen.getByTestId('cowork-auto-mode-hint')).toBeInTheDocument();
    });

    it('remembers Ask Me, and says what that means instead', async () => {
      const user = userEvent.setup();
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));
      await user.click(
        within(screen.getByTestId('cowork-panel')).getByRole('radio', {
          name: 'Ask Me',
        }),
      );

      expect(localStorage.getItem('ibl_cowork_approvals')).toBe('manual');
      await waitFor(() =>
        expect(
          within(screen.getByTestId('cowork-panel')).getByRole('radio', {
            name: 'Ask Me',
          }),
        ).toHaveAttribute('aria-checked', 'true'),
      );
      expect(screen.queryByTestId('cowork-auto-mode-hint')).toBeNull();
      expect(screen.getByTestId('cowork-manual-mode-hint')).toHaveTextContent(
        /checks with you before/,
      );
    });

    it('opens on the choice already saved', async () => {
      const user = userEvent.setup();
      localStorage.setItem('ibl_cowork_approvals', 'manual');
      render(<InsideButtons {...defaultProps} />);

      await user.click(screen.getByTestId('cowork-pill'));

      expect(
        within(screen.getByTestId('cowork-panel')).getByRole('radio', {
          name: 'Ask Me',
        }),
      ).toHaveAttribute('aria-checked', 'true');
    });

    it('never reconciles a driver install in the panel', () => {
      mockCoworkOn = true;
      mockDriverStatus = { installed: false, supported: true };
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).not.toHaveBeenCalled();
    });
  });

  describe('Cowork button', () => {
    /** Cowork is offered wherever the driver is present. */
    const enableCowork = () => {
      mockDriverAvailable = true;
    };

    /** Presses the pill, then Turn On in the explanation it raises. */
    const turnOnFromConsent = async () => {
      fireEvent.click(screen.getByText('Cowork'));
      const dialog = await screen.findByTestId('cowork-setup-dialog');
      expect(dialog).toHaveAttribute('data-stage', 'consent');
      await act(async () => {
        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Turn On' }),
        );
      });
    };

    it('is absent outside the desktop app', () => {
      render(<InsideButtons {...defaultProps} />);
      expect(screen.queryByText('Cowork')).not.toBeInTheDocument();
    });

    it('renders on any desktop the driver supports', () => {
      // Cowork was macOS-only under GhostOS; the Cua Driver runs on Windows,
      // macOS and Linux, so there is no OS gate left — only session support.
      enableCowork();
      render(<InsideButtons {...defaultProps} />);
      expect(screen.getByText('Cowork').closest('button')).toBeEnabled();
    });

    it('stays visible but disabled on an unsupported session, and says why', () => {
      // The chatbox is Cowork's only surface: hiding the pill would leave the
      // user with no way to discover why the feature is missing.
      enableCowork();
      mockDriverSupported = false;
      mockUnsupportedReason = 'kde_unproven';
      render(<InsideButtons {...defaultProps} />);

      const button = screen.getByText('Cowork').closest('button')!;
      expect(button).toBeDisabled();
      expect(button.getAttribute('title')).toMatch(/KDE/);
    });

    it('cannot be toggled on an unsupported session', () => {
      enableCowork();
      mockDriverSupported = false;
      mockUnsupportedReason = 'gnome_helper_missing';
      mockHasRemoteAi = true;
      render(<InsideButtons {...defaultProps} />);

      fireEvent.click(screen.getByText('Cowork'));

      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      expect(mockGhostInstall).not.toHaveBeenCalled();
      expect(macOSAsks()).toEqual([]);
    });

    it('says the App Store build cannot run Cowork', () => {
      // The Mac App Store build is sandboxed, which blocks the grants driving
      // other apps needs. Disabled-with-a-reason, like every other refusal.
      enableCowork();
      mockDriverSupported = false;
      mockUnsupportedReason = 'sandboxed';
      render(<InsideButtons {...defaultProps} />);

      const button = screen.getByText('Cowork').closest('button')!;
      expect(button).toBeDisabled();
      expect(button.getAttribute('title')).toMatch(/App Store/);
    });

    it('installs the driver when Cowork is already on but nothing is installed', () => {
      // The bug: the ON preference persists across runs, the install does not.
      // A user whose first install failed came back to a toggle that read ON
      // with no driver behind it, and only an off/on round trip would fetch one.
      enableCowork();
      mockCoworkOn = true;
      mockDriverStatus = { installed: false, supported: true };
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).toHaveBeenCalledTimes(1);
      // Reconciling runs unattended at startup, so it must never prompt.
      expect(macOSAsks()).toEqual([]);
    });

    it('does not re-install when the driver is already there', () => {
      enableCowork();
      mockCoworkOn = true;
      mockDriverStatus = { installed: true, supported: true };
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    it('does not install before the host has reported status', () => {
      // `status` is null until the first check lands; treating unknown as
      // "not installed" would fire an install on every mount.
      enableCowork();
      mockCoworkOn = true;
      mockDriverStatus = null;
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    // The driver is fetched unattended, so the agent's refusal has to reach the
    // availability check too, not only the pill's tooltip.
    it('does not install for an agent that cannot run these tools', () => {
      enableCowork();
      mockCoworkBlocker = 'no_tool_support';
      mockCoworkOn = true;
      mockDriverStatus = { installed: false, supported: true };
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    it('does not install when Cowork is explicitly off', () => {
      enableCowork();
      mockCoworkOn = false;
      mockDriverStatus = { installed: false, supported: true };
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    it('hides Cowork entirely on Tauri mobile (a phone has no desktop to drive)', async () => {
      mockIsTauri = true;
      mockTauriPlatform = 'ios';
      mockDriverAvailable = true;
      render(<InsideButtons {...defaultProps} />);
      // The async platform check resolves after mount; the pill must then be gone.
      await waitFor(() =>
        expect(screen.queryByText('Cowork')).not.toBeInTheDocument(),
      );
    });

    it('does not default Cowork on for an unsupported session', () => {
      // The default-on pass must respect session support, not just presence.
      enableCowork();
      mockDriverSupported = false;
      localStorage.setItem('tenant', 'acme');
      localStorage.setItem('dm_token', 'token-abc');
      render(<InsideButtons {...defaultProps} />);

      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      expect(mockGhostInstall).not.toHaveBeenCalled();
    });

    it('turns on and installs the driver when the remote AI backend is configured', async () => {
      enableCowork();
      mockHasRemoteAi = true;
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      await turnOnFromConsent();

      await waitFor(() =>
        expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
      );
      expect(mockGhostInstall).toHaveBeenCalledTimes(1);
      expect(mockToastWarning).not.toHaveBeenCalled();
    });

    it('turns on with a large enough local model and no remote backend', async () => {
      enableCowork();
      mockLocalLLMEnabled = true;
      mockModelSupportsCowork = true;
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      await turnOnFromConsent();

      await waitFor(() =>
        expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
      );
      expect(mockGhostInstall).toHaveBeenCalledTimes(1);
    });

    it('refuses to turn on with no backend at all, and says why', () => {
      enableCowork();
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      fireEvent.click(screen.getByText('Cowork'));

      expect(mockToastWarning).toHaveBeenCalledWith(
        'Turn on “Local Models” first — Cowork needs a local AI model.',
      );
      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      expect(mockGhostInstall).not.toHaveBeenCalled();
      // The backend guard runs FIRST, so a turn about to be refused anyway
      // never raises a consent dialog or an OS permission prompt.
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(macOSAsks()).toEqual([]);
    });

    it('names the size problem when a local model is on but too small', () => {
      enableCowork();
      mockLocalLLMEnabled = true;
      mockModelSupportsCowork = false;
      localStorage.setItem('ibl_cowork_enabled', 'false');
      render(<InsideButtons {...defaultProps} />);

      fireEvent.click(screen.getByText('Cowork'));

      expect(mockToastWarning).toHaveBeenCalledWith(
        'Your local model is too small for Cowork. Pick a model of at least 12GB in Local Models.',
      );
      expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      expect(macOSAsks()).toEqual([]);
    });

    it('turns off without any backend check, dialog or prompt', () => {
      // Switching off must never be blocked by the guard that gates switching on.
      enableCowork();
      mockCoworkOn = true;
      localStorage.setItem('ibl_cowork_enabled', 'true');
      render(<InsideButtons {...defaultProps} />);

      fireEvent.click(screen.getByText('Cowork'));

      expect(mockSetCoworkEnabled).toHaveBeenCalledWith(false);
      expect(mockGhostStop).toHaveBeenCalledTimes(1);
      expect(mockToastWarning).not.toHaveBeenCalled();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(macOSAsks()).toEqual([]);
    });

    describe('opt-in', () => {
      it('never enables Cowork on mount for a logged-in desktop user', () => {
        // Cowork used to default itself ON right here. It reads the contents of
        // the user's windows and sends them off-device, so nothing may switch it
        // on but an explicit toggle behind the consent dialog.
        enableCowork();
        mockDriverStatus = { installed: false, supported: true };
        localStorage.setItem('tenant', 'acme');
        localStorage.setItem('dm_token', 'token-abc');
        render(<InsideButtons {...defaultProps} />);

        expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
        expect(mockGhostInstall).not.toHaveBeenCalled();
        expect(macOSAsks()).toEqual([]);
        expect(screen.getByText('Cowork').closest('button')).not.toHaveClass(
          'text-[#38A1E5]',
        );
      });

      it('still comes back on for a user who chose it earlier', () => {
        // Dropping the default-on pass must not lose a real preference.
        enableCowork();
        mockCoworkOn = true;
        mockDriverStatus = { installed: true, supported: true };
        localStorage.setItem('ibl_cowork_enabled', 'true');
        render(<InsideButtons {...defaultProps} />);

        expect(screen.getByText('Cowork').closest('button')).toHaveClass(
          'text-[#38A1E5]',
        );
        expect(macOSAsks()).toEqual([]);
      });
    });

    describe('setup', () => {
      /** A backend Cowork can actually run on, so the guard lets the turn through. */
      const readyBackend = () => {
        enableCowork();
        mockHasRemoteAi = true;
        localStorage.setItem('ibl_cowork_enabled', 'false');
      };
      /** The user pressed Turn On in an earlier session. */
      const consentGiven = () =>
        localStorage.setItem('ibl_cowork_consent', 'true');
      const row = (kind: 'accessibility' | 'screen_recording') =>
        screen.getByTestId(`cowork-grant-${kind}`);
      /** The pill with consent already saved: straight to the steps. */
      const openSteps = async () => {
        consentGiven();
        fireEvent.click(screen.getByText('Cowork'));
        const dialog = await screen.findByTestId('cowork-setup-dialog');
        expect(dialog).toHaveAttribute('data-stage', 'steps');
        return dialog;
      };
      /** What the user does after switching something on in System Settings. */
      const comeBack = () =>
        act(async () => {
          window.dispatchEvent(new Event('focus'));
        });
      /** Lets every pending host call settle. */
      const settle = () =>
        act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 0));
        });
      /** Presses the current step's button and waits until macOS has answered. */
      const press = async (
        kind: 'accessibility' | 'screen_recording',
        name: string,
      ) => {
        fireEvent.click(within(row(kind)).getByRole('button', { name }));
        await waitFor(() =>
          expect(within(row(kind)).getByRole('button')).toBeEnabled(),
        );
      };

      describe('the explanation', () => {
        it('comes first and asks macOS for nothing', async () => {
          readyBackend();
          mockAccessibilityGrant = false;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);

          fireEvent.click(screen.getByText('Cowork'));

          const dialog = await screen.findByTestId('cowork-setup-dialog');
          expect(dialog).toHaveAttribute('data-stage', 'consent');
          expect(dialog).toHaveTextContent(/sent to ibl\.ai/);
          expect(dialog).toHaveTextContent(/Keep in mind:/);
          expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
          expect(macOSAsks()).toEqual([]);
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(mockGhostInstall).not.toHaveBeenCalled();
        });

        it('leaves Cowork off and remembers nothing when dismissed', async () => {
          readyBackend();
          render(<InsideButtons {...defaultProps} />);

          fireEvent.click(screen.getByText('Cowork'));
          fireEvent.click(
            await screen.findByRole('button', { name: 'Not Now' }),
          );

          await waitFor(() =>
            expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull(),
          );
          expect(localStorage.getItem('ibl_cowork_consent')).toBeNull();
          expect(macOSAsks()).toEqual([]);
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(mockGhostInstall).not.toHaveBeenCalled();
        });

        it('Turn On saves the consent and starts the download straight away', async () => {
          readyBackend();
          mockDriverStatus = { installed: false, supported: true };
          mockAccessibilityGrant = false;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);

          await turnOnFromConsent();

          expect(localStorage.getItem('ibl_cowork_consent')).toBe('true');
          expect(mockGhostInstall).toHaveBeenCalledTimes(1);
          await waitFor(() =>
            expect(screen.getByTestId('cowork-setup-dialog')).toHaveAttribute(
              'data-stage',
              'steps',
            ),
          );
          // Cowork itself stays off until macOS has both grants.
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(macOSAsks()).toEqual([]);
        });

        it('does not download the driver again when it is already there', async () => {
          readyBackend();
          mockDriverStatus = { installed: true, supported: true };
          mockAccessibilityGrant = false;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);

          await turnOnFromConsent();

          await screen.findByTestId('cowork-grant-accessibility');
          expect(mockGhostInstall).not.toHaveBeenCalled();
        });
      });

      it('with consent saved, the pill goes straight to what macOS still needs', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);

        await openSteps();

        expect(
          screen.getByText('Finish Setting Up Cowork'),
        ).toBeInTheDocument();
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe('true');
        expect(macOSAsks()).toEqual([]);
        expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      });

      it('with consent saved and nothing missing, the pill switches straight on', async () => {
        readyBackend();
        consentGiven();
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = true;
        render(<InsideButtons {...defaultProps} />);

        await act(async () => {
          fireEvent.click(screen.getByText('Cowork'));
        });

        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
        );
        expect(mockGhostInstall).toHaveBeenCalledTimes(1);
        expect(mockToastSuccess).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
        expect(macOSAsks()).toEqual([]);
      });

      it('gives only the first missing grant a button', async () => {
        // Two macOS alerts must never be on screen together.
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);

        await openSteps();

        const current = row('accessibility');
        expect(current).toHaveAttribute('data-state', 'current');
        expect(
          within(current).getByRole('button', { name: 'Allow' }),
        ).toHaveAccessibleDescription('Accessibility');
        const upcoming = row('screen_recording');
        expect(upcoming).toHaveAttribute('data-state', 'upcoming');
        expect(upcoming).toHaveClass('opacity-60');
        expect(within(upcoming).queryByRole('button')).toBeNull();
        expect(screen.queryByTestId('cowork-step-hint')).toBeNull();
      });

      it('reads a held grant as Allowed, with no button', async () => {
        readyBackend();
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);

        await openSteps();

        const granted = row('accessibility');
        expect(granted).toHaveAttribute('data-state', 'granted');
        expect(granted).toHaveTextContent(/Allowed/);
        expect(within(granted).queryByRole('button')).toBeNull();
        expect(row('screen_recording')).toHaveAttribute(
          'data-state',
          'current',
        );
        expect(
          within(row('screen_recording')).getByRole('button', {
            name: 'Allow',
          }),
        ).toHaveAccessibleDescription('Screen Recording');
      });

      it('lets macOS show its own alert first, and opens System Settings after that', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        await openSteps();

        await press('accessibility', 'Allow');

        expect(invoked('request_cowork_permission')).toEqual([
          [
            'request_cowork_permission',
            { kind: 'accessibility', openSettings: false },
          ],
        ]);
        expect(
          localStorage.getItem('ibl_cowork_permission_asked_accessibility'),
        ).toBe('true');
        expect(screen.getByTestId('cowork-step-hint')).toHaveTextContent(
          'Switch on ibl.ai in the list. macOS may ask for your password or Touch ID.',
        );

        await press('accessibility', 'Open Settings');

        expect(invoked('request_cowork_permission')).toEqual([
          [
            'request_cowork_permission',
            { kind: 'accessibility', openSettings: false },
          ],
          [
            'request_cowork_permission',
            { kind: 'accessibility', openSettings: true },
          ],
        ]);
      });

      it('ignores a second press while macOS is still asking', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        let answer = () => {};
        mockPermissionRequestHeld = new Promise<void>((resolve) => {
          answer = resolve;
        });
        render(<InsideButtons {...defaultProps} />);
        await openSteps();
        const allow = within(row('accessibility')).getByRole('button', {
          name: 'Allow',
        });

        fireEvent.click(allow);
        expect(allow).toBeDisabled();
        fireEvent.click(allow);
        await settle();

        expect(invoked('request_cowork_permission')).toHaveLength(1);
        answer();
        await settle();
      });

      it('still moves on to Open Settings when storage is blocked', async () => {
        // A blocked storage cannot remember the first ask, so the in-page
        // copy must, or every press would re-send a first ask macOS ignores.
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        await openSteps();
        const getItem = Storage.prototype.getItem;
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (
          this: Storage,
          key: string,
        ) {
          if (key.startsWith('ibl_cowork_permission_asked_')) {
            throw new Error('blocked');
          }
          return getItem.call(this, key);
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
          throw new Error('blocked');
        });

        await press('accessibility', 'Allow');
        await press('accessibility', 'Open Settings');

        expect(invoked('request_cowork_permission')).toEqual([
          [
            'request_cowork_permission',
            { kind: 'accessibility', openSettings: false },
          ],
          [
            'request_cowork_permission',
            { kind: 'accessibility', openSettings: true },
          ],
        ]);
        vi.restoreAllMocks();
      });

      it('brings the app back and moves on once Accessibility is switched on', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        await openSteps();

        mockAccessibilityGrant = true;
        await comeBack();

        await waitFor(() =>
          expect(row('accessibility')).toHaveAttribute('data-state', 'granted'),
        );
        expect(row('screen_recording')).toHaveAttribute(
          'data-state',
          'current',
        );
        await waitFor(() =>
          expect(invoked('bring_app_to_front')).toHaveLength(1),
        );

        await comeBack();
        await settle();
        expect(invoked('bring_app_to_front')).toHaveLength(1);
      });

      it('re-reads the grants every second while the steps are open, and stops once they close', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
        try {
          readyBackend();
          mockAccessibilityGrant = false;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);
          await openSteps();
          await settle();
          const reads = () => invoked(CHECK_SCREEN_RECORDING).length;
          const before = reads();

          vi.advanceTimersByTime(1000);
          await settle();
          expect(reads()).toBe(before + 1);
          vi.advanceTimersByTime(1000);
          await settle();
          expect(reads()).toBe(before + 2);

          fireEvent.click(screen.getByRole('button', { name: 'Not Now' }));
          await settle();
          const afterClose = reads();
          vi.advanceTimersByTime(5000);
          await settle();
          expect(reads()).toBe(afterClose);
        } finally {
          vi.useRealTimers();
        }
      });

      it('turns Cowork on by itself once both grants are held, once', async () => {
        readyBackend();
        mockDriverStatus = { installed: false, supported: true };
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        await turnOnFromConsent();
        await screen.findByTestId('cowork-grant-screen_recording');
        expect(mockGhostInstall).toHaveBeenCalledTimes(1);

        mockScreenRecordingGrant = true;
        await comeBack();

        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
        );
        await comeBack();
        await settle();
        expect(mockSetCoworkEnabled).toHaveBeenCalledTimes(1);
        expect(mockToastSuccess).toHaveBeenCalledTimes(1);
        expect(mockToastSuccess).toHaveBeenCalledWith('Cowork is on.');
        expect(mockGhostInstall).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBeNull();
      });

      it('Not Now forgets the setup but keeps the consent', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        await turnOnFromConsent();
        await screen.findByTestId('cowork-grant-accessibility');
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe('true');

        fireEvent.click(screen.getByRole('button', { name: 'Not Now' }));

        await waitFor(() =>
          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull(),
        );
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBeNull();
        expect(localStorage.getItem('ibl_cowork_consent')).toBe('true');
        expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
      });

      it('Escape works like Not Now', async () => {
        readyBackend();
        mockAccessibilityGrant = false;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        const dialog = await openSteps();

        fireEvent.keyDown(dialog, { key: 'Escape' });

        await waitFor(() =>
          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull(),
        );
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBeNull();
      });

      it('offers a restart once Screen Recording has been asked for and still reads off', async () => {
        // macOS applies this grant only to a fresh process.
        readyBackend();
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        const dialog = await openSteps();
        expect(screen.queryByTestId('cowork-relaunch-hint')).toBeNull();

        await press('screen_recording', 'Allow');

        expect(screen.getByTestId('cowork-relaunch-hint')).toHaveTextContent(
          'Restart ibl.ai to finish',
        );
        expect(screen.getByTestId('cowork-step-hint')).toHaveTextContent(
          /choose Quit & Reopen/,
        );
        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Restart ibl.ai' }),
        );

        await waitFor(() =>
          expect(mockInvoke).toHaveBeenCalledWith('relaunch_app', undefined),
        );
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe('true');
        expect(screen.getByTestId('cowork-setup-dialog')).toBeInTheDocument();
      });

      it('says to reopen the app when it cannot restart itself', async () => {
        mockMissingCommands = ['relaunch_app'];
        localStorage.setItem(
          'ibl_cowork_permission_asked_screen_recording',
          'true',
        );
        readyBackend();
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = false;
        render(<InsideButtons {...defaultProps} />);
        const dialog = await openSteps();

        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Restart ibl.ai' }),
        );

        expect(
          await screen.findByTestId('cowork-setup-manual'),
        ).toHaveTextContent(
          'Quit the app and open it again to finish turning on Cowork.',
        );
        expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe('true');
      });

      describe('after a restart', () => {
        it('picks the setup back up, without asking macOS again', async () => {
          readyBackend();
          writeCoworkSetupPending(true);
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = true;
          render(<InsideButtons {...defaultProps} />);

          await waitFor(() =>
            expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
          );
          expect(mockGhostInstall).toHaveBeenCalledTimes(1);
          expect(macOSAsks()).toEqual([]);
          expect(mockToastSuccess).toHaveBeenCalledWith('Cowork is on.');
          expect(mockToastInfo).not.toHaveBeenCalled();
          expect(localStorage.getItem('ibl_cowork_setup_pending')).toBeNull();
        });

        it('shows what is still missing, without asking macOS', async () => {
          readyBackend();
          writeCoworkSetupPending(true);
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);

          const dialog = await screen.findByTestId('cowork-setup-dialog');
          expect(dialog).toHaveAttribute('data-stage', 'steps');
          expect(row('screen_recording')).toHaveAttribute(
            'data-state',
            'current',
          );
          expect(macOSAsks()).toEqual([]);
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
        });

        it('waits for the host to answer before deciding', async () => {
          // null on both = not answered, not "does not apply": neither the
          // dialog nor Cowork may appear on a guess.
          readyBackend();
          writeCoworkSetupPending(true);
          render(<InsideButtons {...defaultProps} />);
          await act(async () => {});

          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe('true');
        });

        it('lets a setup go once the user last touched it more than ten minutes ago', async () => {
          // A setup abandoned mid-way must not reopen a dialog on every later
          // launch, nor switch Cowork on by itself once the grants are held.
          readyBackend();
          writeCoworkSetupPending(
            true,
            Date.now() - COWORK_SETUP_RESUME_WINDOW_MS - 1,
          );
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = true;
          render(<InsideButtons {...defaultProps} />);
          await act(async () => {});

          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(invoked(CHECK_ACCESSIBILITY)).toEqual([]);
        });

        it('does not pick a setup back up with nothing for Cowork to run on', async () => {
          // Finishing a resumed setup switches Cowork on without another click,
          // so it is held to the same backend check the pill makes.
          enableCowork();
          writeCoworkSetupPending(true);
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = true;
          render(<InsideButtons {...defaultProps} />);
          await act(async () => {});

          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
          expect(mockSetCoworkEnabled).not.toHaveBeenCalled();
          expect(mockToastWarning).not.toHaveBeenCalled();
          expect(localStorage.getItem('ibl_cowork_setup_pending')).toBeNull();
        });

        it('leaves a pending setup alone where the desktop cannot read the grants', async () => {
          // No driver host, no grants to read: the steps must not poll for an
          // answer that never comes. The flag stays for the desktop that can.
          vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
          try {
            writeCoworkSetupPending(true);
            render(<InsideButtons {...defaultProps} />);
            await act(async () => {
              vi.advanceTimersByTime(3000);
            });

            expect(invoked(CHECK_ACCESSIBILITY)).toEqual([]);
            expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
            expect(localStorage.getItem('ibl_cowork_setup_pending')).toBe(
              'true',
            );
          } finally {
            vi.useRealTimers();
          }
        });

        it('keeps the setup fresh for the restart whenever the user acts on a step', async () => {
          readyBackend();
          writeCoworkSetupPending(true);
          localStorage.setItem(
            'ibl_cowork_permission_asked_screen_recording',
            'true',
          );
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);
          const dialog = await screen.findByTestId('cowork-setup-dialog');

          // A stamp from long ago: each step the user takes must renew it.
          localStorage.setItem('ibl_cowork_setup_pending_at', '1');
          expect(coworkSetupPending()).toBe(false);
          fireEvent.click(
            within(dialog).getByRole('button', { name: 'Open Settings' }),
          );
          await waitFor(() => expect(coworkSetupPending()).toBe(true));

          localStorage.setItem('ibl_cowork_setup_pending_at', '1');
          fireEvent.click(
            within(dialog).getByRole('button', { name: 'Restart ibl.ai' }),
          );
          await waitFor(() => expect(invoked('relaunch_app')).toHaveLength(1));
          expect(coworkSetupPending()).toBe(true);
        });

        it('keeps one dialog, one toast and one install with two composers on screen', async () => {
          // The canvas split layout mounts a desktop and a (hidden) mobile
          // composer at once.
          readyBackend();
          writeCoworkSetupPending(true);
          mockDriverStatus = { installed: false, supported: true };
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = false;
          render(
            <>
              <InsideButtons {...defaultProps} />
              <InsideButtons {...defaultProps} />
            </>,
          );

          await waitFor(() =>
            expect(screen.getAllByTestId('cowork-setup-dialog')).toHaveLength(
              1,
            ),
          );

          mockScreenRecordingGrant = true;
          await comeBack();

          await waitFor(() =>
            expect(mockToastSuccess).toHaveBeenCalledTimes(1),
          );
          await act(async () => {});
          expect(mockGhostInstall).toHaveBeenCalledTimes(1);
          expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
        });
      });

      describe('an older desktop app', () => {
        it('falls back to the plain request, then to opening System Settings', async () => {
          mockMissingCommands = ['request_cowork_permission'];
          readyBackend();
          mockAccessibilityGrant = true;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);
          await openSteps();

          await press('screen_recording', 'Allow');
          expect(
            invoked(
              'plugin:macos-permissions|request_screen_recording_permission',
            ),
          ).toHaveLength(1);
          expect(invoked('open_privacy_settings')).toEqual([]);

          await press('screen_recording', 'Open Settings');
          expect(
            invoked(
              'plugin:macos-permissions|request_screen_recording_permission',
            ),
          ).toHaveLength(2);
          expect(mockInvoke).toHaveBeenCalledWith('open_privacy_settings', {
            pane: 'screen_recording',
          });
          expect(screen.queryByTestId('cowork-setup-manual')).toBeNull();
        });

        it('says where to go when it cannot open System Settings either', async () => {
          mockMissingCommands = [
            'request_cowork_permission',
            'open_privacy_settings',
          ];
          localStorage.setItem(
            'ibl_cowork_permission_asked_accessibility',
            'true',
          );
          readyBackend();
          mockAccessibilityGrant = false;
          mockScreenRecordingGrant = false;
          render(<InsideButtons {...defaultProps} />);
          await openSteps();

          fireEvent.click(
            within(row('accessibility')).getByRole('button', {
              name: 'Open Settings',
            }),
          );

          expect(
            await screen.findByTestId('cowork-setup-manual'),
          ).toHaveTextContent(
            'Open System Settings › Privacy & Security › Accessibility, then switch on ibl.ai.',
          );
        });
      });

      it('turns on and installs once when both grants are already held', async () => {
        readyBackend();
        mockDriverStatus = { installed: false, supported: true };
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = true;
        render(<InsideButtons {...defaultProps} />);

        await turnOnFromConsent();

        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
        );
        // The host keeps reporting `installed: false` until the download
        // finishes; neither the switch-on nor the startup reconcile may start
        // a second one.
        await act(async () => {});
        expect(mockGhostInstall).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
        expect(macOSAsks()).toEqual([]);
        expect(mockToastWarning).not.toHaveBeenCalled();
      });

      it('retries the download when Cowork is switched off and on again', async () => {
        // A download that failed is only fetched again on the next switch-on.
        readyBackend();
        consentGiven();
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = true;
        render(<InsideButtons {...defaultProps} />);
        const pill = screen.getByText('Cowork').closest('button')!;

        fireEvent.click(pill);
        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenLastCalledWith(true),
        );
        fireEvent.click(pill);
        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenLastCalledWith(false),
        );
        fireEvent.click(pill);
        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenLastCalledWith(true),
        );

        expect(mockGhostInstall).toHaveBeenCalledTimes(2);
      });

      it('says nothing about Code when both stay on', async () => {
        // Both pills may be on at once: Code keeps the turn and gets Cowork's
        // screen tools, so there is nothing to warn about.
        readyBackend();
        localStorage.setItem('ibl_coding_mode_enabled', 'true');
        mockAccessibilityGrant = true;
        mockScreenRecordingGrant = true;
        render(<InsideButtons {...defaultProps} />);

        await turnOnFromConsent();

        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
        );
        expect(mockToastInfo).not.toHaveBeenCalled();
      });

      it('turns on where the grants do not exist at all', async () => {
        // Linux and Windows have no such permissions, so the host reports
        // `null` — not applicable, not denied. Refusing on a falsy check
        // instead of `=== false` would make Cowork impossible to switch on
        // exactly where the driver is proven. This is the guard for that.
        readyBackend();
        mockAccessibilityGrant = null;
        mockScreenRecordingGrant = null;
        render(<InsideButtons {...defaultProps} />);

        await turnOnFromConsent();

        await waitFor(() =>
          expect(mockSetCoworkEnabled).toHaveBeenCalledWith(true),
        );
        expect(mockGhostInstall).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('cowork-setup-dialog')).toBeNull();
        expect(macOSAsks()).toEqual([]);
        expect(mockToastWarning).not.toHaveBeenCalled();
      });
    });
  });

  describe('Skills dropdown', () => {
    const skills = [
      {
        unique_id: 's1',
        name: 'Web Research',
        slug: 'web-research',
        description: 'Research a topic on the open web.',
        enabled: true,
      },
      {
        unique_id: 's2',
        name: 'Code Review',
        slug: 'code-review',
        enabled: true,
      },
    ];

    it('renders the trigger only when the mentor has skills', () => {
      const { rerender } = render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
        />,
      );
      expect(screen.getByTestId('skills-menu-trigger')).toBeInTheDocument();
      expect(screen.getByTestId('skills-menu-trigger')).toHaveTextContent(
        'Skills',
      );

      rerender(
        <InsideButtons
          {...defaultProps}
          skills={[]}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
        />,
      );
      expect(
        screen.queryByTestId('skills-menu-trigger'),
      ).not.toBeInTheDocument();
    });

    it('moves into the ••• menu when the row is too narrow, and expands its list there', async () => {
      const user = userEvent.setup();
      const onToggleSkill = vi.fn();
      render(
        <InsideButtons
          {...defaultProps}
          containerWidth={500}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={onToggleSkill}
        />,
      );
      expect(
        screen.queryByTestId('skills-menu-trigger'),
      ).not.toBeInTheDocument();

      await user.click(screen.getByText('•••').closest('button')!);
      const skillsEntry = await screen.findByTestId('skills-menu-overflow');
      expect(skillsEntry).toHaveAttribute('aria-expanded', 'false');

      // Tapping Skills expands its list in place; tapping again folds it.
      await user.click(skillsEntry);
      expect(skillsEntry).toHaveAttribute('aria-expanded', 'true');
      expect(
        screen.getByTestId('skills-menu-overflow-list'),
      ).toBeInTheDocument();
      await user.click(skillsEntry);
      expect(
        screen.queryByTestId('skills-menu-overflow-list'),
      ).not.toBeInTheDocument();

      await user.click(skillsEntry);
      await user.click(
        within(screen.getByTestId('skills-menu-overflow-list')).getByTestId(
          'skills-menu-item-code-review',
        ),
      );

      expect(onToggleSkill).toHaveBeenCalledWith(
        expect.objectContaining({ slug: 'code-review' }),
      );
    });

    it('renders right after Canvas — Canvas stays the first tool pill', () => {
      render(
        <InsideButtons
          {...defaultProps}
          artifactsEnabled={true}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
        />,
      );
      const canvas = screen.getByRole('button', { name: /canvas/i });
      const skillsTrigger = screen.getByTestId('skills-menu-trigger');
      // Canvas precedes the Skills trigger in DOM order.
      expect(
        canvas.compareDocumentPosition(skillsTrigger) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('shows the armed skill name and active-pill styling when a token is in the composer', () => {
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set(['code-review'])}
          onToggleSkill={vi.fn()}
          onClearSkills={vi.fn()}
        />,
      );
      const trigger = screen.getByTestId('skills-menu-trigger');
      expect(trigger).toHaveTextContent('Code Review');
      expect(trigger.className).toContain('bg-[#F5F8FF]');
      expect(trigger.className).toContain('text-[#38A1E5]');
    });

    it('active pill shows the ✕ (like other tools); clicking it clears without opening the menu', () => {
      const onClearSkills = vi.fn();
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set(['code-review'])}
          onToggleSkill={vi.fn()}
          onClearSkills={onClearSkills}
        />,
      );

      const clear = screen.getByTestId('skills-menu-clear');
      fireEvent.pointerDown(clear);
      fireEvent.click(clear);

      expect(onClearSkills).toHaveBeenCalledTimes(1);
      // The menu did not open.
      expect(
        screen.queryByTestId('skills-menu-item-code-review'),
      ).not.toBeInTheDocument();
    });

    it('scrolling the menu near the bottom requests the next skills page', async () => {
      const onLoadMoreSkills = vi.fn();
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
          hasMoreSkills
          onLoadMoreSkills={onLoadMoreSkills}
        />,
      );

      await user.click(screen.getByTestId('skills-menu-trigger'));
      const content = await screen.findByTestId('skills-menu-content');
      // jsdom reports zero scroll metrics, so any scroll counts as bottom.
      fireEvent.scroll(content);

      expect(onLoadMoreSkills).toHaveBeenCalledTimes(1);
    });

    it('shows a spinner row while a later skills page is in flight', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
          hasMoreSkills
          isFetchingMoreSkills
          onLoadMoreSkills={vi.fn()}
        />,
      );

      await user.click(screen.getByTestId('skills-menu-trigger'));
      expect(
        await screen.findByTestId('skills-menu-loading-more'),
      ).toBeInTheDocument();
    });

    it('idle pill has no ✕', () => {
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
          onClearSkills={vi.fn()}
        />,
      );
      expect(screen.queryByTestId('skills-menu-clear')).not.toBeInTheDocument();
    });

    it('lists skills (name + /slug, no description) and calls onToggleSkill on selection', async () => {
      const onToggleSkill = vi.fn();
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          skills={skills}
          activeSkillSlugs={new Set(['web-research'])}
          onToggleSkill={onToggleSkill}
        />,
      );

      await user.click(screen.getByTestId('skills-menu-trigger'));

      const webItem = await screen.findByTestId(
        'skills-menu-item-web-research',
      );
      expect(webItem).toHaveTextContent('Web Research');
      // Rows show the slash-invocation form beneath the name (mirrors the
      // `/` picker) …
      expect(webItem).toHaveTextContent('/web-research');
      // … but no descriptions — those stay in the `/` picker, which has
      // room for them.
      expect(webItem).not.toHaveTextContent(
        'Research a topic on the open web.',
      );
      expect(
        screen.getByTestId('skills-menu-item-code-review'),
      ).toBeInTheDocument();

      await user.click(webItem);
      expect(onToggleSkill).toHaveBeenCalledWith(skills[0]);
    });

    it('stacks the full skill name over its slug instead of truncating the name beside it', async () => {
      const user = userEvent.setup();
      render(
        <InsideButtons
          {...defaultProps}
          skills={[
            {
              unique_id: 'long',
              name: 'canvas-course-builder-with-a-very-long-name',
              slug: 'canvas-course-builder',
              enabled: true,
            },
          ]}
          activeSkillSlugs={new Set()}
          onToggleSkill={vi.fn()}
        />,
      );

      await user.click(screen.getByTestId('skills-menu-trigger'));
      const item = await screen.findByTestId(
        'skills-menu-item-canvas-course-builder',
      );
      const name = within(item).getByTestId('skills-menu-item-name');
      const slug = within(item).getByTestId('skills-menu-item-slug');

      // The name used to be `truncate`d next to the slug, which clipped long
      // names to "canvas-course-b…". It now wraps in full …
      expect(name).toHaveTextContent(
        'canvas-course-builder-with-a-very-long-name',
      );
      expect(name).not.toHaveClass('truncate');
      // … with the slug on its own line underneath (column, not row).
      expect(slug).toHaveTextContent('/canvas-course-builder');
      expect(name.parentElement).toBe(slug.parentElement);
      expect(name.parentElement).toHaveClass('flex-col');
      expect(
        name.compareDocumentPosition(slug) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });
});

// ---------------------------------------------------------------------------
// Progressive overflow — driven by MEASURED widths, not a breakpoint.
// ---------------------------------------------------------------------------

/**
 * Stub layout for the tool row: the row reports `root` px, each inline pill
 * reports the width given for its `data-overflow-key` (or `fallback`).
 */
function stubRowLayout(
  root: number,
  pills: Record<string, number>,
  fallback = 100,
) {
  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const el = this as HTMLElement;
    let width = 0;
    if (el.getAttribute?.('data-testid') === 'inside-buttons-row') {
      width = root;
    } else {
      const key = el.getAttribute?.('data-overflow-key');
      if (key) width = pills[key] ?? fallback;
    }
    return {
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
      width,
      height: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect;
  };
  return () => {
    Element.prototype.getBoundingClientRect = original;
  };
}

describe('InsideButtons progressive overflow (measured)', () => {
  const onOptionClick = vi.fn();
  // Canvas, Prompts, Deep Research — in that sequence.
  const props = {
    activeOptions: [] as string[],
    onOptionClick,
    deepResearch: true,
    studyMode: false,
    artifactsEnabled: true,
    promptsIsEnabled: true,
    onOpenPromptGallery: vi.fn(),
    // Wide by the breakpoint rule, so every pill starts inline and gets
    // measured; the measured fit then decides.
    containerWidth: 1000,
    codeApprovalsSlot: null,
  };
  const widths = { Canvas: 80, Prompts: 90, 'Deep Research': 130 };

  let restore: (() => void) | undefined;
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsTauri = false;
    mockDriverAvailable = false;
    mockDriverSupported = true;
    mockUnsupportedReason = undefined;
    mockTauriPlatform = 'linux';
  });
  afterEach(() => {
    restore?.();
    restore = undefined;
  });

  const inlineNames = () =>
    Array.from(
      screen
        .getByTestId('inside-buttons-row')
        .querySelectorAll('[data-overflow-key]'),
    ).map((el) => el.getAttribute('data-overflow-key'));

  const menuNames = async () => {
    await userEvent.click(screen.getByText('•••').closest('button')!);
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
    return screen.getAllByRole('menuitem').map((i) => i.textContent?.trim());
  };

  it('keeps everything inline when the row is wide enough', async () => {
    // 80 + 90 + 130 + 2 gaps = 312
    restore = stubRowLayout(312, widths);
    render(<InsideButtons {...props} />);
    await waitFor(() =>
      expect(inlineNames()).toEqual(['Canvas', 'Prompts', 'Deep Research']),
    );
    expect(screen.queryByText('•••')).not.toBeInTheDocument();
  });

  it('collapses the LAST pill first when one pill no longer fits', async () => {
    // Two inline + trigger: 80 + 90 + 32 + 2 gaps = 214
    restore = stubRowLayout(250, widths);
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toEqual(['Canvas', 'Prompts']));
    expect(await menuNames()).toEqual(['Deep Research']);
  });

  it('keeps collapsing one by one, in sequence, as the row narrows', async () => {
    // One inline + trigger: 80 + 32 + 1 gap = 118
    restore = stubRowLayout(150, widths);
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toEqual(['Canvas']));
    expect(await menuNames()).toEqual(['Prompts', 'Deep Research']);
  });

  it('collapses everything into ••• when not even the first pill fits', async () => {
    restore = stubRowLayout(100, widths);
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toEqual([]));
    expect(await menuNames()).toEqual(['Canvas', 'Prompts', 'Deep Research']);
  });

  it('fits active pills at their (wider) measured size', async () => {
    // An active Canvas pill carries the ✕ and measures 110 instead of 80:
    // 110 + 90 + 32 + 12 = 244 > 240, so Prompts drops as well.
    restore = stubRowLayout(240, { ...widths, Canvas: 110 });
    render(<InsideButtons {...props} activeOptions={['canvas']} />);
    await waitFor(() => expect(inlineNames()).toEqual(['Canvas']));
    expect(await menuNames()).toEqual(['Prompts', 'Deep Research']);
  });

  it('pills always show their label inline — never icon-only', async () => {
    restore = stubRowLayout(312, widths);
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toHaveLength(3));
    for (const label of ['Canvas', 'Prompts', 'Deep Research']) {
      expect(screen.getByText(label).className).not.toContain('hidden');
    }
  });

  it('takes the always-inline Code pill out of the available space first', async () => {
    mockIsTauri = true;
    // 250 fits Canvas + Prompts alone (214); a 100px Code pill + gap leaves
    // 144, which only fits Canvas (118).
    restore = stubRowLayout(250, { ...widths, Code: 100 });
    render(<InsideButtons {...props} sessionId="chat-1" />);
    await waitFor(() => expect(inlineNames()).toEqual(['Code', 'Canvas']));
    expect(screen.getByTestId('coding-mode-button')).toBeInTheDocument();
    expect(await menuNames()).toEqual(['Prompts', 'Deep Research']);
  });

  it('Cowork is first in the sequence and the last to collapse', async () => {
    mockDriverAvailable = true;
    // Cowork 90 + Canvas 80 + trigger 32 + 2 gaps = 214
    restore = stubRowLayout(214, { ...widths, Cowork: 90 });
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toEqual(['Cowork', 'Canvas']));
    expect(await menuNames()).toEqual(['Prompts', 'Deep Research']);
  });

  it('a collapsed Cowork stays disabled in the menu, with its reason', async () => {
    mockDriverAvailable = true;
    mockDriverSupported = false;
    mockUnsupportedReason = 'kde_unproven';
    restore = stubRowLayout(50, { ...widths, Cowork: 90 });
    render(<InsideButtons {...props} />);
    await waitFor(() => expect(inlineNames()).toEqual([]));
    await userEvent.click(screen.getByText('•••').closest('button')!);
    const cowork = await screen.findByRole('menuitem', { name: /Cowork/ });
    expect(cowork).toHaveAttribute('aria-disabled', 'true');
    expect(cowork).toHaveAttribute('title');
  });

  it('falls back to the breakpoint rule until the row has been measured', () => {
    // jsdom default: every width is 0 → unmeasured → containerWidth decides.
    render(<InsideButtons {...props} containerWidth={500} />);
    expect(inlineNames()).toEqual([]);
    expect(screen.getByText('•••')).toBeInTheDocument();
  });
});

describe('Skills pill label on phone widths', () => {
  const skills = [
    {
      unique_id: 's1',
      name: 'Web Research',
      slug: 'web-research',
      enabled: true,
    },
  ];
  const base = {
    activeOptions: [] as string[],
    onOptionClick: vi.fn(),
    deepResearch: false,
    studyMode: false,
    artifactsEnabled: false,
    containerWidth: 1000,
    skills,
    onToggleSkill: vi.fn(),
    onClearSkills: vi.fn(),
    codeApprovalsSlot: null,
  };

  const labelSpan = () =>
    Array.from(
      screen.getByTestId('skills-menu-trigger').querySelectorAll('span'),
    ).find((span) => /Skills|Web Research/.test(span.textContent ?? ''))!;

  it('keeps its label like the other tool pills (the fit moves it into ••• instead)', () => {
    render(<InsideButtons {...base} activeSkillSlugs={new Set()} />);
    expect(labelSpan()).toHaveTextContent('Skills');
    expect(labelSpan().className).not.toContain('max-[520px]:hidden');
  });

  it('always shows the armed skill name once one is selected', () => {
    render(
      <InsideButtons {...base} activeSkillSlugs={new Set(['web-research'])} />,
    );
    expect(labelSpan()).toHaveTextContent('Web Research');
    expect(labelSpan().className).not.toContain('max-[520px]:hidden');
  });
});
