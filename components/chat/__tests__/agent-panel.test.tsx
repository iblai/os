import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AgentPanel } from '@/components/chat/agent-panel';
import type { AgentPanel as Panel } from '@/lib/agent-panels';

const handlers = () => ({
  onMinimize: vi.fn(),
  onMaximize: vi.fn(),
  onClose: vi.fn(),
});

const show = (
  panel: Panel = { mentorId: 'agent-1', name: 'Research', minimized: false },
  h = handlers(),
  hidden = false,
) => {
  render(<AgentPanel panel={panel} tenantKey="acme" hidden={hidden} {...h} />);
  return h;
};

describe('AgentPanel', () => {
  it('names the agent in its heading and its frame', () => {
    show();
    expect(
      screen.getByRole('region', { name: 'Research' }),
    ).toBeInTheDocument();
    expect(screen.getByTitle('Research')).toBeInTheDocument();
  });

  it('loads the app’s own chat for that agent, embedded', () => {
    show();
    expect(screen.getByTestId('agent-panel-frame-agent-1')).toHaveAttribute(
      'src',
      '/platform/acme/agent-1?embed=true&agent-panel=true',
    );
  });

  // The frame's own carrier for the marker, and the only one that survives a
  // navigation inside the frame that drops the query. Without this the prop
  // could be deleted and every unit suite stayed green, because the tests that
  // read it set `window.name` by hand.
  it('names the frame so the app inside knows it is a panel', () => {
    show();
    expect(screen.getByTestId('agent-panel-frame-agent-1')).toHaveAttribute(
      'name',
      'ibl-agent-panel',
    );
  });

  it('falls back to a plain word before the agent’s name arrives', () => {
    show({ mentorId: 'agent-1', minimized: false });
    expect(screen.getByRole('region', { name: 'Agent' })).toBeInTheDocument();
  });

  it.each([
    ['minimize', 'Minimize', 'onMinimize'],
    ['maximize', 'Make this the main agent', 'onMaximize'],
    ['close', 'Close', 'onClose'],
  ])('offers %s, named for what it does', async (_key, label, handler) => {
    const h = show();
    const button = screen.getByRole('button', { name: label });
    await userEvent.click(button);
    expect(h[handler as keyof typeof h]).toHaveBeenCalledWith('agent-1');
  });

  it('shows the agent’s picture in its header', () => {
    show({
      mentorId: 'agent-1',
      name: 'Research',
      image: 'https://img.test/a.png',
      minimized: false,
    });
    expect(
      screen.getByTestId('agent-panel-agent-1').querySelector('img'),
    ).toHaveAttribute('src', 'https://img.test/a.png');
  });

  // Minimizing parks a conversation. Unmounting the frame would reload the
  // chat and lose it, so a parked panel is hidden and still loaded.
  it('keeps its chat loaded while parked', () => {
    show(
      { mentorId: 'agent-1', name: 'Research', minimized: true },
      handlers(),
      true,
    );
    const panel = screen.getByTestId('agent-panel-agent-1');
    expect(panel).not.toBeVisible();
    expect(screen.getByTestId('agent-panel-frame-agent-1')).toBeInTheDocument();
  });

  it('gives every control an accessible name, not just an icon', () => {
    show();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
  });
});
