import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

import { ApprovalsTab } from './approvals-tab';

const mockUseParams = vi.fn();
const mockGetMentorId = vi.fn();
const mockUseUsername = vi.fn();
const mockAgentApprovalsTab = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: mockGetMentorId,
  }),
}));

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUseUsername(),
}));

const rbacPermissions = { '/mentors/42/#show_settings': {} };
vi.mock('@/lib/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ rbac: { rbacPermissions } }),
}));

vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  AgentApprovalsTab: (props: any) => {
    mockAgentApprovalsTab(props);
    return (
      <div
        data-testid="agent-approvals-tab"
        data-tenant-key={props.tenantKey}
        data-mentor-id={props.mentorId}
        data-username={props.username}
      >
        AgentApprovalsTab
      </div>
    );
  },
}));

describe('ApprovalsTab', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'test-mentor',
    });
    mockGetMentorId.mockReturnValue(null);
    mockUseUsername.mockReturnValue('test-user');
  });

  afterEach(() => {
    cleanup();
  });

  it('forwards tenantKey, mentorId, username and RBAC permissions to AgentApprovalsTab', () => {
    render(<ApprovalsTab />);

    const agent = screen.getByTestId('agent-approvals-tab');
    expect(agent).toHaveAttribute('data-tenant-key', 'test-tenant');
    expect(agent).toHaveAttribute('data-mentor-id', 'test-mentor');
    expect(agent).toHaveAttribute('data-username', 'test-user');

    expect(mockAgentApprovalsTab).toHaveBeenCalledWith({
      tenantKey: 'test-tenant',
      mentorId: 'test-mentor',
      username: 'test-user',
      rbacPermissions,
    });
  });

  it('prefers the agent the modal was opened for over the route agent', () => {
    mockGetMentorId.mockReturnValue('modal-mentor');

    render(<ApprovalsTab />);

    expect(mockAgentApprovalsTab).toHaveBeenCalledWith(
      expect.objectContaining({ mentorId: 'modal-mentor' }),
    );
  });

  it('falls back to the route agent when getMentorId() returns undefined', () => {
    mockGetMentorId.mockReturnValue(undefined);

    render(<ApprovalsTab />);

    expect(mockAgentApprovalsTab).toHaveBeenCalledWith(
      expect.objectContaining({ mentorId: 'test-mentor' }),
    );
  });

  it('renders the tab from the modal agent when the route has none', () => {
    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: undefined,
    });
    mockGetMentorId.mockReturnValue('modal-mentor');

    render(<ApprovalsTab />);

    expect(screen.getByTestId('agent-approvals-tab')).toHaveAttribute(
      'data-mentor-id',
      'modal-mentor',
    );
  });

  it('renders nothing when tenantKey is missing', () => {
    mockUseParams.mockReturnValue({
      tenantKey: undefined,
      mentorId: 'test-mentor',
    });

    const { container } = render(<ApprovalsTab />);

    expect(container.firstChild).toBeNull();
    expect(mockAgentApprovalsTab).not.toHaveBeenCalled();
  });

  it('renders nothing when no agent id is known', () => {
    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: undefined,
    });
    mockGetMentorId.mockReturnValue(null);

    const { container } = render(<ApprovalsTab />);

    expect(container.firstChild).toBeNull();
    expect(mockAgentApprovalsTab).not.toHaveBeenCalled();
  });

  it('renders nothing when username is missing', () => {
    mockUseUsername.mockReturnValue(undefined);

    const { container } = render(<ApprovalsTab />);

    expect(container.firstChild).toBeNull();
    expect(mockAgentApprovalsTab).not.toHaveBeenCalled();
  });
});
