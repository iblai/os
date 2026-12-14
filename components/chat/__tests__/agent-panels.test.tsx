import { render, screen } from '@testing-library/react';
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

vi.mock('next/navigation', () => ({
  useParams: () => ({ tenantKey: 'acme', mentorId: 'main-agent' }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/platform/acme/main-agent',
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
    expect(screen.getByTestId('agent-panel-a')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-panel-b')).toBeNull();
    expect(screen.getByTestId('agent-dock-pill-b')).toBeInTheDocument();
    expect(screen.getByTestId('agent-dock-pill-c')).toBeInTheDocument();
  });

  it('shows no panel at all on a phone-width window', () => {
    observeAt(390);
    openPanels('a');
    render(
      <AgentPanels>
        <p>main chat</p>
      </AgentPanels>,
    );
    expect(screen.queryByTestId('agent-panel-a')).toBeNull();
    expect(screen.getByTestId('agent-dock-pill-a')).toBeInTheDocument();
    expect(screen.getByTestId('main-window')).toHaveTextContent('main chat');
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
