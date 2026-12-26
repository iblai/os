import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The dock offers an agent picker, which reads the platform's agents through
// RTK Query. This file is about the layout, not the list.
vi.mock('@/hooks/use-mentors', () => ({
  useMentorsWithPagination: () => ({
    mentors: [],
    searchQuery: '',
    setSearchQuery: vi.fn(),
    isLoading: false,
  }),
}));

const embedded = vi.fn(() => false);
vi.mock('@/hooks/use-embed-mode', () => ({ useEmbedMode: () => embedded() }));
vi.mock('@/hooks/use-agent-directory', () => ({
  useAgentDirectory: () => (panel: unknown) => panel,
}));

const push = vi.fn();
const search = vi.fn(() => new URLSearchParams());
vi.mock('next/navigation', () => ({
  useParams: () => ({ tenantKey: 'acme', mentorId: 'main-agent' }),
  useRouter: () => ({ push }),
  usePathname: () => '/platform/acme/main-agent',
  useSearchParams: () => search(),
}));

import { AgentPanels } from '@/components/chat/agent-panels';
import { PANEL_STORAGE_KEY } from '@/lib/agent-panels';

/** The real one reports nothing in jsdom, so width is set per test. */
function observeAt(width: number) {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => width,
  });
}

const openPanels = (...ids: string[]) =>
  localStorage.setItem(
    PANEL_STORAGE_KEY,
    JSON.stringify({
      acme: ids.map((mentorId) => ({ mentorId, minimized: false })),
    }),
  );

describe('AgentPanels', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    embedded.mockReturnValue(false);
    push.mockClear();
  });

  // Nothing here may delay the agent the URL names.
  it('renders the main window even with no room measured', () => {
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.getByTestId('main-window')).toHaveTextContent('main chat');
  });

  it('shows an open agent beside it when there is room', () => {
    observeAt(1600);
    openPanels('a');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.getByTestId('agent-panel-a')).toBeInTheDocument();
    // Shown, so nothing is parked — the dock is still there to offer Add Agent.
    expect(screen.queryByTestId('agent-dock-pill-a')).toBeNull();
    expect(screen.getByTestId('agent-picker-open')).toBeInTheDocument();
  });

  // Narrowing must park conversations, never end them.
  it('parks what will not fit instead of closing it', () => {
    observeAt(900);
    openPanels('a', 'b', 'c');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.getByTestId('agent-panel-a')).toBeVisible();
    // Parked, not unmounted: the frame keeps the conversation alive.
    expect(screen.getByTestId('agent-panel-b')).not.toBeVisible();
    expect(screen.getByTestId('agent-panel-frame-b')).toBeInTheDocument();
    expect(screen.getByTestId('agent-dock-pill-b')).toBeInTheDocument();
    expect(screen.getByTestId('agent-dock-pill-c')).toBeInTheDocument();
  });

  // With no slot to show them in, mounting their frames would be hidden
  // copies of the whole app — worst on the phone, where it costs most.
  it('mounts no panel frames on a phone-width window', () => {
    observeAt(390);
    openPanels('a', 'b');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.queryByTestId('agent-panel-frame-a')).toBeNull();
    expect(screen.queryByTestId('agent-panel-frame-b')).toBeNull();
    expect(screen.getByTestId('agent-dock-pill-a')).toBeInTheDocument();
    expect(screen.getByTestId('main-window')).toHaveTextContent('main chat');
  });

  // Restoring would have nowhere to put it, so the pill took the main window
  // — on a phone, clicking a parked agent did nothing at all before this.
  it('a parked agent takes the main window on a phone-width window', async () => {
    observeAt(390);
    openPanels('a');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    await userEvent.click(screen.getByTestId('agent-dock-restore-a'));
    expect(push).toHaveBeenCalledWith('/platform/acme/a');
  });

  // An embedded chat is already inside something; panels of its own would put
  // a dock inside every panel.
  it('grows no panels of its own when it is itself embedded', () => {
    embedded.mockReturnValue(true);
    observeAt(1600);
    openPanels('a');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.getByText('main chat')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-panel-a')).toBeNull();
    expect(screen.queryByTestId('agent-panel-dock')).toBeNull();
    expect(screen.queryByTestId('main-window')).toBeNull();
  });

  // Restore makes its own room rather than taking the main window: with one
  // slot and two agents open, the parked one comes on screen and the one it
  // displaces goes to the dock. Before this the pill did nothing at all.
  it('a full row parks the agent it displaces instead of swapping the URL', async () => {
    observeAt(900);
    openPanels('a', 'b');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.getByTestId('agent-panel-a')).toBeVisible();

    await userEvent.click(screen.getByTestId('agent-dock-restore-b'));
    expect(screen.getByTestId('agent-panel-b')).toBeVisible();
    expect(screen.getByTestId('agent-panel-a')).not.toBeVisible();
    // The main window is untouched — nothing routed.
    expect(push).not.toHaveBeenCalled();
  });

  it('a minimized pill is restored while a slot is free', async () => {
    observeAt(1600);
    localStorage.setItem(
      PANEL_STORAGE_KEY,
      JSON.stringify({ acme: [{ mentorId: 'a', minimized: true }] }),
    );
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    await userEvent.click(screen.getByTestId('agent-dock-restore-a'));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByTestId('agent-panel-a')).toBeVisible();
  });

  it('never shows a panel for the agent in the URL', () => {
    observeAt(1600);
    openPanels('main-agent', 'a');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.queryByTestId('agent-panel-main-agent')).toBeNull();
    expect(screen.getByTestId('agent-panel-a')).toBeInTheDocument();
  });

  it('survives a browser with no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    openPanels('a');
    expect(() =>
      render(
        <AgentPanels>
          <p>main chat</p>
        </AgentPanels>,
      ),
    ).not.toThrow();
    expect(screen.getByTestId('main-window')).toBeInTheDocument();
  });
});
