import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const mentors = vi.fn();
vi.mock('@/hooks/use-mentors', () => ({
  useMentorsWithPagination: () => mentors(),
}));

import { AgentPanelDock } from '@/components/chat/agent-panel-dock';
import type { AgentPanel } from '@/lib/agent-panels';

const docked: AgentPanel[] = [
  { mentorId: 'a', name: 'Research', minimized: true },
  { mentorId: 'b', minimized: true },
];

const noAgents = {
  mentors: [],
  searchQuery: '',
  setSearchQuery: vi.fn(),
  isLoading: false,
};

function show(props: Partial<Parameters<typeof AgentPanelDock>[0]> = {}) {
  mentors.mockReturnValue(noAgents);
  const handlers = {
    onRestore: vi.fn(),
    onClose: vi.fn(),
    onOpen: vi.fn(),
  };
  render(
    <AgentPanelDock
      docked={docked}
      taken={['main']}
      canAddHere
      canOpenMore
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe('AgentPanelDock', () => {
  // Nothing parked and nowhere to put one: an empty strip costs height for nothing.
  it('renders nothing when nothing is parked and nothing can be added', () => {
    mentors.mockReturnValue(noAgents);
    const { container } = render(
      <AgentPanelDock
        docked={[]}
        taken={['main']}
        canAddHere={false}
        canOpenMore
        onRestore={vi.fn()}
        onClose={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('still offers to add an agent when nothing is parked', () => {
    show({ docked: [] });
    expect(screen.getByTestId('agent-picker-open')).toBeInTheDocument();
    expect(screen.queryByText('Open')).toBeNull();
  });

  it('lists every parked agent', () => {
    show();
    expect(screen.getByTestId('agent-dock-pill-a')).toBeInTheDocument();
    expect(screen.getByTestId('agent-dock-pill-b')).toBeInTheDocument();
  });

  it('names an agent that has not reported its name yet', () => {
    show();
    expect(
      screen.getByRole('button', { name: 'Close Agent' }),
    ).toBeInTheDocument();
  });

  it('brings a parked agent back', async () => {
    const h = show();
    await userEvent.click(screen.getByTestId('agent-dock-restore-a'));
    expect(h.onRestore).toHaveBeenCalledWith('a');
  });

  // Restoring and closing sit side by side, so Close says which agent it ends.
  it('closes the agent it names', async () => {
    const h = show();
    await userEvent.click(
      screen.getByRole('button', { name: 'Close Research' }),
    );
    expect(h.onClose).toHaveBeenCalledWith('a');
  });

  // On a window with no room beside the main one the dock only parks.
  it('offers no way to add on a window with no room', () => {
    show({ canAddHere: false });
    expect(screen.queryByTestId('agent-picker-open')).toBeNull();
    expect(screen.getByTestId('agent-dock-pill-a')).toBeInTheDocument();
  });

  it('gives every control an accessible name', () => {
    show();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
  });
});
