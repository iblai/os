import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mentors = vi.fn();
const setSearchQuery = vi.fn();
vi.mock('@/hooks/use-mentors', () => ({
  useMentorsWithPagination: () => mentors(),
}));

import { AgentPanelPicker } from '@/components/chat/agent-panel-picker';

const list = (
  items: { unique_id?: string; name?: string }[],
  isLoading = false,
) =>
  mentors.mockReturnValue({
    mentors: items,
    searchQuery: '',
    setSearchQuery,
    isLoading,
  });

const AGENTS = [
  { unique_id: 'a', name: 'Research' },
  { unique_id: 'b', name: 'Finance' },
];

const show = (props: Partial<Parameters<typeof AgentPanelPicker>[0]> = {}) => {
  const onOpen = vi.fn();
  render(
    <AgentPanelPicker taken={[]} canOpenMore onOpen={onOpen} {...props} />,
  );
  return onOpen;
};

describe('AgentPanelPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    list(AGENTS);
  });

  it('opens an agent and closes itself', async () => {
    const onOpen = show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    await userEvent.click(screen.getByTestId('agent-picker-choice-a'));
    expect(onOpen).toHaveBeenCalledWith('a', 'Research');
    expect(screen.queryByTestId('agent-picker-list')).toBeNull();
  });

  // Its conversation is keyed by agent, so a second view would be one thread
  // shown twice. Leaving it out beats offering it and refusing.
  it('leaves out an agent that is already open', async () => {
    show({ taken: ['a'] });
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.queryByTestId('agent-picker-choice-a')).toBeNull();
    expect(screen.getByTestId('agent-picker-choice-b')).toBeInTheDocument();
  });

  it('searches by name', async () => {
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    await userEvent.type(screen.getByTestId('agent-picker-search'), 'fin');
    expect(setSearchQuery).toHaveBeenCalled();
  });

  it('says when there is nothing left to open', async () => {
    list([]);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByText('No other agents to open')).toBeInTheDocument();
  });

  it('says it is still loading rather than showing an empty list', async () => {
    list([], true);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  // A control that does nothing is worse than a sentence saying why.
  it('explains the limit instead of offering a dead control', () => {
    show({ canOpenMore: false });
    expect(screen.queryByTestId('agent-picker-open')).toBeNull();
    expect(screen.getByTestId('agent-picker-full')).toHaveTextContent(
      'Close a panel to open another',
    );
  });

  it('ignores an agent the platform returned without an id', async () => {
    list([{ name: 'Broken' }, ...AGENTS]);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.queryByText('Broken')).toBeNull();
  });

  it('names an agent the platform returned without a name', async () => {
    list([{ unique_id: 'c' }]);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByTestId('agent-picker-choice-c')).toHaveTextContent(
      'Agent',
    );
  });
});
