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
  items: { unique_id?: string; name?: string; profile_image?: string }[],
  isLoading = false,
  isUninitialized = false,
  error: unknown = undefined,
) =>
  mentors.mockReturnValue({
    mentors: items,
    searchQuery: '',
    setSearchQuery,
    isLoading,
    isUninitialized,
    error,
  });

const AGENTS = [
  { unique_id: 'a', name: 'Research', profile_image: 'https://img.test/a.png' },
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
    expect(onOpen).toHaveBeenCalledWith({
      mentorId: 'a',
      name: 'Research',
      image: 'https://img.test/a.png',
    });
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

  // The first render after opening has asked for nothing yet, so the list is
  // empty and `isLoading` is false. Saying "no agents" there would flash a
  // wrong answer before the real one.
  it('waits rather than saying there are none before it has asked', async () => {
    list([], false, true);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText('No other agents to open')).toBeNull();
  });

  it('says when there is nothing left to open', async () => {
    list([]);
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByText('No other agents to open')).toBeInTheDocument();
    // pn-10 waits for this or a choice to tell a platform with no second agent
    // from a list that has not arrived, and skips on the answer.
    expect(screen.getByTestId('agent-picker-empty')).toBeInTheDocument();
  });

  // A list that failed to arrive says nothing about how many agents there
  // are. Saying "none to open" sent anyone reading it looking for agents they
  // have — and pn-10 skips itself on that line, so a failed request would have
  // been recorded as a covered checkpoint.
  it('says a failed list failed, not that there are none', async () => {
    list([], false, false, { status: 500 });
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByTestId('agent-picker-error')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-picker-empty')).toBeNull();
    expect(screen.queryByText('No other agents to open')).toBeNull();
  });

  // A refetch that fails over a list already fetched keeps the list. Saying it
  // could not be loaded above agents the person can see and click says the
  // opposite of what is on screen.
  it('says nothing failed while there are still agents to open', async () => {
    list(AGENTS, false, false, { status: 500 });
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByTestId('agent-picker-choice-a')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-picker-error')).toBeNull();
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

  it('shows the agent’s picture when it has one', async () => {
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    const img = screen
      .getByTestId('agent-picker-choice-a')
      .querySelector('img');
    expect(img).toHaveAttribute('src', 'https://img.test/a.png');
  });

  // The picture is decorative — the name is right beside it.
  it('falls back to the initial for an agent with no picture', async () => {
    show();
    await userEvent.click(screen.getByTestId('agent-picker-open'));
    expect(screen.getByTestId('agent-picker-choice-b')).toHaveTextContent('F');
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
