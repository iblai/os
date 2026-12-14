import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AgentPanelDock } from '@/components/chat/agent-panel-dock';

const docked = [
  { mentorId: 'a', name: 'Research', minimized: true },
  { mentorId: 'b', minimized: true },
];

describe('AgentPanelDock', () => {
  // An empty strip would cost height for nothing.
  it('renders nothing when no agent is parked', () => {
    const { container } = render(
      <AgentPanelDock docked={[]} onRestore={vi.fn()} onClose={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('lists every parked agent', () => {
    render(
      <AgentPanelDock docked={docked} onRestore={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.getByTestId('agent-dock-pill-a')).toBeInTheDocument();
    expect(screen.getByTestId('agent-dock-pill-b')).toBeInTheDocument();
  });

  it('names an agent that has not reported its name yet', () => {
    render(
      <AgentPanelDock docked={docked} onRestore={vi.fn()} onClose={vi.fn()} />,
    );
    expect(
      screen.getByRole('button', { name: 'Close Agent' }),
    ).toBeInTheDocument();
  });

  it('brings a parked agent back', async () => {
    const onRestore = vi.fn();
    render(
      <AgentPanelDock
        docked={docked}
        onRestore={onRestore}
        onClose={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByTestId('agent-dock-restore-a'));
    expect(onRestore).toHaveBeenCalledWith('a');
  });

  // Restoring and closing sit side by side, so Close says which agent it ends.
  it('closes the agent it names', async () => {
    const onClose = vi.fn();
    render(
      <AgentPanelDock docked={docked} onRestore={vi.fn()} onClose={onClose} />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Close Research' }),
    );
    expect(onClose).toHaveBeenCalledWith('a');
  });

  it('gives every control an accessible name', () => {
    render(
      <AgentPanelDock docked={docked} onRestore={vi.fn()} onClose={vi.fn()} />,
    );
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
  });
});
